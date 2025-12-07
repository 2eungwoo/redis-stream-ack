import { Module } from '@nestjs/common';
import { RedisModule } from '../redis/redis.module';
import { AutoRetryService } from './auto-retry/auto-retry.service';
import { AutoRetryValidator } from './auto-retry/auto-retry.validator';
import { AutoRetryConsumer } from './auto-retry/auto-retry.consumer';
import { AutoRetryHandler } from './auto-retry/auto-retry.handler';
import { AutoRetryProcessor } from './auto-retry/auto-retry.processor';
import { PublishController } from './publish.controller';
import { PublishPayloadSerializer } from './common/publish-payload.serializer';
import { AutoRetryBusinessService } from './auto-retry/auto-retry.business';

@Module({
  imports: [RedisModule],
  controllers: [PublishController],
  providers: [
    AutoRetryService,
    AutoRetryValidator,
    AutoRetryConsumer,
    AutoRetryHandler,
    AutoRetryProcessor,
    AutoRetryBusinessService,
    PublishPayloadSerializer,
  ],
})
export class PublishModule {}
