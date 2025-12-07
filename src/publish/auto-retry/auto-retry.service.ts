import { Injectable } from '@nestjs/common';
import {
  AUTO_RETRY_CONSUMER_GROUP,
  AUTO_RETRY_STREAM_KEY,
} from './auto-retry.constants';
import {
  AutoRetryPublishRequest,
  AutoRetryPublishResult,
} from './auto-retry.types';
import { AutoRetryValidator } from './auto-retry.validator';
import { RedisStreamService } from '../../redis/redis-stream.service';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import { PublishBusinessService } from '../common/publish-business.service';

@Injectable()
export class AutoRetryService {
  constructor(
    private readonly redisStreams: RedisStreamService,
    private readonly validator: AutoRetryValidator,
    private readonly payloadSerializer: PublishPayloadSerializer,
    private readonly business: PublishBusinessService,
  ) {}

  async publish(request: AutoRetryPublishRequest): Promise<AutoRetryPublishResult> {
    this.validator.validate(request);
    await this.redisStreams.ensureConsumerGroup(
      AUTO_RETRY_STREAM_KEY,
      AUTO_RETRY_CONSUMER_GROUP,
    );
    const flattenedEntries = this.payloadSerializer.serializeAutoRetry(request);
    const entryId = await this.redisStreams.addEntry(
      AUTO_RETRY_STREAM_KEY,
      flattenedEntries,
    );

    const processedValue = this.computeNextValue(request);

    return { entryId, processedValue };
  }

  private computeNextValue(
    request: AutoRetryPublishRequest,
  ): number | undefined {
    const rawValue = request.payload.value;
    if (rawValue === undefined || rawValue === null) {
      return undefined;
    }

    const numericValue = Number(rawValue);
    if (Number.isNaN(numericValue)) {
      return undefined;
    }

    try {
      return this.business.computeNextValue(numericValue);
    } catch {
      return undefined;
    }
  }
}
