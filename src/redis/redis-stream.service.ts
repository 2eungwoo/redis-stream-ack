import { Injectable, Logger } from '@nestjs/common';
import type Redis from 'ioredis';
import { RedisClient } from './redis-client';
import { RedisStreamEntry } from './redis-stream.types';

interface ReadGroupOptions {
  count?: number;
  blockMs?: number;
}

type RawStreamEntry = [string, string[]];
type RawStreamResponse = [string, RawStreamEntry[]];
type RawAutoClaimEntry = [string, string[]];
type RawAutoClaimResponse = [string, RawAutoClaimEntry[]];
type RawPendingEntry = [string, string, number, number];

@Injectable()
export class RedisStreamService {
  private readonly logger = new Logger(RedisStreamService.name);

  constructor(private readonly redisClient: RedisClient) {}

  /* XGROUP CREATE with MKSTREAM */
  async ensureConsumerGroup(
    stream: string,
    group: string,
    startId = '0',
  ): Promise<void> {
    const client = this.getClient();
    try {
      await client.xgroup('CREATE', stream, group, startId, 'MKSTREAM');
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('BUSYGROUP Consumer Group name already exists')
      ) {
        return;
      }

      this.logger.error(
        `Failed to ensure consumer group ${group} on ${stream}`,
        error as Error,
      );
      throw error;
    }
  }

  /* XADD */
  async addEntry(stream: string, entries: string[]): Promise<string> {
    const client = this.getClient();
    return client.xadd(stream, '*', ...entries);
  }

  /* XREADGROUP */
  async readGroup(
    stream: string,
    group: string,
    consumer: string,
    options: ReadGroupOptions = {},
  ): Promise<RedisStreamEntry[]> {
    const client = this.getClient();
    const args: string[] = ['GROUP', group, consumer];

    if (options.count) {
      // XREADGROUP COUNT n -> limit number of entries returned in a single call
      args.push('COUNT', String(options.count));
    }

    if (options.blockMs) {
      // XREADGROUP BLOCK ms -> block and wait for new entries up to ms milliseconds
      args.push('BLOCK', String(options.blockMs));
    }

    args.push('STREAMS', stream, '>');

    const response = (await (client as any).xreadgroup(
      ...args,
    )) as RawStreamResponse[] | null;

    if (!response) {
      return [];
    }

    return response.flatMap(([, entries]) =>
      entries.map(([id, values]) => ({
        id,
        values: this.normalize(values),
      })),
    );
  }

  /* XACK */
  async acknowledge(stream: string, group: string, ...ids: string[]): Promise<number> {
    const client = this.getClient();
    return client.xack(stream, group, ...ids);
  }

  /* XAUTOCLAIM */
  async claimPending(
    stream: string,
    group: string,
    consumer: string,
    minIdleTimeMs: number,
    count: number,
  ): Promise<RedisStreamEntry[]> {
    const client = this.getClient();
    const response = (await (client as any).xautoclaim(
      stream,
      group,
      consumer,
      String(minIdleTimeMs),
      '0-0',
      'COUNT',
      String(count),
    )) as RawAutoClaimResponse;

    const [, entries] = response;

    if (!entries?.length) {
      return [];
    }

    return entries.map(([id, values]) => ({
      id,
      values: this.normalize(values),
    }));
  }

  // Converts Redis stream flat array response [field, value, ...] into an object
  private normalize(values: string[]): Record<string, string> {
    const entries: [string, string][] = [];
    for (let i = 0; i < values.length; i += 2) {
      const key = values[i];
      const value = values[i + 1];
      if (key === undefined || value === undefined) {
        continue;
      }
      entries.push([key, value]);
    }

    return Object.fromEntries(entries);
  }

  /* XPENDING (single entry detail) */
  async getPendingEntry(
    stream: string,
    group: string,
    entryId: string,
  ): Promise<{ consumer: string; idleMs: number; deliveries: number } | null> {
    const client = this.getClient();
    const response = (await client.xpending(
      stream,
      group,
      entryId,
      entryId,
      1,
    )) as RawPendingEntry[];

    if (!response.length) {
      return null;
    }

    const [, consumer, idleMs, deliveries] = response[0];
    return {
      consumer,
      idleMs,
      deliveries,
    };
  }

  private getClient(): Redis {
    return this.redisClient.getClient();
  }
}
