import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

export type ExampleJobPayload = {
  message?: string;
};

export const EXAMPLE_PROCESSOR = Symbol('EXAMPLE_PROCESSOR');

export function createExampleProcessor(concurrency: number): WorkerHost {
  const safeConcurrency = Number.isFinite(concurrency) && concurrency > 0 ? concurrency : 5;

  @Processor('example', { concurrency: safeConcurrency })
  class RuntimeExampleProcessor extends WorkerHost {
    private readonly logger = new Logger('ExampleProcessor');

    async process(job: Job<ExampleJobPayload>): Promise<void> {
      this.logger.log(`Example job ${job.id}: ${job.data?.message ?? '(no message)'}`);
    }
  }

  return new RuntimeExampleProcessor();
}
