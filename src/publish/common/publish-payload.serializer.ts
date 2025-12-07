import { Injectable } from '@nestjs/common';
import { PublishMessageRequest } from './publish.types';

@Injectable()
export class PublishPayloadSerializer {
  serialize(request: PublishMessageRequest, retryCount = 0): string[] {
    const entries: string[] = [
      'jobId',
      request.jobId,
      'retryCount',
      String(retryCount),
      'createdAt',
      String(Date.now()),
    ];

    if (request.source) {
      entries.push('source', request.source);
    }

    for (const [key, value] of Object.entries(request.payload)) {
      entries.push(key, String(value));
    }

    return entries;
  }
}

export type { PublishMessageRequest };
