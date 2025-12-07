import { Injectable, Logger } from '@nestjs/common';
import { RedisStreamEntry } from '../../redis/redis-stream.types';
import { AutoRetryBusinessService } from '../auto-retry/auto-retry.business';

@Injectable()
export class ManualRetryProcessor {
  private readonly logger = new Logger(ManualRetryProcessor.name);

  constructor(private readonly business: AutoRetryBusinessService) {}

  async process(entry: RedisStreamEntry): Promise<void> {
    const rawValue = entry.values.value;
    const numericValue = rawValue ? Number(rawValue) : undefined;

    if (numericValue === undefined || Number.isNaN(numericValue)) {
      this.logger.warn(
        `Entry ${entry.id} is missing a numeric 'value', skipping business logic`,
      );
      return;
    }

    const incremented = this.business.computeNextValue(numericValue);
    this.logger.log(
      `Manual retry processed entry ${entry.id}: value ${numericValue} -> ${incremented}`,
    );
    this.logger.log(
      `Manual retry 최종성공한 작업: entry=${entry.id}, value=${incremented}`,
    );
  }
}
