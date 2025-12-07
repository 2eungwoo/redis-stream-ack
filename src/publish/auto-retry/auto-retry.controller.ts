import { Body, Controller, Post } from '@nestjs/common';
import { AutoRetryService } from './auto-retry.service';
import { AutoRetryPublishRequest } from './auto-retry.types';

@Controller('publish/auto-retry')
export class AutoRetryController {
  constructor(private readonly autoRetryService: AutoRetryService) {}

  @Post()
  async publish(
    @Body() body: AutoRetryPublishRequest,
  ): Promise<{ entryId: string; processedValue?: number }> {
    return this.autoRetryService.publish(body);
  }
}
