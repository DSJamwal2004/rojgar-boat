// One-way, non-destructive migration from the first version's data model.
//   jobs         -> workrequests (mode "open")
//   applications -> responses   (Applied -> interested, Accepted -> accepted, Rejected -> not_selected)
//   workers      -> fills new fields (city from free-text location, services guessed from skills)
//
// Nothing is deleted. Already-migrated records are skipped, so it is safe to re-run.
// ALWAYS run `npm run backup` first. Dry run by default; pass --apply to write.
require("dotenv").config();
const mongoose = require("mongoose");
const Worker = require("../models/Worker");
const WorkRequest = require("../models/WorkRequest");
const Response = require("../models/Response");
const Job = require("../models/Job");
const Application = require("../models/Application");
const { detectCategory } = require("../services/nlParser");
const { findCity } = require("../data/cities");

const APPLY = process.argv.includes("--apply");

function guessCity(text) {
  const parts = String(text || "").split(/[,\-/]/).map((s) => s.trim()).filter(Boolean);
  for (const p of parts.reverse()) {
    const c = findCity(p);
    if (c) return c.name;
  }
  return parts[0] || "";
}

async function main() {
  if (!process.env.MONGO_URL) throw new Error("MONGO_URL not set");
  await mongoose.connect(process.env.MONGO_URL);
  const stats = { workersUpdated: 0, jobs: 0, jobsSkipped: 0, applications: 0, appsSkipped: 0 };

  for (const w of await Worker.find({}).lean()) {
    const set = {};
    if (!w.city && w.location) set.city = guessCity(w.location);
    if ((!w.services || !w.services.length) && (w.skills || []).length) {
      const d = detectCategory(w.skills.join(" ").toLowerCase());
      if (d.category) set.services = [d.category];
    }
    if (w.locationCoords && (!Array.isArray(w.locationCoords.coordinates) || w.locationCoords.coordinates.length !== 2)) {
      set.locationCoords = undefined;
    }
    if (!w.availability) set.availability = { status: "available", days: [0, 1, 2, 3, 4, 5, 6], note: "" };
    if (Object.keys(set).length) {
      stats.workersUpdated++;
      if (APPLY) await Worker.updateOne({ _id: w._id }, { $set: set });
    }
  }

  for (const j of await Job.find({}).lean()) {
    if (await WorkRequest.exists({ legacyJobId: j._id })) {
      stats.jobsSkipped++;
      continue;
    }
    const d = detectCategory(`${j.title} ${j.description} ${(j.skillsRequired || []).join(" ")}`.toLowerCase());
    stats.jobs++;
    if (!APPLY) continue;
    const r = await WorkRequest.create({
      customer: j.employerId,
      mode: "open",
      category: d.category || "labour",
      title: j.title,
      description: j.description || "",
      skills: j.skillsRequired || [],
      city: guessCity(j.location),
      area: "",
      coords: j.jobCoords && j.jobCoords.coordinates?.length === 2 ? j.jobCoords : undefined,
      budget: j.salary ? { amount: j.salary, unit: "job" } : undefined,
      legacyJobId: j._id,
      createdAt: j.createdAt,
    });
    for (const a of await Application.find({ jobId: j._id }).lean()) {
      if (await Response.exists({ legacyApplicationId: a._id })) {
        stats.appsSkipped++;
        continue;
      }
      const status = a.status === "Accepted" ? "accepted" : a.status === "Rejected" ? "not_selected" : "interested";
      await Response.create({ request: r._id, worker: a.workerId, initiatedBy: "worker", status, legacyApplicationId: a._id, createdAt: a.appliedAt });
      if (status === "accepted") await WorkRequest.updateOne({ _id: r._id }, { $addToSet: { assignedWorkers: a.workerId } });
      stats.applications++;
    }
  }

  console.log(APPLY ? "Migration applied:" : "DRY RUN (nothing written). Re-run with --apply to write:", stats);
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
