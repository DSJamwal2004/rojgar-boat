const request = require("supertest");
const mongoose = require("mongoose");
const h = require("./helpers");
const Worker = require("../models/Worker");
const Employer = require("../models/Employer");

let app;
beforeAll(async () => {
  app = await h.setup();
});
afterAll(h.teardown);
beforeEach(h.reset);

describe("auth", () => {
  test("worker registers with only name, phone, password, service and city (no GPS)", async () => {
    const w = await h.registerWorker({ latitude: undefined });
    expect(w.user.role).toBe("worker");
    expect(w.user.services).toEqual(["plumber"]);
    expect(w.user.hasGps).toBe(false);
  });

  test("phone is normalised and duplicates are rejected", async () => {
    await request(app).post("/api/auth/register").send({ role: "customer", name: "A", phone: "+91 98111 22233", password: "secret12", city: "Pune" }).expect(201);
    const dup = await request(app).post("/api/auth/register").send({ role: "customer", name: "B", phone: "09811122233", password: "secret12", city: "Pune" });
    expect(dup.status).toBe(409);
  });

  test("validation: bad phone, short password, no services, no place", async () => {
    const r = (b) => request(app).post("/api/auth/register").send({ role: "worker", name: "X", phone: "9812345678", password: "secret12", services: ["plumber"], city: "Pune", ...b });
    expect((await r({ phone: "12345" })).status).toBe(400);
    expect((await r({ password: "123" })).status).toBe(400);
    expect((await r({ services: [] })).status).toBe(400);
    expect((await r({ services: ["astronaut"] })).status).toBe(400);
    expect((await r({ city: "", pincode: "" })).status).toBe(400);
  });

  test("login works; wrong password and unknown phone give the same message", async () => {
    const c = await h.registerCustomer();
    const ok = await request(app).post("/api/auth/login").send({ role: "customer", phone: c.phone, password: "secret12" });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();
    const wrong = await request(app).post("/api/auth/login").send({ role: "customer", phone: c.phone, password: "nope1234" });
    const unknown = await request(app).post("/api/auth/login").send({ role: "customer", phone: "9999999990", password: "nope1234" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error).toBe(unknown.body.error);
  });

  test("legacy employer login endpoint still works", async () => {
    const c = await h.registerCustomer();
    await request(app).post("/api/auth/employer/login").send({ phone: c.phone, password: "secret12" }).expect(200);
  });

  test("invalid / tampered tokens are rejected", async () => {
    await request(app).get("/api/auth/me").set("Authorization", "Bearer abc.def.ghi").expect(401);
    await request(app).get("/api/auth/me").expect(401);
  });

  test("OTP reset: wrong OTP counts attempts; generic response for unknown numbers", async () => {
    const w = await h.registerWorker();
    const unknown = await request(app).post("/api/auth/request-otp").send({ role: "worker", phone: "9999999991" });
    expect(unknown.status).toBe(200);
    await request(app).post("/api/auth/request-otp").send({ role: "worker", phone: w.phone }).expect(200);
    for (let i = 0; i < 5; i++) {
      const bad = await request(app).post("/api/auth/reset-password").send({ role: "worker", phone: w.phone, otp: "000000", password: "newpass1" });
      expect(bad.status).toBe(400);
    }
    const locked = await request(app).post("/api/auth/reset-password").send({ role: "worker", phone: w.phone, otp: "000000", password: "newpass1" });
    expect(locked.status).toBe(429);
  });

  test("OTP reset succeeds with the right code", async () => {
    const w = await h.registerWorker();
    const crypto = require("crypto");
    await request(app).post("/api/auth/request-otp").send({ role: "worker", phone: w.phone }).expect(200);
    // Simulate receiving the OTP: set a known hash directly.
    await Worker.updateOne({ phone: w.phone }, { resetOtp: crypto.createHash("sha256").update("123456").digest("hex") });
    await request(app).post("/api/auth/reset-password").send({ role: "worker", phone: w.phone, otp: "123456", password: "brandnew1" }).expect(200);
    await request(app).post("/api/auth/login").send({ role: "worker", phone: w.phone, password: "brandnew1" }).expect(200);
  });

  test("suspended accounts cannot use the API", async () => {
    const w = await h.registerWorker();
    await Worker.updateOne({ phone: w.phone }, { isSuspended: true });
    await request(app).get("/api/workers/me").set(w.auth).expect(403);
  });
});

describe("privacy", () => {
  test("search and public profile never expose phone numbers or coordinates", async () => {
    const w = await h.registerWorker({ latitude: 18.5, longitude: 73.8 });
    const s = await request(app).get("/api/workers/search").query({ category: "plumber", city: "Pune" }).expect(200);
    const text = JSON.stringify(s.body);
    expect(s.body.total).toBe(1);
    expect(text).not.toContain(w.phone);
    expect(text).not.toContain("73.8");
    expect(text).not.toContain("password");
    const prof = await request(app).get(`/api/workers/${w.user.id}`).expect(200);
    expect(JSON.stringify(prof.body)).not.toContain(w.phone);
  });

  test("old public listing endpoints are gone", async () => {
    await h.registerWorker();
    const r = await request(app).get("/api/workers");
    expect(r.status).toBe(404);
    expect((await request(app).get("/api/employers")).status).toBe(401);
  });

  test("profile update ignores fields that are not allowed (mass assignment)", async () => {
    const c = await h.registerCustomer();
    await request(app).put("/api/customers/me").set(c.auth).send({ name: "New Name", password: "x", isAdmin: true, phone: "9000000000" }).expect(200);
    const doc = await Employer.findById(c.user.id).select("+password").lean();
    expect(doc.name).toBe("New Name");
    expect(doc.isAdmin).toBe(false);
    expect(doc.phone).toBe(c.phone);
    expect(doc.password.startsWith("$2")).toBe(true);
  });

  test("NoSQL operator injection in login is neutralised", async () => {
    await h.registerCustomer();
    const r = await request(app).post("/api/auth/login").send({ role: "customer", phone: { $gt: "" }, password: { $gt: "" } });
    expect(r.status).toBe(401);
  });
});

describe("search & matching", () => {
  test("filters by service and ranks nearby first, with reasons", async () => {
    await h.registerWorker({ name: "Near", city: "Pune", pincode: "411038" });
    await h.registerWorker({ name: "Far", city: "Delhi", pincode: "110024" });
    await h.registerWorker({ name: "Painter", services: ["painter"] });
    const r = await request(app).get("/api/workers/search").query({ category: "plumber", city: "Pune", pincode: "411038" }).expect(200);
    expect(r.body.items.map((i) => i.worker.name)).toEqual(["Near", "Far"]);
    expect(r.body.items[0].match.reasons.length).toBeGreaterThan(1);
  });

  test("free-text search maps to a category", async () => {
    await h.registerWorker({ name: "Sparky", services: ["electrician"] });
    await h.registerWorker({ name: "Leaky", services: ["plumber"] });
    const r = await request(app).get("/api/workers/search").query({ q: "fan not working" }).expect(200);
    expect(r.body.interpretedCategory).toBe("electrician");
    expect(r.body.items.map((i) => i.worker.name)).toEqual(["Sparky"]);
  });

  test("pagination", async () => {
    for (let i = 0; i < 5; i++) await h.registerWorker({ name: `W${i}` });
    const r = await request(app).get("/api/workers/search").query({ category: "plumber", limit: 2, page: 2 }).expect(200);
    expect(r.body.items).toHaveLength(2);
    expect(r.body.pages).toBe(3);
  });

  test("assistant parse endpoint", async () => {
    const r = await request(app).post("/api/assist/parse").send({ text: "need a painter tomorrow in Jaipur" }).expect(200);
    expect(r.body.category).toBe("painter");
    expect(r.body.city).toBe("Jaipur");
  });
});

describe("direct request lifecycle", () => {
  test("invite → accept → contact revealed → start → done → complete → review", async () => {
    const c = await h.registerCustomer();
    const w = await h.registerWorker();

    const created = await request(app).post("/api/requests").set(c.auth)
      .send({ category: "plumber", title: "Fix tap", city: "Pune", pincode: "411038", budgetAmount: 400, inviteWorkerId: w.user.id }).expect(201);
    const rid = created.body.request.id;
    expect(created.body.request.mode).toBe("direct");

    const inbox = await request(app).get("/api/requests/worker").set(w.auth).query({ bucket: "new" }).expect(200);
    expect(inbox.body.items).toHaveLength(1);
    const respId = inbox.body.items[0].id;

    // Before acceptance: no phone numbers.
    const before = await request(app).get(`/api/requests/${rid}`).set(w.auth).expect(200);
    expect(before.body.contactPhone).toBeNull();

    // Chat before agreeing.
    await request(app).post(`/api/responses/${respId}/messages`).set(w.auth).send({ text: "What time?" }).expect(201);
    const thread = await request(app).get(`/api/responses/${respId}/messages`).set(c.auth).expect(200);
    expect(thread.body.items[0].text).toBe("What time?");

    await request(app).post(`/api/responses/${respId}/accept`).set(w.auth).expect(200);
    const after = await request(app).get(`/api/requests/${rid}`).set(w.auth).expect(200);
    expect(after.body.contactPhone).toBe(c.phone);
    expect(after.body.request.status).toBe("assigned");
    const owner = await request(app).get(`/api/requests/${rid}`).set(c.auth).expect(200);
    expect(owner.body.responses[0].contactPhone).toBe(w.phone);

    // Review not allowed before completion.
    await request(app).post(`/api/requests/${rid}/reviews`).set(c.auth).send({ workerId: w.user.id, rating: 5 }).expect(409);

    await request(app).post(`/api/requests/${rid}/start`).set(w.auth).expect(200);
    await request(app).post(`/api/requests/${rid}/worker-done`).set(w.auth).expect(200);
    await request(app).post(`/api/requests/${rid}/complete`).set(c.auth).expect(200);

    await request(app).post(`/api/requests/${rid}/reviews`).set(c.auth).send({ workerId: w.user.id, rating: 4, comment: "Good" }).expect(201);
    await request(app).post(`/api/requests/${rid}/reviews`).set(c.auth).send({ workerId: w.user.id, rating: 5 }).expect(409);

    const prof = await request(app).get(`/api/workers/${w.user.id}`).expect(200);
    expect(prof.body.worker.ratingAvg).toBe(4);
    expect(prof.body.worker.ratingCount).toBe(1);
    expect(prof.body.worker.completedJobs).toBe(1);
    expect(prof.body.reviews[0].comment).toBe("Good");

    // Closed conversation after completion? Accepted threads stay open; cancelled ones close (tested below).
    const notes = await request(app).get("/api/notifications").set(w.auth).expect(200);
    expect(notes.body.items.length).toBeGreaterThan(0);
  });

  test("worker declines an invitation", async () => {
    const c = await h.registerCustomer();
    const w = await h.registerWorker();
    const { body } = await request(app).post("/api/requests").set(c.auth).send({ category: "plumber", city: "Pune", inviteWorkerId: w.user.id }).expect(201);
    const inbox = await request(app).get("/api/requests/worker").set(w.auth).expect(200);
    await request(app).post(`/api/responses/${inbox.body.items[0].id}/decline`).set(w.auth).expect(200);
    const owner = await request(app).get(`/api/requests/${body.request.id}`).set(c.auth).expect(200);
    expect(owner.body.responses[0].status).toBe("declined");
    expect(owner.body.request.status).toBe("open");
  });
});

describe("open request flow", () => {
  test("workers respond; customer confirms; extra responders are closed when full", async () => {
    const c = await h.registerCustomer();
    const w1 = await h.registerWorker({ services: ["movers"] });
    const w2 = await h.registerWorker({ services: ["movers"] });
    const w3 = await h.registerWorker({ services: ["painter"] });
    const { body } = await request(app).post("/api/requests").set(c.auth)
      .send({ category: "movers", title: "Shift sofa", city: "Pune", workersNeeded: 1 }).expect(201);
    const rid = body.request.id;
    expect(body.request.mode).toBe("open");

    const opp = await request(app).get("/api/workers/me/opportunities").set(w1.auth).expect(200);
    expect(opp.body.items.map((i) => i.request.id)).toContain(rid);
    const none = await request(app).get("/api/workers/me/opportunities").set(w3.auth).expect(200);
    expect(none.body.items).toHaveLength(0);

    await request(app).post(`/api/requests/${rid}/respond`).set(w1.auth).send({ note: "Can do", quoteAmount: 900 }).expect(201);
    await request(app).post(`/api/requests/${rid}/respond`).set(w2.auth).send({}).expect(201);
    await request(app).post(`/api/requests/${rid}/respond`).set(w1.auth).send({}).expect(409); // duplicate
    await request(app).post(`/api/requests/${rid}/respond`).set(w3.auth).send({}).expect(400); // wrong service

    const owner = await request(app).get(`/api/requests/${rid}`).set(c.auth).expect(200);
    const r1 = owner.body.responses.find((x) => x.worker.id === w1.user.id);
    expect(r1.quote.amount).toBe(900);
    await request(app).post(`/api/responses/${r1.id}/accept`).set(c.auth).expect(200);

    const after = await request(app).get(`/api/requests/${rid}`).set(c.auth).expect(200);
    expect(after.body.request.status).toBe("assigned");
    expect(after.body.responses.find((x) => x.worker.id === w2.user.id).status).toBe("not_selected");

    // Worker withdraws before start → request re-opens.
    await request(app).post(`/api/responses/${r1.id}/withdraw`).set(w1.auth).expect(200);
    const reopened = await request(app).get(`/api/requests/${rid}`).set(c.auth).expect(200);
    expect(reopened.body.request.status).toBe("open");
  });

  test("cancel closes conversations and hides contact details", async () => {
    const c = await h.registerCustomer();
    const w = await h.registerWorker();
    const { body } = await request(app).post("/api/requests").set(c.auth).send({ category: "plumber", city: "Pune", inviteWorkerId: w.user.id }).expect(201);
    const inbox = await request(app).get("/api/requests/worker").set(w.auth).expect(200);
    const respId = inbox.body.items[0].id;
    await request(app).post(`/api/responses/${respId}/accept`).set(w.auth).expect(200);
    await request(app).post(`/api/requests/${body.request.id}/cancel`).set(c.auth).send({ reason: "Fixed it myself" }).expect(200);
    const view = await request(app).get(`/api/requests/${body.request.id}`).set(w.auth).expect(200);
    expect(view.body.contactPhone).toBeNull();
    await request(app).post(`/api/responses/${respId}/messages`).set(w.auth).send({ text: "hi" }).expect(409);
  });

  test("dispute creates a report", async () => {
    const c = await h.registerCustomer();
    const w = await h.registerWorker();
    const { body } = await request(app).post("/api/requests").set(c.auth).send({ category: "plumber", city: "Pune", inviteWorkerId: w.user.id }).expect(201);
    const inbox = await request(app).get("/api/requests/worker").set(w.auth).expect(200);
    await request(app).post(`/api/responses/${inbox.body.items[0].id}/accept`).set(w.auth).expect(200);
    await request(app).post(`/api/requests/${body.request.id}/dispute`).set(w.auth).send({ reason: "payment_issue", details: "Not paid" }).expect(200);
    const Report = require("../models/Report");
    expect(await Report.countDocuments({ isDispute: true })).toBe(1);
  });
});

describe("authorisation", () => {
  test("customers can't see or change each other's requests; workers can't act on others' responses", async () => {
    const c1 = await h.registerCustomer();
    const c2 = await h.registerCustomer();
    const w1 = await h.registerWorker();
    const w2 = await h.registerWorker();
    const { body } = await request(app).post("/api/requests").set(c1.auth).send({ category: "plumber", city: "Pune", inviteWorkerId: w1.user.id }).expect(201);
    const rid = body.request.id;
    const inbox = await request(app).get("/api/requests/worker").set(w1.auth).expect(200);
    const respId = inbox.body.items[0].id;

    expect((await request(app).get(`/api/requests/${rid}`).set(c2.auth)).status).toBe(404);
    expect((await request(app).put(`/api/requests/${rid}`).set(c2.auth).send({ title: "hacked" })).status).toBe(403);
    expect((await request(app).post(`/api/requests/${rid}/cancel`).set(c2.auth)).status).toBe(403);
    expect((await request(app).post(`/api/responses/${respId}/accept`).set(w2.auth)).status).toBe(403);
    expect((await request(app).get(`/api/responses/${respId}/messages`).set(w2.auth)).status).toBe(404);
    expect((await request(app).get(`/api/responses/${respId}/messages`).set(c2.auth)).status).toBe(404);
    // Direct requests are invisible to uninvited workers.
    expect((await request(app).get(`/api/requests/${rid}`).set(w2.auth)).status).toBe(404);
    // Workers can't create requests; customers can't respond.
    expect((await request(app).post("/api/requests").set(w1.auth).send({ category: "plumber", city: "Pune" })).status).toBe(403);
    // Worker can't complete a job.
    expect((await request(app).post(`/api/requests/${rid}/complete`).set(w1.auth)).status).toBe(403);
  });

  test("admin routes are restricted", async () => {
    const c = await h.registerCustomer();
    await request(app).get("/api/admin/reports").set(c.auth).expect(403);
    await Employer.updateOne({ _id: c.user.id }, { isAdmin: true });
    await request(app).get("/api/admin/reports").set(c.auth).expect(200);
  });

  test("admin reviews a report and suspends the reported worker", async () => {
    const w = await h.registerWorker();
    const c = await h.registerCustomer();
    const admin = await h.registerCustomer();
    await Employer.updateOne({ _id: admin.user.id }, { isAdmin: true });
    await request(app).post("/api/reports").set(c.auth).send({ targetType: "worker", targetId: w.user.id, reason: "other", details: "test" }).expect((r) => expect(r.status).toBeLessThan(300));
    const list = await request(app).get("/api/admin/reports").set(admin.auth).expect(200);
    const items = list.body.items || list.body.reports || [];
    expect(items.length).toBe(1);
    const reportId = items[0].id || items[0]._id;
    const upd = await request(app).put(`/api/admin/reports/${reportId}`).set(admin.auth).send({ status: "resolved", adminNote: "checked" }).expect(200);
    expect(upd.body.report.status).toBe("resolved");
    await request(app).put(`/api/admin/users/worker/${w.user.id}/suspend`).set(admin.auth).send({ suspended: true }).expect(200);
    expect((await request(app).get("/api/workers/me").set(w.auth)).status).toBe(403);
    // Suspended workers disappear from search.
    const s = await request(app).get("/api/workers/search").query({ category: "plumber" }).expect(200);
    expect(s.body.items.map((i) => i.worker.id)).not.toContain(w.user.id);
  });

  test("reports: can't report yourself; unknown targets 404", async () => {
    const w = await h.registerWorker();
    await request(app).post("/api/reports").set(w.auth).send({ targetType: "worker", targetId: w.user.id, reason: "other" }).expect(400);
    await request(app).post("/api/reports").set(w.auth).send({ targetType: "worker", targetId: new mongoose.Types.ObjectId().toString(), reason: "other" }).expect(404);
  });

  test("invalid ids return 404 rather than 500", async () => {
    const c = await h.registerCustomer();
    await request(app).get("/api/requests/not-an-id").set(c.auth).expect(404);
    await request(app).get("/api/workers/not-an-id").expect(404);
  });
});

describe("uploads", () => {
  test("rejects non-images even with an image extension", async () => {
    const w = await h.registerWorker();
    const r = await request(app).post("/api/workers/me/photo").set(w.auth).attach("photo", Buffer.from("not an image at all"), { filename: "x.jpg", contentType: "image/jpeg" });
    expect(r.status).toBe(400);
  });

  test("accepts a real PNG (stored locally when Cloudinary is not configured)", async () => {
    const w = await h.registerWorker();
    const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
    const r = await request(app).post("/api/workers/me/photo").set(w.auth).attach("photo", png, { filename: "p.png", contentType: "image/png" });
    expect(r.status).toBe(200);
    expect(r.body.url).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/);
    require("fs").unlinkSync(require("path").join(__dirname, "..", r.body.url));
  });
});
