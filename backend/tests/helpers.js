const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { createApp } = require("../app");

let mongod;
let app;
let phoneSeq = 0;

async function setup() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri("rb_test"));
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  app = createApp();
  return app;
}

async function teardown() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

async function reset() {
  const cols = await mongoose.connection.db.collections();
  await Promise.all(cols.map((c) => c.deleteMany({})));
}

const nextPhone = (prefix = "98") => `${prefix}${String(10000000 + ++phoneSeq).slice(-8)}`;

async function registerWorker(overrides = {}) {
  const body = {
    role: "worker", name: "Test Worker", phone: nextPhone("97"), password: "secret12",
    services: ["plumber"], city: "Pune", pincode: "411038", chargeAmount: 500, chargeUnit: "day", ...overrides,
  };
  const res = await request(app).post("/api/auth/register").send(body);
  if (res.status !== 201) throw new Error(`registerWorker failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.token, user: res.body.user, phone: body.phone, auth: { Authorization: `Bearer ${res.body.token}` } };
}

async function registerCustomer(overrides = {}) {
  const body = { role: "customer", name: "Test Customer", phone: nextPhone("96"), password: "secret12", city: "Pune", pincode: "411038", ...overrides };
  const res = await request(app).post("/api/auth/register").send(body);
  if (res.status !== 201) throw new Error(`registerCustomer failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.token, user: res.body.user, phone: body.phone, auth: { Authorization: `Bearer ${res.body.token}` } };
}

module.exports = { setup, teardown, reset, registerWorker, registerCustomer, nextPhone, getApp: () => app };
