import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

@Injectable()
export class ExampleScheduler {
  private readonly logger = new Logger(ExampleScheduler.name);

  @Cron(CronExpression.EVERY_MINUTE)
  heartbeat(): void {
    this.logger.debug('Queue module heartbeat (example scheduler cron)');
  }
}
