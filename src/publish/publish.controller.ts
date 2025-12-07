import { Body, Controller, Post } from '@nestjs/common';
import { AutoRetryService } from './auto-retry/auto-retry.service';
import { AutoRetryPublishRequest } from './auto-retry/auto-retry.types';
import { ManualRetryService } from './manual-retry/manual-retry.service';
import { ManualRetryPublishRequest } from './manual-retry/manual-retry.types';

@Controller('publish')
export class PublishController {
  constructor(
    private readonly autoRetryService: AutoRetryService,
    private readonly manualRetryService: ManualRetryService,
  ) {}

  @Post('auto-retry')
  async publishWithAutoRetry(
    @Body() body: AutoRetryPublishRequest,
  ): Promise<{ entryId: string; processedValue?: number }> {
    return this.autoRetryService.publish(body);
  }

  @Post('manual-retry')
  async publishWithManualRetry(
    @Body() body: ManualRetryPublishRequest,
  ): Promise<{ entryId: string; processedValue?: number }> {
    return this.manualRetryService.publish(body);
  }
}
