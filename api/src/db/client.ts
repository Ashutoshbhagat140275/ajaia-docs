import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";

let cached: { endpoint: string | undefined; doc: DynamoDBDocumentClient } | undefined;

/** Document client. DYNAMO_ENDPOINT points at dynalite locally and in tests; unset on AWS. Read lazily so tests can set env first. */
export function db(): DynamoDBDocumentClient {
  const endpoint = process.env.DYNAMO_ENDPOINT || undefined;
  if (cached && cached.endpoint === endpoint) return cached.doc;
  const raw = new DynamoDBClient({
    region: process.env.AWS_REGION || "ap-south-1",
    ...(endpoint ? { endpoint, credentials: { accessKeyId: "local", secretAccessKey: "local" } } : {}),
  });
  const doc = DynamoDBDocumentClient.from(raw, { marshallOptions: { removeUndefinedValues: true } });
  cached = { endpoint, doc };
  return doc;
}