import { Injectable } from '@nestjs/common';
import { RedisStreamService } from '../../redis/redis-stream.service';
import {
  MANUAL_RETRY_BATCH_SIZE,
  MANUAL_RETRY_CONSUMER_GROUP,
  MANUAL_RETRY_CONSUMER_PREFIX,
  MANUAL_RETRY_POLL_INTERVAL_MS,
  MANUAL_RETRY_STREAM_KEY,
} from './manual-retry.constants';
import { ManualRetryHandler } from './manual-retry.handler';
import { StreamConsumerBase } from '../common/stream-consumer.base';

@Injectable()
export class ManualRetryConsumer extends StreamConsumerBase {
  constructor(
    redisStreams: RedisStreamService,
    private readonly handler: ManualRetryHandler,
  ) {
    super(
      redisStreams,
      {
        streamKey: MANUAL_RETRY_STREAM_KEY,
        consumerGroup: MANUAL_RETRY_CONSUMER_GROUP,
        consumerPrefix: MANUAL_RETRY_CONSUMER_PREFIX,
        pollIntervalMs: MANUAL_RETRY_POLL_INTERVAL_MS,
      },
      ManualRetryConsumer.name,
    );
  }

  protected async pollCycle(): Promise<void> {
    const entries = await this.redisStreams.readGroup(
      MANUAL_RETRY_STREAM_KEY,
      MANUAL_RETRY_CONSUMER_GROUP,
      this.consumerName,
      {
        count: MANUAL_RETRY_BATCH_SIZE,
      },
    );

    for (const entry of entries) {
      await this.handler.handle(entry);
    }
  }
}
