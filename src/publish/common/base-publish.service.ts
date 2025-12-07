import { PublishPayloadSerializer } from './publish-payload.serializer';
import { PublishBusinessService } from './publish-business.service';
import { RedisStreamService } from '../../redis/redis-stream.service';
import {
  PublishMessageRequest,
  PublishMessageResult,
} from './publish.types';
import { Injectable } from '@nestjs/common';
import { PublishRequestValidator } from './publish-request.validator';

@Injectable()
export abstract class BasePublishService {
  protected abstract readonly streamKey: string;
  protected abstract readonly consumerGroup: string;

  constructor(
    protected readonly redisStreams: RedisStreamService,
    protected readonly serializer: PublishPayloadSerializer,
    protected readonly business: PublishBusinessService,
    private readonly validator: PublishRequestValidator,
  ) {}

  async publish(request: PublishMessageRequest): Promise<PublishMessageResult> {
    this.validator.validate(request);
    await this.redisStreams.ensureConsumerGroup(
      this.streamKey,
      this.consumerGroup,
    );
    const serialized = this.serializer.serialize(request);
    const entryId = await this.redisStreams.addEntry(
      this.streamKey,
      serialized,
    );

    const processedValue = this.computeNextValue(request);
    return { entryId, processedValue };
  }

  private computeNextValue(
    request: PublishMessageRequest,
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
