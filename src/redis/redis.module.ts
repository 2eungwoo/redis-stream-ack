import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { RedisClient } from './redis-client';
import { RedisConfig } from './redis-config';

@Module({
  imports: [ConfigModule],
  providers: [RedisConfig, RedisClient],
  exports: [RedisClient],
})
export class RedisModule {}
