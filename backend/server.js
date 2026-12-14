// Entry point: load config, connect to MongoDB, start HTTP server.
require("dotenv").config({ path: process.env.DOTENV_PATH || undefined });
const { config, assertConfig } = require("./config/env");
const connectDB = require("./config/db");
const { createApp } = require("./app");

async function main() {
  assertConfig();
  await connectDB(config.mongoUrl);
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`ROJGAR Boat API listening on http://localhost:${config.port}`);
  });
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
