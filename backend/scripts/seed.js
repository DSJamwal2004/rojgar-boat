// Fictional demo data for LOCAL development and manual testing only.
// All people, phone numbers and requests below are made up.
//
// Test accounts (password for all: demo1234)
//   Customer : 9000000001  (Asha Verma, Pune)
//   Customer : 9000000002  (Green Leaf Cafe, Delhi)
//   Admin    : 9000000009  (log in as customer)
//   Worker   : 9100000001  (Ramesh Kumar, plumber, Pune)
//   Worker   : 9100000002  (Sunita Devi, cleaning / domestic, Pune)
//   ...more workers: 9100000003 – 9100000030
//
// Usage: npm run seed            (refuses to run against a remote/Atlas database)
//        npm run seed -- --reset (wipe the LOCAL demo database first)
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const Worker = require("../models/Worker");
const Employer = require("../models/Employer");
const WorkRequest = require("../models/WorkRequest");
const Response = require("../models/Response");
const Message = require("../models/Message");
const Review = require("../models/Review");
const Notification = require("../models/Notification");
const Report = require("../models/Report");

const PASSWORD = "demo1234";
const DAY = 24 * 3600 * 1000;

const CITY = {
  Pune: { c: [73.8567, 18.5204], areas: [["Kothrud", "411038", [73.8077, 18.5074]], ["Hadapsar", "411028", [73.9259, 18.5089]], ["Aundh", "411007", [73.8076, 18.558]], ["Baner", "411045", [73.7868, 18.559]]] },
  Delhi: { c: [77.209, 28.6139], areas: [["Lajpat Nagar", "110024", [77.2431, 28.5677]], ["Dwarka", "110075", [77.046, 28.5921]], ["Rohini", "110085", [77.1025, 28.7495]], ["Karol Bagh", "110005", [77.1907, 28.6519]]] },
  Jaipur: { c: [75.7873, 26.9124], areas: [["Malviya Nagar", "302017", [75.8235, 26.8549]], ["Vaishali Nagar", "302021", [75.7426, 26.9117]]] },
  Bengaluru: { c: [77.5946, 12.9716], areas: [["Indiranagar", "560038", [77.6408, 12.9784]], ["Jayanagar", "560041", [77.5838, 12.925]]] },
};

