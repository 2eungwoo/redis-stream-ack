import { Module } from '@nestjs/common';
import { RedisModule } from '../redis/redis.module';
import { AutoRetryService } from './auto-retry/auto-retry.service';
import { AutoRetryConsumer } from './auto-retry/auto-retry.consumer';
import { AutoRetryHandler } from './auto-retry/auto-retry.handler';
import { AutoRetryProcessor } from './auto-retry/auto-retry.processor';
import { PublishController } from './publish.controller';
import { PublishPayloadSerializer } from './common/publish-payload.serializer';
import { PublishBusinessService } from './common/publish-business.service';
import { ManualRetryService } from './manual-retry/manual-retry.service';
import { ManualRetryConsumer } from './manual-retry/manual-retry.consumer';
import { ManualRetryHandler } from './manual-retry/manual-retry.handler';
import { ManualRetryProcessor } from './manual-retry/manual-retry.processor';
import { PublishRequestValidator } from './common/publish-request.validator';
import { PublishEntryMapper } from './common/publish-entry.mapper';

@Module({
  imports: [RedisModule],
  controllers: [PublishController],
  providers: [
    AutoRetryService,
    AutoRetryConsumer,
    AutoRetryHandler,
    AutoRetryProcessor,
    PublishBusinessService,
    PublishPayloadSerializer,
    PublishRequestValidator,
    PublishEntryMapper,
    ManualRetryService,
    ManualRetryConsumer,
    ManualRetryHandler,
    ManualRetryProcessor,
  ],
})
export class PublishModule {}
