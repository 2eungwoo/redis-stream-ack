import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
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

@Injectable()
export class AutoRetryConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutoRetryConsumer.name);
  private readonly consumerName = `${AUTO_RETRY_CONSUMER_PREFIX}-${process.pid}`;
  private pollingTimer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly redisStreams: RedisStreamService,
    private readonly handler: AutoRetryHandler,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.redisStreams.ensureConsumerGroup(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
    );
    this.running = true;
    this.startPolling();
  }

  async onModuleDestroy(): Promise<void> {
    this.running = false;
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
    }
  }

  private startPolling(): void {
    this.pollingTimer = setInterval(() => {
      this.poll().catch((error) =>
        this.logger.error('Auto-retry poll failed', error as Error),
      );
    }, AUTO_RETRY_POLL_INTERVAL_MS);
    this.pollingTimer.unref?.();
  }

  private async poll(): Promise<void> {
    if (!this.running) {
      return;
    }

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