// name, city, areaIdx, services, skills, years, charge, unit, langs, availability, hasGps, bio
const WORKERS = [
  ["Ramesh Kumar", "Pune", 0, ["plumber"], ["Leak repair", "Tap fitting", "Bathroom fitting"], 8, 600, "day", ["Hindi", "Marathi"], "available", true, "Fixing leaks and bathroom fittings for 8 years. I bring my own tools."],
  ["Sunita Devi", "Pune", 1, ["cleaning", "domestic"], ["Deep cleaning", "Kitchen cleaning", "Utensils"], 5, 400, "day", ["Hindi", "Marathi"], "available", true, "Careful and on time. Home and office cleaning."],
  ["Mohammed Imran", "Pune", 2, ["electrician"], ["House wiring", "Fan installation", "Inverter"], 12, 250, "hour", ["Hindi", "Urdu", "English"], "available", true, "Licensed wiring work, inverter and fan fitting."],
  ["Prakash Jadhav", "Pune", 3, ["painter"], ["Interior painting", "Putty", "Waterproofing"], 6, 700, "day", ["Marathi", "Hindi"], "busy", false, "Wall painting with clean finish. Team of 3 available for big jobs."],
  ["Lakshmi Naik", "Pune", 0, ["cook"], ["North Indian", "Tiffin"], 3, 350, "day", ["Marathi", "Hindi"], "available", false, ""],
  ["Vijay Pawar", "Pune", 1, ["movers", "labour"], ["Loading / unloading", "Packing", "Furniture moving"], 4, 800, "day", ["Marathi", "Hindi"], "available", true, "House shifting help. Can bring 2 more helpers."],
  ["Santosh More", "Pune", 2, ["carpenter"], ["Furniture repair", "Door fitting", "Bed / cupboard"], 15, 900, "day", ["Marathi"], "available", false, "Old furniture repair and new modular work."],
  ["Anil Shinde", "Pune", 3, ["driver"], ["Car driving", "Outstation"], 9, 900, "day", ["Marathi", "Hindi", "English"], "away", true, "Safe driver, outstation trips."],
  ["Kiran Gaikwad", "Pune", 0, ["repair"], ["AC service", "Fridge repair", "Washing machine"], 7, 400, "job", ["Marathi", "Hindi"], "available", true, ""],
  ["Rahul Sonawane", "Pune", 1, ["plumber", "labour"], ["Pipe fitting", "Drain cleaning"], 0, 450, "day", ["Marathi"], "available", false, "New on the platform, ready to work hard."],
  ["Geeta Kamble", "Pune", 2, ["gardener"], ["Plant care", "Trimming", "Kitchen garden"], 2, 300, "day", ["Marathi", "Hindi"], "available", false, ""],
  ["Raju Yadav", "Delhi", 0, ["plumber"], ["Leak repair", "Water tank"], 10, 700, "day", ["Hindi"], "available", true, "Leakage and tank work, quick service."],
  ["Pooja Sharma", "Delhi", 1, ["cleaning", "domestic"], ["Deep cleaning", "Laundry", "Elderly care"], 6, 500, "day", ["Hindi", "English"], "available", true, ""],
  ["Salim Khan", "Delhi", 2, ["welder"], ["Gate welding", "Grill work", "Fabrication"], 11, 900, "day", ["Hindi", "Urdu"], "available", false, "Gates, grills and sheds made to order."],
  ["Deepak Singh", "Delhi", 3, ["electrician"], ["Switch board", "Light fitting", "MCB / fuse"], 4, 200, "hour", ["Hindi", "Punjabi"], "busy", true, ""],
  ["Manoj Tiwari", "Delhi", 0, ["mason"], ["Brick work", "Plaster", "Tile fitting"], 14, 850, "day", ["Hindi", "Bhojpuri"], "available", true, "Construction and tile work, 14 years."],
  ["Ravi Paswan", "Delhi", 1, ["labour", "movers"], ["Lifting", "Site helper", "Loading / unloading"], 1, 600, "day", ["Hindi", "Bhojpuri"], "available", false, ""],
  ["Neha Gupta", "Delhi", 2, ["cook"], ["North Indian", "Party cooking", "Baking"], 7, 600, "day", ["Hindi", "English"], "available", true, "Home-style food and small party cooking."],
  ["Arjun Rawat", "Delhi", 3, ["driver", "delivery"], ["Daily driver", "Two-wheeler", "Pickup & drop"], 5, 800, "day", ["Hindi", "Garhwali"], "available", true, ""],
  ["Harish Meena", "Jaipur", 0, ["painter"], ["Exterior painting", "Texture"], 9, 650, "day", ["Hindi", "Rajasthani"], "available", true, ""],
  ["Kamla Bai", "Jaipur", 1, ["domestic", "cook"], ["Housekeeping", "Utensils", "North Indian"], 12, 350, "day", ["Hindi", "Rajasthani"], "available", false, ""],
  ["Bhanwar Lal", "Jaipur", 0, ["farm", "labour"], ["Harvesting", "Field labour", "Tractor"], 20, 500, "day", ["Rajasthani", "Hindi"], "available", false, "Farm work, harvesting season helper."],
  ["Suresh Gowda", "Bengaluru", 0, ["electrician", "repair"], ["House wiring", "AC service"], 6, 300, "hour", ["Kannada", "English", "Hindi"], "available", true, ""],
  ["Lakshmamma", "Bengaluru", 1, ["cleaning"], ["Bathroom cleaning", "Floor scrubbing"], 8, 450, "day", ["Kannada", "Tamil"], "available", true, ""],
  ["Venkatesh R", "Bengaluru", 0, ["carpenter"], ["Modular kitchen", "Polish"], 10, 1000, "day", ["Kannada", "Telugu"], "busy", false, ""],
];

const CUSTOMERS = [
  { name: "Asha Verma", phone: "9000000001", city: "Pune", area: "Kothrud", pincode: "411038" },
  { name: "Green Leaf Cafe", phone: "9000000002", city: "Delhi", area: "Lajpat Nagar", pincode: "110024", organization: "Green Leaf Cafe" },
  { name: "Rakesh Builders", phone: "9000000003", city: "Jaipur", area: "Malviya Nagar", pincode: "302017", organization: "Rakesh Builders" },
  { name: "ROJGAR Boat Admin", phone: "9000000009", city: "Pune", area: "", pincode: "", isAdmin: true },
];

// Demo data (and --reset) only ever touch a database on this machine.
function isRemote(url) {
  const u = String(url || "");
  if (/mongodb\+srv|mongodb\.net/i.test(u)) return true;
  const hosts = (u.match(/^mongodb:\/\/(?:[^@/]*@)?([^/?]+)/i) || [])[1] || "";
  return !hosts || hosts.split(",").some((h) => !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(h.trim()));
}

