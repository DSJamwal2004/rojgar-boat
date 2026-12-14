// Zero-setup local development:
//   1. starts a MongoDB server on 127.0.0.1:27018 with data stored in backend/.localdb
//      (uses the mongod binary downloaded by mongodb-memory-server; data persists between runs)
//   2. seeds fictional demo data on the first run
//   3. starts the API with MONGO_URL pointing at that local database
//
// This never touches the MONGO_URL in backend/.env (which may be production).
const path = require("path");
const fs = require("fs");

const DB_PATH = path.join(__dirname, "..", ".localdb");
// Reuse the mongod binary downloaded at `npm install`, whatever the working directory is.
process.env.MONGOMS_DOWNLOAD_DIR =
  process.env.MONGOMS_DOWNLOAD_DIR || path.join(__dirname, "..", "node_modules", ".cache", "mongodb-memory-server");
// Make dotenv in server.js read backend/.env even when started from the repo root.
process.chdir(path.join(__dirname, ".."));
const PORT = Number(process.env.LOCAL_MONGO_PORT) || 27018;

async function main() {
  const { MongoMemoryServer } = require("mongodb-memory-server");
  fs.mkdirSync(DB_PATH, { recursive: true });
  const mongod = await MongoMemoryServer.create({
    instance: { dbPath: DB_PATH, port: PORT, ip: "127.0.0.1", storageEngine: "wiredTiger" },
  });
  const url = mongod.getUri("rojgarboat_local");
  console.log(`Local MongoDB ready at ${url} (data: backend/.localdb)`);

  process.env.MONGO_URL = url;
  // Keep local uploads on disk instead of the real Cloudinary account (set USE_CLOUDINARY=1 to opt in).
  if (process.env.USE_CLOUDINARY !== "1") {
    for (const k of ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"]) process.env[k] = "";
  }
  process.env.NODE_ENV = process.env.NODE_ENV || "development";

  const shutdown = async () => {
    await mongod.stop({ doCleanup: false, force: false }).catch(() => {});
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  const { seedIfEmpty } = require("./seed");
  await seedIfEmpty(url);

  require("../server");
}

main().catch((err) => {
  console.error("Could not start local environment:", err);
  process.exit(1);
});
