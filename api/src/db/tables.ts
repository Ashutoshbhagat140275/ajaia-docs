import { CreateTableCommand, DynamoDBClient, type CreateTableCommandInput } from "@aws-sdk/client-dynamodb";

const prefix = () => process.env.TABLE_PREFIX ?? "local-";

export const T = {
  documents: () => `${prefix()}Documents`,
  shares: () => `${prefix()}Shares`,
  docUpdates: () => `${prefix()}DocUpdates`,
  connections: () => `${prefix()}Connections`,
};

const PT = { ReadCapacityUnits: 5, WriteCapacityUnits: 5 };

/** Same shapes as template.yaml (spec/02 Overview). Used for dynalite (local dev + tests) only. */
export function tableDefinitions(): CreateTableCommandInput[] {
  return [
    {
      TableName: T.documents(),
      KeySchema: [{ AttributeName: "docId", KeyType: "HASH" }],
      AttributeDefinitions: [
        { AttributeName: "docId", AttributeType: "S" },
        { AttributeName: "ownerId", AttributeType: "S" },
        { AttributeName: "updatedAt", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "byOwner",
          KeySchema: [
            { AttributeName: "ownerId", KeyType: "HASH" },
            { AttributeName: "updatedAt", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "INCLUDE", NonKeyAttributes: ["title"] },
          ProvisionedThroughput: PT,
        },
      ],
      ProvisionedThroughput: PT,
    },
    {
      TableName: T.shares(),
      KeySchema: [
        { AttributeName: "docId", KeyType: "HASH" },
        { AttributeName: "userId", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "docId", AttributeType: "S" },
        { AttributeName: "userId", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "byUser",
          KeySchema: [
            { AttributeName: "userId", KeyType: "HASH" },
            { AttributeName: "docId", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
          ProvisionedThroughput: PT,
        },
      ],
      ProvisionedThroughput: PT,
    },
    {
      TableName: T.docUpdates(),
      KeySchema: [
        { AttributeName: "docId", KeyType: "HASH" },
        { AttributeName: "updateId", KeyType: "RANGE" },
      ],
      AttributeDefinitions: [
        { AttributeName: "docId", AttributeType: "S" },
        { AttributeName: "updateId", AttributeType: "S" },
      ],
      ProvisionedThroughput: PT,
    },
    {
      TableName: T.connections(),
      KeySchema: [{ AttributeName: "connectionId", KeyType: "HASH" }],
      AttributeDefinitions: [
        { AttributeName: "connectionId", AttributeType: "S" },
        { AttributeName: "docId", AttributeType: "S" },
      ],
      GlobalSecondaryIndexes: [
        {
          IndexName: "byDoc",
          KeySchema: [
            { AttributeName: "docId", KeyType: "HASH" },
            { AttributeName: "connectionId", KeyType: "RANGE" },
          ],
          Projection: { ProjectionType: "ALL" },
          ProvisionedThroughput: PT,
        },
      ],
      ProvisionedThroughput: PT,
    },
  ];
}

export async function createTablesLocal(endpoint: string): Promise<void> {
  const client = new DynamoDBClient({ region: "ap-south-1", endpoint, credentials: { accessKeyId: "local", secretAccessKey: "local" } });
  for (const def of tableDefinitions()) {
    try {
      await client.send(new CreateTableCommand(def));
    } catch (e) {
      if ((e as Error).name !== "ResourceInUseException") throw e;
    }
  }
}
