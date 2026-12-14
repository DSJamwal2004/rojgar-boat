// Work-request lifecycle rules. All state changes go through here so that
// both parties always see a consistent state.
//
// Request:  open ──► assigned ──► in_progress ──► completed
//             │          │              │              │
//             └──► cancelled ◄──────────┘ (before start)  └──► disputed (also from assigned / in_progress)
//
// Response: invited ──► accepted | declined
//           interested ──► accepted | not_selected | withdrawn
//           accepted ──► withdrawn (only before work starts)
const mongoose = require("mongoose");
const WorkRequest = require("../models/WorkRequest");
const Response = require("../models/Response");
const Worker = require("../models/Worker");
const Review = require("../models/Review");
const { HttpError } = require("./validate");
const { notify } = require("./notify");

const conflict = (m) => new HttpError(409, m);
const forbidden = (m = "You can't do this.") => new HttpError(403, m);
const notFound = (m = "Not found") => new HttpError(404, m);

const link = (r) => `/requests/${r._id || r}`;
const PENDING = ["invited", "interested"];

async function loadRequest(id) {
  if (!mongoose.isValidObjectId(id)) throw notFound("Request not found");
  const r = await WorkRequest.findById(id);
  if (!r) throw notFound("Request not found");
  return r;
}

async function loadResponse(id) {
  if (!mongoose.isValidObjectId(id)) throw notFound("Response not found");
  const x = await Response.findById(id);
  if (!x) throw notFound("Response not found");
  const r = await WorkRequest.findById(x.request);
  if (!r) throw notFound("Request not found");
  return { response: x, request: r };
}

const isOwner = (user, r) => user.role === "customer" && String(r.customer) === user.id;
const isAssigned = (user, r) => user.role === "worker" && r.assignedWorkers.some((w) => String(w) === user.id);

// Atomically take one of the request's open places for this worker.
async function agree(response, request, actorRole) {
  if (request.status !== "open") throw conflict("This request is no longer taking workers.");
  const updated = await WorkRequest.findOneAndUpdate(
    {
      _id: request._id,
      status: "open",
      assignedWorkers: { $ne: response.worker },
      $expr: { $lt: [{ $size: "$assignedWorkers" }, "$workersNeeded"] },
    },
    { $push: { assignedWorkers: response.worker } },
    { new: true }
  );
  if (!updated) throw conflict("All places for this job are already filled.");

  response.status = "accepted";
  response.decidedAt = new Date();
  await response.save();

  if (updated.assignedWorkers.length >= updated.workersNeeded) {
    updated.status = "assigned";
    await updated.save();
    const others = await Response.find({ request: updated._id, status: { $in: PENDING } });
    for (const o of others) {
      o.status = "not_selected";
      o.decidedAt = new Date();
      await o.save();
      await notify("worker", o.worker, `"${updated.title}" has been filled. Thanks for your interest.`, { link: link(updated) });
    }
  }

  if (actorRole === "worker") {
    await notify("customer", updated.customer, `A worker accepted your request "${updated.title}". You can now see their phone number.`, { type: "success", link: link(updated) });
  } else {
    await notify("worker", response.worker, `You were chosen for "${updated.title}". The customer's phone number is now visible.`, { type: "success", link: link(updated) });
  }
  return updated;
}

async function recomputeWorkerRating(workerId) {
  const [agg] = await Review.aggregate([
    { $match: { worker: new mongoose.Types.ObjectId(String(workerId)), isHidden: { $ne: true } } },
    { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } },
  ]);
  await Worker.updateOne({ _id: workerId }, { ratingAvg: agg ? agg.avg : 0, ratingCount: agg ? agg.n : 0 });
}

module.exports = { loadRequest, loadResponse, isOwner, isAssigned, agree, recomputeWorkerRating, conflict, forbidden, notFound, link, PENDING };
