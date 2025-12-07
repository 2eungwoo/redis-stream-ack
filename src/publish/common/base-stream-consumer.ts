import { Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { RedisStreamService } from '../../redis/redis-stream.service';

export interface StreamConsumerConfig {
  streamKey: string;
  consumerGroup: string;
  consumerPrefix: string;
  pollIntervalMs: number;
}

export abstract class BaseStreamConsumer
  implements OnModuleInit, OnModuleDestroy
{
  protected consumerName!: string;
  protected readonly logger: Logger;
  private pollingTimer?: NodeJS.Timeout;
  private running = false;

  protected constructor(
    protected readonly redisStreams: RedisStreamService,
    private readonly config: StreamConsumerConfig,
    context: string,
  ) {
    this.logger = new Logger(context);
  }

  async onModuleInit(): Promise<void> {
    await this.redisStreams.ensureConsumerGroup(
      this.config.streamKey,
      this.config.consumerGroup,
    );
    this.consumerName = `${this.config.consumerPrefix}-${process.pid}`;
    this.running = true;
    this.startPolling();
  }

  async onModuleDestroy(): Promise<void> {
    this.running = false;
    if (this.pollingTimer) {
      clearInterval(this.pollingTimer);
    }
  }

  protected abstract pollCycle(): Promise<void>;

  private startPolling(): void {
    this.pollingTimer = setInterval(() => {
      this.poll().catch((error) =>
        this.logger.error('Polling cycle failed', error as Error),
      );
    }, this.config.pollIntervalMs);
    this.pollingTimer.unref?.();
  }

  private async poll(): Promise<void> {
    if (!this.running) {
      return;
    }

    await this.pollCycle();
  }
}
