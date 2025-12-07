export interface PublishMessageRequest {
  jobId: string;
  payload: Record<string, string | number | boolean>;
  source?: string;
}

export interface PublishMessageResult {
  entryId: string;
  processedValue?: number;
}

/*
Example request:
{
  jobId: "job-123",
  source: "api",
  payload: { value: 3 }
}

Example result:
{
  entryId: "1695317435123-0",
  processedValue: 4
}
*/
