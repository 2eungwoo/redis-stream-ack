import { Body, Controller, Post } from '@nestjs/common';
import { ManualRetryService } from './manual-retry.service';
import { ManualRetryPublishRequest } from './manual-retry.types';

@Controller('publish/manual-retry')
export class ManualRetryController {
  constructor(private readonly manualRetryService: ManualRetryService) {}

  @Post()
  async publish(
    @Body() body: ManualRetryPublishRequest,
  ): Promise<{ entryId: string; processedValue?: number }> {
    return this.manualRetryService.publish(body);
  }
}