async function seed() {
  const hash = await bcrypt.hash(PASSWORD, 10);
  const now = Date.now();

  const workers = [];
  for (let i = 0; i < WORKERS.length; i++) {
    const [name, city, ai, services, skills, years, amount, unit, languages, status, gps, bio] = WORKERS[i];
    const [area, pincode, coords] = CITY[city].areas[ai];
    const jitter = ((i % 5) - 2) * 0.004;
    workers.push(
      await Worker.create({
        name,
        phone: `91000000${String(i + 1).padStart(2, "0")}`,
        password: hash,
        services,
        skills,
        experienceYears: years,
        bio,
        languages,
        area,
        city,
        pincode,
        locationCoords: gps ? { type: "Point", coordinates: [coords[0] + jitter, coords[1] - jitter] } : undefined,
        charge: { amount, unit },
        availability: { status, days: i % 4 === 0 ? [1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4, 5, 6], note: status === "busy" ? "Free after this week" : "" },
        // Spread join dates: some brand-new workers (< 45 days) get the newcomer boost.
        createdAt: new Date(now - (i % 3 === 0 ? 10 : 120 + i * 3) * DAY),
        lastActiveAt: new Date(now - (i % 7) * DAY),
      })
    );
  }

  const customers = [];
  for (const c of CUSTOMERS) customers.push(await Employer.create({ ...c, password: hash }));
  const [asha, cafe, builders] = customers;
  const W = (name) => workers.find((w) => w.name === name);

  // --- Completed jobs with genuine reviews (fictional) ---
  async function completedJob(customer, worker, category, title, rating, comment, daysAgo) {
    const r = await WorkRequest.create({
      customer: customer._id, mode: "direct", category, title, city: customer.city, area: customer.area, pincode: customer.pincode,
      status: "completed", assignedWorkers: [worker._id], workersNeeded: 1,
      startedAt: new Date(now - (daysAgo + 1) * DAY), completedAt: new Date(now - daysAgo * DAY), createdAt: new Date(now - (daysAgo + 2) * DAY),
    });
    await Response.create({ request: r._id, worker: worker._id, initiatedBy: "customer", status: "accepted", decidedAt: new Date(now - (daysAgo + 2) * DAY) });
    await Review.create({ request: r._id, worker: worker._id, customer: customer._id, rating, comment });
    return r;
  }
  await completedJob(asha, W("Ramesh Kumar"), "plumber", "Kitchen tap leaking", 5, "Came on time and fixed it quickly.", 20);
  await completedJob(asha, W("Mohammed Imran"), "electrician", "Ceiling fan installation", 5, "Very neat wiring work.", 35);
  await completedJob(cafe, W("Pooja Sharma"), "cleaning", "Cafe deep cleaning", 4, "Good cleaning, slightly late.", 12);
  await completedJob(cafe, W("Raju Yadav"), "plumber", "Wash basin pipe replacement", 4, "", 40);
  await completedJob(builders, W("Harish Meena"), "painter", "Paint site office", 5, "Excellent finish.", 15);
  await completedJob(asha, W("Sunita Devi"), "cleaning", "Diwali deep cleaning", 5, "Very thorough. Will book again.", 50);

  for (const w of workers) {
    const [agg] = await Review.aggregate([{ $match: { worker: w._id } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]);
    if (agg) await Worker.updateOne({ _id: w._id }, { ratingAvg: agg.avg, ratingCount: agg.n, completedJobs: agg.n });
  }

  // --- Open requests (for workers' "Find work") ---
  await WorkRequest.create({
    customer: asha._id, mode: "open", category: "painter", title: "Paint 2BHK flat before the holidays",
    description: "Two bedrooms, hall and kitchen. Walls only, putty where needed. Paint will be provided.",
    skills: ["Interior painting", "Putty"], city: "Pune", area: "Kothrud", pincode: "411038",
    preferredDate: new Date(now + 5 * DAY), duration: "4 days", workersNeeded: 2, budget: { amount: 700, unit: "day" },
  });
  await WorkRequest.create({
    customer: cafe._id, mode: "open", category: "cleaning", title: "Weekly cafe cleaning (Sunday mornings)",
    description: "Floor scrubbing, kitchen degreasing and washroom cleaning. About 4 hours.",
    skills: ["Kitchen cleaning", "Floor scrubbing"], city: "Delhi", area: "Lajpat Nagar", pincode: "110024",
    preferredDate: new Date(now + 3 * DAY), timeOfDay: "morning", duration: "4 hours", budget: { amount: 800, unit: "job" },
  });
  await WorkRequest.create({
    customer: builders._id, mode: "open", category: "mason", title: "Need 3 masons for boundary wall",
    description: "Brick boundary wall, about 60 ft. Material on site.", skills: ["Brick work", "Plaster"],
    city: "Jaipur", area: "Malviya Nagar", pincode: "302017", preferredDate: new Date(now + 7 * DAY),
    duration: "6 days", workersNeeded: 3, budget: { amount: 800, unit: "day" },
  });
  const shifting = await WorkRequest.create({
    customer: asha._id, mode: "open", category: "movers", title: "Help shifting furniture to new flat",
    description: "Sofa, 2 beds, fridge and boxes. Same building, 3rd floor to 1st floor. Lift available.",
    skills: ["Furniture moving", "Loading / unloading"], city: "Pune", area: "Hadapsar", pincode: "411028",
    preferredDate: new Date(now + 2 * DAY), timeOfDay: "morning", duration: "Half day", workersNeeded: 2, budget: { amount: 1200, unit: "job" },
  });
  const interested = await Response.create({
    request: shifting._id, worker: W("Vijay Pawar")._id, initiatedBy: "worker", status: "interested",
    note: "I can come with one more helper. We have straps and blankets.", quote: { amount: 1400, unit: "job" },
  });
  await Message.create({ response: interested._id, senderRole: "worker", sender: W("Vijay Pawar")._id, text: "Namaste, is the fridge double door? Then we need 3 people." });

  // --- A direct invitation waiting for a worker's answer ---
  const direct = await WorkRequest.create({
    customer: asha._id, mode: "direct", category: "plumber", title: "Bathroom flush not working",
    description: "Flush tank keeps running. Need repair this week.", city: "Pune", area: "Kothrud", pincode: "411038",
    preferredDate: new Date(now + 1 * DAY), timeOfDay: "evening", budget: { amount: 500, unit: "job" },
  });
  await Response.create({ request: direct._id, worker: W("Ramesh Kumar")._id, initiatedBy: "customer", status: "invited", note: "Please come after 6 pm." });
  await Notification.create({ userRole: "worker", user: W("Ramesh Kumar")._id, message: `New work request: "${direct.title}" in Pune. Tap to accept or decline.`, type: "request", link: `/requests/${direct._id}` });
  await Notification.create({ userRole: "customer", user: asha._id, message: `Vijay Pawar is interested in "${shifting.title}".`, type: "response", link: `/requests/${shifting._id}` });

  // --- An active (assigned) job ---
  const active = await WorkRequest.create({
    customer: cafe._id, mode: "direct", category: "electrician", title: "Install 4 new lights in seating area",
    city: "Delhi", area: "Lajpat Nagar", pincode: "110024", preferredDate: new Date(now + 1 * DAY),
    status: "assigned", assignedWorkers: [W("Deepak Singh")._id], budget: { amount: 1200, unit: "job" },
  });
  await Response.create({ request: active._id, worker: W("Deepak Singh")._id, initiatedBy: "customer", status: "accepted", decidedAt: new Date() });

  return { workers: workers.length, customers: customers.length };
}

async function seedIfEmpty(url) {
  if (isRemote(url)) {
    console.log("Seed skipped: database looks remote (Atlas). Demo data is only for local databases.");
    return;
  }
  const conn = await mongoose.connect(url);
  try {
    const n = await Worker.countDocuments({}); // exact count: metadata counts can be stale after an unclean shutdown
    if (n === 0) {
      const r = await seed();
      console.log(`Seeded fictional demo data: ${r.workers} workers, ${r.customers} customers (password: ${PASSWORD})`);
    }
  } finally {
    await conn.disconnect();
  }
}

if (require.main === module) {
  require("dotenv").config();
  const url = process.env.MONGO_URL;
  (async () => {
    if (!url) throw new Error("MONGO_URL not set");
    if (isRemote(url)) throw new Error("Refusing to seed a non-local database. Demo data is for localhost only.");
    await mongoose.connect(url);
    if (process.argv.includes("--reset")) {
      for (const M of [Worker, Employer, WorkRequest, Response, Message, Review, Notification, Report]) await M.deleteMany({});
      console.log("Local demo collections cleared.");
    }
    if ((await Worker.countDocuments({})) > 0) console.log("Database not empty — skipping seed. Use --reset to start over.");
    else console.log(await seed());
    await mongoose.disconnect();
  })().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}

module.exports = { seed, seedIfEmpty, isRemote, PASSWORD };
