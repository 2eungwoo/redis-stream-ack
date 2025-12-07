import { Injectable } from '@nestjs/common';
import { RedisStreamEntry } from '../../redis/redis-stream.types';
import { PublishMessageRequest } from './publish.types';

@Injectable()
export class PublishEntryMapper {
  private readonly reservedKeys = new Set([
    'jobId',
    'source',
    'retryCount',
    'createdAt',
    'status',
  ]);

  toRequest(entry: RedisStreamEntry): PublishMessageRequest {
    return {
      jobId: entry.values.jobId ?? entry.id,
      source: entry.values.source,
      payload: this.extractPayload(entry),
    };
  }

  getRetryCount(entry: RedisStreamEntry): number {
    return Number(entry.values.retryCount ?? '0');
  }

  private extractPayload(entry: RedisStreamEntry): Record<string, string> {
    const payload: Record<string, string> = {};
    for (const [key, value] of Object.entries(entry.values)) {
      if (!this.reservedKeys.has(key)) {
        payload[key] = value;
      }
    }
    return payload;
  }
}
