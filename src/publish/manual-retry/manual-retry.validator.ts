import { BadRequestException, Injectable } from '@nestjs/common';
import { ManualRetryPublishRequest } from './manual-retry.types';

@Injectable()
export class ManualRetryValidator {
  validate(request: ManualRetryPublishRequest): void {
    if (!request || typeof request !== 'object') {
      throw new BadRequestException('Request body is required');
    }

    if (!request.jobId || typeof request.jobId !== 'string') {
      throw new BadRequestException('jobId must be a non-empty string');
    }

    if (
      !request.payload ||
      typeof request.payload !== 'object' ||
      Array.isArray(request.payload)
    ) {
      throw new BadRequestException('payload must be an object');
    }
  }
}
