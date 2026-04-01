import { BullModule } from '@nestjs/bullmq';
import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigType } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import queueConfig, { buildQueueConfig } from '../config/queue.config';
import redisConfig from '../config/redis.config';
import { createExampleProcessor, EXAMPLE_PROCESSOR } from './processors/example.processor';
import { ExampleScheduler } from './schedulers/example.scheduler';

@Module({})
export class QueueModule {
  static register(): DynamicModule {
    if (buildQueueConfig().disabled) {
      return {
        module: QueueModule,
        imports: [],
        providers: [],
        exports: [],
      };
    }

    return {
      module: QueueModule,
      imports: [
        BullModule.forRootAsync({
          imports: [ConfigModule],
          inject: [redisConfig.KEY, queueConfig.KEY],
          useFactory: (
            redis: ConfigType<typeof redisConfig>,
            queue: ConfigType<typeof queueConfig>,
          ) => ({
            connection: {
              url: redis.url,
              maxRetriesPerRequest: null,
            },
            prefix: queue.prefix,
          }),
        }),
        BullModule.registerQueue({
          name: 'example',
        }),
        ScheduleModule.forRoot(),
      ],
      providers: [
        ExampleScheduler,
        {
          provide: EXAMPLE_PROCESSOR,
          inject: [queueConfig.KEY],
          useFactory: (queue: ConfigType<typeof queueConfig>) =>
            createExampleProcessor(queue.concurrency),
        },
      ],
      exports: [BullModule],
    };
  }
}
