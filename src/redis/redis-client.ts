import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import Redis from 'ioredis';
import { RedisConfig } from './redis-config';

@Injectable()
export class RedisClient implements OnModuleDestroy, OnModuleInit {
  private readonly logger = new Logger(RedisClient.name);
  private client?: Redis;

  constructor(private readonly configService: RedisConfig) {}

  async onModuleInit(): Promise<void> {
    const options = this.configService.createOptions();
    this.client = new Redis(options);
    this.registerEventHandlers(this.client);

    try {
      await this.client.ping();
      this.logger.log('Connected to Redis');
    } catch (error) {
      this.logger.error('Failed to connect to Redis', error as Error);
      throw error;
    }
  }

  getClient(): Redis {
    if (!this.client) {
      throw new Error('Redis client has not been initialized yet');
    }
    return this.client;
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.client || this.client.status === 'end') {
      return;
    }

    await this.client.quit();
  }

  private registerEventHandlers(client: Redis): void {
    client.on('error', (error) =>
      this.logger.error('Redis client error', error as Error),
    );
    client.on('reconnecting', () =>
      this.logger.warn('Reconnecting to Redis...'),
    );
  }
}
