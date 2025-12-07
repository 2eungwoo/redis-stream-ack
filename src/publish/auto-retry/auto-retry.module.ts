import { Module } from '@nestjs/common';
import { RedisModule } from '../../redis/redis.module';
import { AutoRetryService } from './auto-retry.service';
import { AutoRetryHandler } from './auto-retry.handler';
import { AutoRetryProcessor } from './auto-retry.processor';
import { AutoRetryConsumer } from './auto-retry.consumer';
import { PublishBusinessService } from '../common/publish-business.service';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import { PublishRequestValidator } from '../common/publish-request.validator';
import { PublishEntryMapper } from '../common/publish-entry.mapper';
import { AutoRetryController } from './auto-retry.controller';

@Module({
  imports: [RedisModule],
  controllers: [AutoRetryController],
  providers: [
    AutoRetryService,
    AutoRetryHandler,
    AutoRetryProcessor,
    AutoRetryConsumer,
    PublishBusinessService,
    PublishPayloadSerializer,
    PublishRequestValidator,
    PublishEntryMapper,
  ],
  exports: [AutoRetryService],
})
export class AutoRetryModule {}
