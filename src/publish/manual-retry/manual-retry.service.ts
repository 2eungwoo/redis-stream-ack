import { Injectable } from '@nestjs/common';
import { RedisStreamService } from '../../redis/redis-stream.service';
import { PublishPayloadSerializer } from '../common/publish-payload.serializer';
import { ManualRetryValidator } from './manual-retry.validator';
import {
  MANUAL_RETRY_CONSUMER_GROUP,
  MANUAL_RETRY_STREAM_KEY,
} from './manual-retry.constants';
import {
  ManualRetryPublishRequest,
  ManualRetryPublishResult,
} from './manual-retry.types';
import { AutoRetryBusinessService } from '../auto-retry/auto-retry.business';

@Injectable()
export class ManualRetryService {
  constructor(
    private readonly redisStreams: RedisStreamService,
    private readonly validator: ManualRetryValidator,
    private readonly payloadSerializer: PublishPayloadSerializer,
    private readonly business: AutoRetryBusinessService,
  ) {}

  async publish(
    request: ManualRetryPublishRequest,
  ): Promise<ManualRetryPublishResult> {
    this.validator.validate(request);
    await this.redisStreams.ensureConsumerGroup(
      MANUAL_RETRY_STREAM_KEY,
      MANUAL_RETRY_CONSUMER_GROUP,
    );

    const serialized = this.payloadSerializer.serializeAutoRetry(request);
    const entryId = await this.redisStreams.addEntry(
      MANUAL_RETRY_STREAM_KEY,
      serialized,
    );

    const processedValue = this.computeNextValue(request);
    return { entryId, processedValue };
  }

  private computeNextValue(
    request: ManualRetryPublishRequest,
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
