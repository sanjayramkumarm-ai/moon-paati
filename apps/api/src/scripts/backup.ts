import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDatabase } from "../database/connect.js";

const EJSON = mongoose.mongo.BSON.EJSON;
const COLLECTIONS = ["users", "playerprofiles", "counters"];

async function main() {
  await connectDatabase();
  const db = mongoose.connection.db;
  if (!db) throw new Error("No database connection");

  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = path.resolve(process.cwd(), "../../backups", stamp);
  fs.mkdirSync(dir, { recursive: true });

  for (const name of COLLECTIONS) {
    const docs = await db.collection(name).find({}).toArray();
    fs.writeFileSync(path.join(dir, name + ".json"), EJSON.stringify(docs, undefined, 2));
    console.log(name + ": " + docs.length + " documents");
  }

  console.log("Backup saved to " + dir);
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error("Backup failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
