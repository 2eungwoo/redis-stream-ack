import { Injectable, Logger } from '@nestjs/common';
import { RedisStreamEntry } from '../../redis/redis-stream.types';
import { AutoRetryProcessor } from './auto-retry.processor';
import { RedisStreamService } from '../../redis/redis-stream.service';
import {
  AUTO_RETRY_CONSUMER_GROUP,
  AUTO_RETRY_STREAM_KEY,
  AUTO_RETRY_MAX_ATTEMPTS,
} from './auto-retry.constants';

@Injectable()
export class AutoRetryHandler {
  private readonly logger = new Logger(AutoRetryHandler.name);

  constructor(
    private readonly processor: AutoRetryProcessor,
    private readonly redisStreams: RedisStreamService,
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
    // PEL에 남은거 메모리 사용량 보기위해서 별도 처리 안했음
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
    await this.redisStreams.acknowledge(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
      entry.id,
    );
  }
}
