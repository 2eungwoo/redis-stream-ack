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
import { ManualRetryService } from './manual-retry/manual-retry.service';
import { ManualRetryValidator } from './manual-retry/manual-retry.validator';
import { ManualRetryConsumer } from './manual-retry/manual-retry.consumer';
import { ManualRetryHandler } from './manual-retry/manual-retry.handler';
import { ManualRetryProcessor } from './manual-retry/manual-retry.processor';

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
    ManualRetryService,
    ManualRetryValidator,
    ManualRetryConsumer,
    ManualRetryHandler,
    ManualRetryProcessor,
  ],
})
export class PublishModule {}
