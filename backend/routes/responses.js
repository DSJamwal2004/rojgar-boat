const express = require("express");
const Response = require("../models/Response");
const Message = require("../models/Message");
const Worker = require("../models/Worker");
const { requireAuth } = require("../middlewares/auth");
const { writeLimiter } = require("../middlewares/security");
const v = require("../services/validate");
const { responseOut } = require("../services/serialize");
const flow = require("../services/requestFlow");
const { notify } = require("../services/notify");

const router = express.Router();
router.use(requireAuth);

const isResponseWorker = (user, x) => user.role === "worker" && String(x.worker) === user.id;

// Accept: worker accepts an invitation, or customer confirms an interested worker.
router.post("/:id/accept", writeLimiter, async (req, res) => {
  const { response: x, request: r } = await flow.loadResponse(req.params.id);
  if (req.user.role === "worker") {
    if (!isResponseWorker(req.user, x)) throw flow.forbidden();
    if (x.status !== "invited") throw flow.conflict("There is no invitation to accept.");
  } else {
    if (!flow.isOwner(req.user, r)) throw flow.forbidden();
    if (x.status !== "interested") throw flow.conflict("This worker has not offered to do the job (or already decided).");
  }
  const updated = await flow.agree(x, r, req.user.role);
  res.json({ response: responseOut(x.toObject()), requestStatus: updated.status });
});

// Decline: worker declines an invitation, or customer passes on an interested worker.
router.post("/:id/decline", writeLimiter, async (req, res) => {
  const { response: x, request: r } = await flow.loadResponse(req.params.id);
  if (req.user.role === "worker") {
    if (!isResponseWorker(req.user, x)) throw flow.forbidden();
    if (x.status !== "invited") throw flow.conflict("There is no invitation to decline.");
    x.status = "declined";
    await notify("customer", r.customer, `A worker can't take "${r.title}". You can invite someone else.`, { link: flow.link(r) });
  } else {
    if (!flow.isOwner(req.user, r)) throw flow.forbidden();
    if (x.status !== "interested") throw flow.conflict("Nothing to decline.");
    x.status = "not_selected";
    await notify("worker", x.worker, `The customer chose not to go ahead with you for "${r.title}".`, { link: flow.link(r) });
  }
  x.decidedAt = new Date();
  await x.save();
  res.json({ response: responseOut(x.toObject()) });
});

// Worker withdraws interest, or pulls out of a confirmed job before work starts.
router.post("/:id/withdraw", writeLimiter, async (req, res) => {
  const { response: x, request: r } = await flow.loadResponse(req.params.id);
  if (!isResponseWorker(req.user, x)) throw flow.forbidden();
  if (x.status === "interested") {
    x.status = "withdrawn";
  } else if (x.status === "accepted") {
    if (!["open", "assigned"].includes(r.status)) throw flow.conflict("Work has already started. Use 'Report a problem' instead.");
    x.status = "withdrawn";
    r.assignedWorkers = r.assignedWorkers.filter((w) => String(w) !== req.user.id);
    if (r.status === "assigned") r.status = "open";
    await r.save();
    await notify("customer", r.customer, `A confirmed worker pulled out of "${r.title}". The request is open again.`, { type: "warning", link: flow.link(r) });
  } else {
    throw flow.conflict("Nothing to withdraw.");
  }
  x.decidedAt = new Date();
  await x.save();
  res.json({ response: responseOut(x.toObject()) });
});

// Worker updates their price / note while still talking.
router.put("/:id/quote", writeLimiter, async (req, res) => {
  const { response: x, request: r } = await flow.loadResponse(req.params.id);
  if (!isResponseWorker(req.user, x)) throw flow.forbidden();
  if (!flow.PENDING.includes(x.status) || r.status !== "open") throw flow.conflict("You can change your price only before the job is confirmed.");
  const amount = v.num(req.body?.quoteAmount, { min: 0, max: 10000000, label: "Your price" });
  x.quote = amount === undefined ? undefined : { amount, unit: v.oneOf(req.body?.quoteUnit, ["hour", "day", "job"], { fallback: "job" }) };
  if (req.body?.note !== undefined) x.note = v.str(req.body.note, { max: 500, label: "Message" });
  await x.save();
  await notify("customer", r.customer, `A worker updated their price for "${r.title}".`, { link: flow.link(r) });
  res.json({ response: responseOut(x.toObject()) });
});

// ---------- Messages (one private thread per customer–worker pair on a request) ----------
async function threadAccess(req) {
  const { response: x, request: r } = await flow.loadResponse(req.params.id);
  const asWorker = isResponseWorker(req.user, x);
  const asCustomer = flow.isOwner(req.user, r);
  if (!asWorker && !asCustomer) throw new v.HttpError(404, "Conversation not found");
  return { x, r, asWorker };
}

router.get("/:id/messages", async (req, res) => {
  const { x, asWorker } = await threadAccess(req);
  const msgs = await Message.find({ response: x._id }).sort({ createdAt: 1 }).limit(500).lean();
  const otherRole = asWorker ? "customer" : "worker";
  await Message.updateMany({ response: x._id, senderRole: otherRole, readAt: null }, { readAt: new Date() });
  const worker = await Worker.findById(x.worker).select("name profilePhotoUrl").lean();
  res.json({
    canSend: ["invited", "interested", "accepted"].includes(x.status),
    responseStatus: x.status,
    workerName: worker?.name || "",
    items: msgs.map((m) => ({ id: String(m._id), mine: m.senderRole === req.user.role, senderRole: m.senderRole, text: m.text, createdAt: m.createdAt, readAt: m.readAt || null })),
  });
});

router.post("/:id/messages", writeLimiter, async (req, res) => {
  const { x, r, asWorker } = await threadAccess(req);
  if (!["invited", "interested", "accepted"].includes(x.status) || r.status === "cancelled") {
    throw flow.conflict("This conversation is closed.");
  }
  const text = v.str(req.body?.text, { required: true, max: 1000, label: "Message" });
  const m = await Message.create({ response: x._id, senderRole: req.user.role, sender: req.user.id, text });
  x.lastMessageAt = new Date();
  await x.save();
  if (asWorker) await notify("customer", r.customer, `New message about "${r.title}".`, { type: "message", link: flow.link(r) });
  else await notify("worker", x.worker, `New message about "${r.title}".`, { type: "message", link: flow.link(r) });
  res.status(201).json({ message: { id: String(m._id), mine: true, senderRole: m.senderRole, text: m.text, createdAt: m.createdAt } });
});

module.exports = router;
