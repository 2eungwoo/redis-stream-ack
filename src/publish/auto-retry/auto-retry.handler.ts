import { Injectable, Logger } from '@nestjs/common';
import { RedisStreamEntry } from '../../redis/redis-stream.types';
import { AutoRetryProcessor } from './auto-retry.processor';
import { RedisStreamService } from '../../redis/redis-stream.service';
import {
  AUTO_RETRY_CONSUMER_GROUP,
  AUTO_RETRY_STREAM_KEY,
  AUTO_RETRY_MAX_ATTEMPTS,
  AUTO_RETRY_DLQ_STREAM_KEY,
} from './auto-retry.constants';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import { PublishEntryMapper } from '../common/publish-entry.mapper';
import { PublishMessageRequest } from '../common/publish.types';

@Injectable()
export class AutoRetryHandler {
  private readonly logger = new Logger(AutoRetryHandler.name);

  constructor(
    private readonly processor: AutoRetryProcessor,
    private readonly redisStreams: RedisStreamService,
    private readonly payloadSerializer: PublishPayloadSerializer,
    private readonly entryMapper: PublishEntryMapper,
  ) {}

  async handle(entry: RedisStreamEntry): Promise<void> {
    const jobId = entry.values.jobId ?? entry.id;
    this.logger.log(`[AUTO] Processing job ${jobId}`);
    try {
      await this.processor.process(entry);
    } catch (error) {
      await this.handleFailure(entry);
      throw error;
    }
  }

  private async handleFailure(entry: RedisStreamEntry): Promise<void> {
    const deliveries = await this.fetchDeliveryCount(entry.id);

    if (this.reachedMaxAttempts(deliveries)) {
      await this.handleFinalFailure(entry, deliveries);
      return;
    }

    this.logger.warn(
      `[AUTO] Entry ${entry.id} processing failed, will retry (delivery #${deliveries})`,
    );
  }

  private async fetchDeliveryCount(entryId: string): Promise<number> {
    const pendingInfo = await this.redisStreams.getPendingEntry(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
      entryId,
    );
    return pendingInfo?.deliveries ?? 0;
  }

  private reachedMaxAttempts(deliveries: number): boolean {
    return deliveries >= AUTO_RETRY_MAX_ATTEMPTS;
  }

  private async handleFinalFailure(
    entry: RedisStreamEntry,
    deliveries: number,
  ): Promise<void> {
    this.logger.warn(
      `[AUTO] Maximum retry attempts reached for entry ${entry.id}, dropping`,
    );
    this.logger.error(
      `[AUTO][최종실패] Entry ${entry.id} failed after ${deliveries} attempts`,
    );
    await this.forwardToDlq(entry, deliveries);
    await this.redisStreams.acknowledge(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
      entry.id,
    );
  }

  private async forwardToDlq(
    entry: RedisStreamEntry,
    deliveries: number,
  ): Promise<void> {
    const baseRequest = this.entryMapper.toRequest(entry);
    const dlqRequest: PublishMessageRequest = {
      ...baseRequest,
      payload: {
        ...baseRequest.payload,
        status: 'FAILED',
      },
    };

    const serialized = this.payloadSerializer.serialize(dlqRequest, deliveries);
    await this.redisStreams.addEntry(AUTO_RETRY_DLQ_STREAM_KEY, serialized);
    this.logger.error(
      `[AUTO][DLQ] Forwarded entry ${entry.id} after ${deliveries} attempts`,
    );
  }
}
