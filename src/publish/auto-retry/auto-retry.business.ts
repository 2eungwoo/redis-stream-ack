import { Injectable } from '@nestjs/common';

@Injectable()
export class AutoRetryBusinessService {
  computeNextValue(current: number): number {
    const incremented = current + 1;

    if (incremented % 2 !== 0) {
      throw new Error('홀수라 실패한 작업');
    }

    return incremented;
  }
}
