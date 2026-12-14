/**
 * Seeds the demo data. Safe to run again: documents are created only if missing, shares are upserted.
 *   npm run seed                 -> local dynalite (DYNAMO_ENDPOINT, default http://localhost:4567)
 *   npm run seed -- --aws        -> real DynamoDB, TABLE_PREFIX=ajaia-docs- (uses your AWS CLI login)
 */
import { createDocument } from "../api/src/repos/documents";
import { getShare, upsertShare } from "../api/src/repos/shares";
import { validateContent } from "../api/src/services/content";
import { SEED_DOCS, SEED_SHARES } from "./seed-data";

export async function seed(): Promise<void> {
  const now = new Date().toISOString();
  for (const d of SEED_DOCS) {
    const created = await createDocument(
      { docId: d.docId, ownerId: d.ownerId, title: d.title, content: validateContent(d.content), version: 1, source: "seed", createdAt: now, updatedAt: now },
      { ifNotExists: true },
    );
    console.log(`${created ? "created" : "exists "} ${d.docId}`);
  }
  for (const s of SEED_SHARES) {
    if (!(await getShare(s.docId, s.userId))) await upsertShare(s, now);
  }
  console.log("seed done");
}

const isMain = process.argv[1]?.replace(/\\/g, "/").endsWith("scripts/seed.ts");
if (isMain) {
  if (process.argv.includes("--aws")) {
    delete process.env.DYNAMO_ENDPOINT;
    process.env.TABLE_PREFIX ??= "ajaia-docs-";
  } else {
    process.env.DYNAMO_ENDPOINT ??= "http://localhost:4567";
  }
  seed().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
