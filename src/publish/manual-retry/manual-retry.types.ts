export interface ManualRetryPublishRequest {
  jobId: string;
  payload: Record<string, string | number | boolean>;
  source?: string;
}

export interface ManualRetryPublishResult {
  entryId: string;
  processedValue?: number;
}
