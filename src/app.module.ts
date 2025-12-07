import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import * as Joi from 'joi';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AutoRetryModule } from './publish/auto-retry/auto-retry.module';
import { ManualRetryModule } from './publish/manual-retry/manual-retry.module';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        REDIS_HOST: Joi.string().default('localhost'),
        REDIS_PORT: Joi.number().port().default(3131),
        REDIS_USERNAME: Joi.string().allow('').optional(),
        REDIS_PASSWORD: Joi.string().allow('').optional(),
        REDIS_DB: Joi.number().integer().min(0).optional(),
      }),
    }),
    RedisModule,
    // AutoRetryModule,
    ManualRetryModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
