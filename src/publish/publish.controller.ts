import { Body, Controller, Post } from '@nestjs/common';
import { AutoRetryService } from './auto-retry/auto-retry.service';
import { AutoRetryPublishRequest } from './auto-retry/auto-retry.types';

@Controller('publish')
export class PublishController {
  constructor(private readonly autoRetryService: AutoRetryService) {}

  @Post('auto-retry')
  async publishWithAutoRetry(
    @Body() body: AutoRetryPublishRequest,
  ): Promise<{ entryId: string; processedValue: number }> {
    return this.autoRetryService.publish(body);
  }
}
