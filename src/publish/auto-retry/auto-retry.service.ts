import { Injectable } from '@nestjs/common';
import {
  AUTO_RETRY_CONSUMER_GROUP,
  AUTO_RETRY_STREAM_KEY,
} from './auto-retry.constants';
import { AutoRetryPublishRequest, AutoRetryPublishResult } from './auto-retry.types';
import { RedisStreamService } from '../../redis/redis-stream.service';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import { PublishBusinessService } from '../common/publish-business.service';
import { BasePublishService } from '../common/base-publish.service';
import { PublishRequestValidator } from '../common/publish-request.validator';

@Injectable()
export class AutoRetryService extends BasePublishService {
  protected readonly streamKey = AUTO_RETRY_STREAM_KEY;
  protected readonly consumerGroup = AUTO_RETRY_CONSUMER_GROUP;

  constructor(
    redisStreams: RedisStreamService,
    serializer: PublishPayloadSerializer,
    business: PublishBusinessService,
    validator: PublishRequestValidator,
  ) {
    super(redisStreams, serializer, business, validator);
  }

  async publish(request: AutoRetryPublishRequest): Promise<AutoRetryPublishResult> {
    return super.publish(request);
  }
}
