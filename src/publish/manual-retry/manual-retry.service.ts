import { Injectable } from '@nestjs/common';
import { RedisStreamService } from '../../redis/redis-stream.service';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import {
  MANUAL_RETRY_CONSUMER_GROUP,
  MANUAL_RETRY_STREAM_KEY,
} from './manual-retry.constants';
import {
  ManualRetryPublishRequest,
  ManualRetryPublishResult,
} from './manual-retry.types';
import { PublishBusinessService } from '../common/publish-business.service';
import { BasePublishService } from '../common/base-publish.service';
import { PublishRequestValidator } from '../common/publish-request.validator';

@Injectable()
export class ManualRetryService extends BasePublishService {
  protected readonly streamKey = MANUAL_RETRY_STREAM_KEY;
  protected readonly consumerGroup = MANUAL_RETRY_CONSUMER_GROUP;

  constructor(
    redisStreams: RedisStreamService,
    serializer: PublishPayloadSerializer,
    business: PublishBusinessService,
    validator: PublishRequestValidator,
  ) {
    super(redisStreams, serializer, business, validator);
  }

  async publish(
    request: ManualRetryPublishRequest,
  ): Promise<ManualRetryPublishResult> {
    return super.publish(request);
  }
}
