import { Injectable, Logger } from '@nestjs/common';
import { RedisStreamEntry } from '../../redis/redis-stream.types';
import { ManualRetryProcessor } from './manual-retry.processor';
import { RedisStreamService } from '../../redis/redis-stream.service';
import {
  MANUAL_RETRY_CONSUMER_GROUP,
  MANUAL_RETRY_STREAM_KEY,
  MANUAL_RETRY_MAX_ATTEMPTS,
} from './manual-retry.constants';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import { ManualRetryPublishRequest } from './manual-retry.types';

@Injectable()
export class ManualRetryHandler {
  private readonly logger = new Logger(ManualRetryHandler.name);

  constructor(
    private readonly processor: ManualRetryProcessor,
    private readonly redisStreams: RedisStreamService,
    private readonly payloadSerializer: PublishPayloadSerializer,
  ) {}

  async handle(entry: RedisStreamEntry): Promise<void> {
    const jobId = entry.values.jobId ?? entry.id;
    this.logger.log(`[MANUAL] Processing job ${jobId}`);
    try {
      await this.processor.process(entry);
      await this.acknowledge(entry);
    } catch (error) {
      await this.handleFailure(entry, error as Error);
    }
  }

  private async handleFailure(
    entry: RedisStreamEntry,
    error: Error,
  ): Promise<void> {
    const nextAttempt = this.calculateNextAttempt(entry);

    if (this.reachedMaxAttempts(nextAttempt)) {
      await this.handleFinalFailure(entry, nextAttempt, error);
      return;
    }

    await this.requeue(entry, nextAttempt, error);
    await this.acknowledge(entry);
  }

  private calculateNextAttempt(entry: RedisStreamEntry): number {
    return Number(entry.values.retryCount ?? '0') + 1;
  }

  private reachedMaxAttempts(attempt: number): boolean {
    return attempt >= MANUAL_RETRY_MAX_ATTEMPTS;
  }

  private async handleFinalFailure(
    entry: RedisStreamEntry,
    attempt: number,
    error: Error,
  ): Promise<void> {
    this.logger.error(
      `[MANUAL][최종실패] Entry ${entry.id} failed after ${attempt} attempts`,
      error,
    );
    await this.acknowledge(entry);
  }

  private async requeue(
    entry: RedisStreamEntry,
    attempt: number,
    error: Error,
  ): Promise<void> {
    this.logger.warn(
      `[MANUAL] Entry ${entry.id} failed (attempt ${attempt}), re-enqueueing`,
      error,
    );

    const payload: ManualRetryPublishRequest = {
      jobId: entry.values.jobId ?? entry.id,
      source: entry.values.source,
      payload: this.extractPayload(entry),
    };

    const serialized = this.payloadSerializer.serialize(payload, attempt);
    await this.redisStreams.addEntry(MANUAL_RETRY_STREAM_KEY, serialized);
  }

  private async acknowledge(entry: RedisStreamEntry): Promise<void> {
    await this.redisStreams.acknowledge(
      MANUAL_RETRY_STREAM_KEY,
      MANUAL_RETRY_CONSUMER_GROUP,
      entry.id,
    );
  }

  private extractPayload(entry: RedisStreamEntry): Record<string, string> {
    const reserved = new Set(['jobId', 'source', 'retryCount', 'createdAt']);
    const payload: Record<string, string> = {};

    for (const [key, value] of Object.entries(entry.values)) {
      if (!reserved.has(key)) {
        payload[key] = value;
      }
    }

    return payload;
  }
}
