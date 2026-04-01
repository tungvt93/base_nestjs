import { registerAs } from '@nestjs/config';

export interface QueueConfig {
  prefix: string;
  concurrency: number;
  /** When true, QueueModule skips Bull/scheduler wiring (same semantics as legacy QUEUE_DISABLED env). */
  disabled: boolean;
}

export function buildQueueConfig(): QueueConfig {
  const v = process.env.QUEUE_DISABLED;
  return {
    prefix: process.env.QUEUE_PREFIX ?? 'bull',
    concurrency: parseInt(process.env.QUEUE_CONCURRENCY ?? '5', 10),
    disabled: v === 'true' || v === '1',
  };
}

export default registerAs('queue', () => buildQueueConfig());
