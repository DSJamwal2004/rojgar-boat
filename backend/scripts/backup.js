// JSON export of every collection in the database pointed to by MONGO_URL.
// Output: backend/backups/<db>-<timestamp>/<collection>.json  (git-ignored)
// Uses EJSON so ObjectIds and Dates survive a restore.
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const { EJSON } = require("bson");

async function main() {
  if (!process.env.MONGO_URL) throw new Error("MONGO_URL not set");
  await mongoose.connect(process.env.MONGO_URL);
  const db = mongoose.connection.db;
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const dir = path.join(__dirname, "..", "backups", `${db.databaseName}-${stamp}`);
  fs.mkdirSync(dir, { recursive: true });
  for (const { name } of await db.listCollections().toArray()) {
    const docs = await db.collection(name).find({}).toArray();
    fs.writeFileSync(path.join(dir, `${name}.json`), EJSON.stringify(docs, { relaxed: false }));
    console.log(`  ${name}: ${docs.length}`);
  }
  console.log(`Backup written to ${dir}`);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
