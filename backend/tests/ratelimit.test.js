// Runs with rate limiting switched ON to prove brute-force protection works.
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

let mongod;
let app;

beforeAll(async () => {
  process.env.RATE_LIMIT = "on";
  jest.resetModules();
  mongod = await MongoMemoryServer.create();
  await require("mongoose").connect(mongod.getUri("rb_rl"));
  app = require("../app").createApp();
});
afterAll(async () => {
  await require("mongoose").disconnect();
  await mongoose.disconnect();
  await mongod.stop();
});

test("login is limited after repeated attempts", async () => {
  let last;
  for (let i = 0; i < 31; i++) {
    last = await request(app).post("/api/auth/login").send({ role: "worker", phone: "9876543210", password: "wrongpass" });
  }
  expect(last.status).toBe(429);
});
