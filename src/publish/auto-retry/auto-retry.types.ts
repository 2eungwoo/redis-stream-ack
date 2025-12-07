export interface AutoRetryPublishRequest {
  jobId: string;
  payload: Record<string, string | number | boolean>;
  source?: string;
}
/*
{
  jobId: "job-123",
  source: "api",
  payload: {
    value: 3,
    meta: "manual-test"
  }
}
*/

export interface AutoRetryPublishResult {
  entryId: string;
  processedValue: number;
}
/*
{
  entryId: "1695317435123-0",
  processedValue: 4
}
*/
