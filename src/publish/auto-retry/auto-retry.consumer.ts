import { Injectable } from '@nestjs/common';
import {
  AUTO_RETRY_BATCH_SIZE,
  AUTO_RETRY_CONSUMER_GROUP,
  AUTO_RETRY_CONSUMER_PREFIX,
  AUTO_RETRY_IDLE_TIMEOUT_MS,
  AUTO_RETRY_POLL_INTERVAL_MS,
  AUTO_RETRY_STREAM_KEY,
} from './auto-retry.constants';
import { RedisStreamService } from '../../redis/redis-stream.service';
import { AutoRetryHandler } from './auto-retry.handler';
import { StreamConsumerBase } from '../common/stream-consumer.base';

@Injectable()
export class AutoRetryConsumer extends StreamConsumerBase {
  constructor(
    redisStreams: RedisStreamService,
    private readonly handler: AutoRetryHandler,
  ) {
    super(
      redisStreams,
      {
        streamKey: AUTO_RETRY_STREAM_KEY,
        consumerGroup: AUTO_RETRY_CONSUMER_GROUP,
        consumerPrefix: AUTO_RETRY_CONSUMER_PREFIX,
        pollIntervalMs: AUTO_RETRY_POLL_INTERVAL_MS,
      },
      AutoRetryConsumer.name,
    );
  }

  protected async pollCycle(): Promise<void> {
    const newEntries = await this.redisStreams.readGroup(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
      this.consumerName,
      {
        count: AUTO_RETRY_BATCH_SIZE,
      },
    );

    await this.processEntries(newEntries, 'new');

    const pendingEntries = await this.redisStreams.claimPending(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
      this.consumerName,
      AUTO_RETRY_IDLE_TIMEOUT_MS,
      AUTO_RETRY_BATCH_SIZE,
    );
    await this.processEntries(pendingEntries, 'pending');
  }

  private async processEntries(
    entries: { id: string; values: Record<string, string> }[],
    source: 'new' | 'pending',
  ): Promise<void> {
    for (const entry of entries) {
      try {
        if (source === 'pending') {
          this.logger.warn(
            `Retrying pending entry ${entry.id} (jobId=${entry.values.jobId ?? 'n/a'})`,
          );
        }
        await this.handler.handle(entry);
        await this.redisStreams.acknowledge(
          AUTO_RETRY_STREAM_KEY,
          AUTO_RETRY_CONSUMER_GROUP,
          entry.id,
        );
      } catch (error) {
        this.logger.error(
          `Failed to process auto-retry entry ${entry.id}`,
          error as Error,
        );
      }
    }
  }
}
