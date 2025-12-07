import { Module } from '@nestjs/common';
import { RedisModule } from '../../redis/redis.module';
import { ManualRetryService } from './manual-retry.service';
import { ManualRetryHandler } from './manual-retry.handler';
import { ManualRetryProcessor } from './manual-retry.processor';
import { ManualRetryConsumer } from './manual-retry.consumer';
import { PublishBusinessService } from '../common/publish-business.service';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import { PublishRequestValidator } from '../common/publish-request.validator';
import { PublishEntryMapper } from '../common/publish-entry.mapper';
import { ManualRetryController } from './manual-retry.controller';

@Module({
  imports: [RedisModule],
  controllers: [ManualRetryController],
  providers: [
    ManualRetryService,
    ManualRetryHandler,
    ManualRetryProcessor,
    ManualRetryConsumer,
    PublishBusinessService,
    PublishPayloadSerializer,
    PublishRequestValidator,
    PublishEntryMapper,
  ],
  exports: [ManualRetryService],
})
export class ManualRetryModule {}
