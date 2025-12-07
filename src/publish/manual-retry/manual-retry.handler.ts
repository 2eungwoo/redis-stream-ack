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
    this.logger.log(`Processing manual retry job ${jobId}`);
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
    const currentAttempt = Number(entry.values.retryCount ?? '0') + 1;

    if (currentAttempt >= MANUAL_RETRY_MAX_ATTEMPTS) {
      this.logger.error(
        `[최종실패] Manual retry entry ${entry.id} failed after ${currentAttempt} attempts`,
        error,
      );
      await this.acknowledge(entry);
      return;
    }

    this.logger.warn(
      `Manual retry entry ${entry.id} failed (attempt ${currentAttempt}), re-enqueueing`,
      error,
    );

    const payload: ManualRetryPublishRequest = {
      jobId: entry.values.jobId ?? entry.id,
      source: entry.values.source,
      payload: this.extractPayload(entry),
    };

    const serialized = this.payloadSerializer.serializeAutoRetry(
      payload,
      currentAttempt,
    );

    await this.redisStreams.addEntry(MANUAL_RETRY_STREAM_KEY, serialized);
    await this.acknowledge(entry);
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
