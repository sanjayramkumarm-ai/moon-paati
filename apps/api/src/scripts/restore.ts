import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDatabase } from "../database/connect.js";

const EJSON = mongoose.mongo.BSON.EJSON;
const COLLECTIONS = ["users", "playerprofiles", "counters"];

async function main() {
  const folder = process.argv[2];
  if (!folder) throw new Error("Give the backup folder, for example: npm run restore --workspace @moon-paati/api -- ..\\..\\backups\\2026-12-07T10-00-00-000Z");

  const dir = path.resolve(process.cwd(), folder);
  await connectDatabase();
  const db = mongoose.connection.db;
  if (!db) throw new Error("No database connection");

  for (const name of COLLECTIONS) {
    const file = path.join(dir, name + ".json");
    if (!fs.existsSync(file)) {
      console.log(name + ": no file, skipped");
      continue;
    }

    const collection = db.collection(name);
    // Never overwrite live data. Restore only fills empty collections.
    if ((await collection.countDocuments()) > 0) {
      console.log(name + ": not empty, skipped");
      continue;
    }

    const docs = EJSON.parse(fs.readFileSync(file, "utf8")) as never[];
    if (docs.length > 0) await collection.insertMany(docs);
    console.log(name + ": restored " + docs.length + " documents");
  }

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("Restore failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
