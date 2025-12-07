import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisClient } from './redis-client';
import { RedisConfig } from './redis-config';
import { RedisStreamService } from './redis-stream.service';

@Module({
  imports: [ConfigModule],
  providers: [RedisConfig, RedisClient, RedisStreamService],
  exports: [RedisClient, RedisStreamService],
})
export class RedisModule {}
