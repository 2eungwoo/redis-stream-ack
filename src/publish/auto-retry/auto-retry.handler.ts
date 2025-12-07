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
    const pendingInfo = await this.redisStreams.getPendingEntry(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
      entry.id,
    );
    const deliveries = pendingInfo?.deliveries ?? 0;

    if (deliveries >= AUTO_RETRY_MAX_ATTEMPTS) {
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
      return;
    }

    this.logger.warn(
      `[AUTO] Entry ${entry.id} processing failed, will retry (delivery #${deliveries})`,
    );
    // Leave entry unacked so it remains in Pending list for Redis-driven retry.
  }
}
