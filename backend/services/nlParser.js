// Rule-based natural-language understanding for work requests.
//
// Turns "Need 2 people to help shift furniture tomorrow morning in Pune, budget ₹800"
// into structured suggestions. It never invents values: anything it cannot find is
// reported in `missing`, and the customer must confirm every suggestion before a
// request is created. Supports English, Hinglish and common Hindi words.
//
// Runs locally, free and fast — no LLM call is needed for this task.

const { CATEGORIES, byKey } = require("../data/categories");
const { cityIndex } = require("../data/cities");

const NUM_WORDS = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  a: 1, an: 1, single: 1, couple: 2, few: 3,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10,
  "एक": 1, "दो": 2, "तीन": 3, "चार": 4, "पांच": 5, "पाँच": 5, "छह": 6, "सात": 7, "आठ": 8, "नौ": 9, "दस": 10,
};
// Number words without "a"/"an", so "a cook" is not read as a count.
const NUM_ALT_NO_ARTICLE = Object.keys(NUM_WORDS).filter((w) => w !== "a" && w !== "an").join("|");
// Single-word trade names ("electrician", "mistri") used to read counts like "2 electricians".
const ROLE_WORDS = new Set(
  CATEGORIES.flatMap((c) => [c.key, c.name, ...(c.keywords || [])])
    .map((w) => String(w).toLowerCase())
    .filter((w) => /^[a-z\u0900-\u097f]+$/.test(w))
);
const NUM_ALT = Object.keys(NUM_WORDS).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

const WEEKDAYS = [
  ["sunday", "sun", "ravivar", "itwar", "रविवार"],
  ["monday", "mon", "somvar", "सोमवार"],
  ["tuesday", "tue", "tues", "mangalvar", "मंगलवार"],
  ["wednesday", "wed", "budhvar", "बुधवार"],
  ["thursday", "thu", "thurs", "guruvar", "veervar", "गुरुवार"],
  ["friday", "fri", "shukravar", "शुक्रवार"],
  ["saturday", "sat", "shanivar", "शनिवार"],
];

const isAscii = (s) => /^[\x00-\x7F]*$/.test(s);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function hasWord(text, word) {
  if (!isAscii(word)) return text.includes(word);
  // Words of 4+ letters also match their plural ("painters", "taps" via "tap" is too short to risk).
  const plural = word.length >= 4 && /[a-z]$/.test(word) ? "(?:s|es)?" : "";
  return new RegExp(`(^|[^a-z0-9])${esc(word)}${plural}([^a-z0-9]|$)`, "i").test(text);
}

function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
const addDays = (d, n) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Extra phrases that disambiguate common requests (weight 2).
const PHRASES = {
  movers: ["moving furniture", "move furniture", "shift furniture", "shifting furniture", "house shifting", "shifting house", "shift house", "help with moving", "help me move"],
  painter: ["paint my house", "paint the house", "paint my room", "paint walls"],
  cleaning: ["clean my house", "clean the house", "deep cleaning", "bathroom cleaning"],
  electrician: ["wiring repair", "fan not working", "light not working", "no electricity"],
  plumber: ["water leak", "tap leaking", "pipe burst", "blocked drain"],
  repair: ["ac service", "ac repair", "fridge not cooling", "washing machine repair"],
};

function detectCategory(text) {
  const scores = {};
  for (const c of CATEGORIES) {
    let s = 0;
    for (const kw of c.keywords) {
      if (hasWord(text, kw.toLowerCase())) s += kw.includes(" ") ? 2 : 1;
    }
    for (const p of PHRASES[c.key] || []) if (text.includes(p)) s += 2;
    // Generic words ("worker", "helper") shouldn't beat a specific trade.
    if (c.key === "labour") s *= 0.5;
    if (s > 0) scores[c.key] = s;
  }
  const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  if (!ranked.length) return { category: null, confidence: "none", alternatives: [] };
  const [top, topScore] = ranked[0];
  const second = ranked[1]?.[1] || 0;
  const confidence = topScore >= 2 && topScore > second ? "high" : topScore > second ? "medium" : "low";
  return {
    category: top,
    confidence,
    alternatives: ranked.slice(1, 4).map(([k]) => k),
  };
}

function detectDate(text, now) {
  const today = startOfDay(now);
  const tests = [
    [/(day after tomorrow|parso|परसों)/, () => addDays(today, 2), "day after tomorrow"],
    [/(^|[^a-z])(tomorrow|tmrw|tmr|kal)([^a-z]|$)|कल/, () => addDays(today, 1), "tomorrow"],
    [/(^|[^a-z])(today|tonight|aaj|abhi|right now|asap|urgent)([^a-z]|$)|आज|अभी/, () => today, "today"],
    [/(this )?weekend/, () => addDays(today, (6 - today.getDay() + 7) % 7 || 7), "this weekend"],
    [/next week|agle hafte|अगले हफ्ते/, () => addDays(today, 7), "next week"],
  ];
  for (const [re, fn, label] of tests) if (re.test(text)) return { date: ymd(fn()), label };

  for (let i = 0; i < WEEKDAYS.length; i++) {
    if (WEEKDAYS[i].some((w) => hasWord(text, w))) {
      let diff = (i - today.getDay() + 7) % 7;
      if (diff === 0) diff = 7;
      if (/next\s+\w+day/.test(text) && diff < 7) diff += 0; // "next monday" = upcoming monday
      return { date: ymd(addDays(today, diff)), label: WEEKDAYS[i][0] };
    }
  }
  const m = text.match(/(^|\D)([0-3]?\d)[/\-.]([01]?\d)(?:[/\-.](\d{2,4}))?(\D|$)/);
  if (m) {
    const d = Number(m[2]);
    const mo = Number(m[3]) - 1;
    let y = m[4] ? Number(m[4]) : today.getFullYear();
    if (y < 100) y += 2000;
    const dt = new Date(y, mo, d);
    if (dt.getMonth() === mo && dt.getDate() === d) {
      if (!m[4] && dt < today) dt.setFullYear(y + 1);
      return { date: ymd(dt), label: ymd(dt) };
    }
  }
  return null;
}

function detectTimeOfDay(text) {
  if (/morning|subah|सुबह/.test(text)) return "morning";
  if (/afternoon|dopahar|दोपहर/.test(text)) return "afternoon";
  if (/evening|night|shaam|sham|शाम|रात/.test(text)) return "evening";
  return "";
}

function toNum(s) {
  if (s === undefined) return undefined;
  const k = String(s).toLowerCase();
  if (k in NUM_WORDS) return NUM_WORDS[k];
  const n = Number(k.replace(/,/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function detectWorkers(text) {
  const re = new RegExp(
    `(?:^|[^a-z0-9])(\\d{1,2}|${NUM_ALT})\\s*(?:of\\s+)?(?:more\\s+)?(people|persons|person|workers|helpers|labourers|labours|labors|laborers|men|women|guys|hands|painters|cleaners|cooks|drivers|maids|log|aadmi|लोग|मजदूर|आदमी)`,
    "i"
  );
  let m = text.match(re);
  if (!m) {
    // "2 electricians", "3 mistri": a count followed by a single-word trade name.
    const re2 = new RegExp(`(?:^|[^a-z0-9])(\\d{1,2}|${NUM_ALT_NO_ARTICLE})\\s+([a-z\\u0900-\\u097f]+)`, "gi");
    for (const mm of text.matchAll(re2)) {
      const w = mm[2].toLowerCase();
      if (ROLE_WORDS.has(w) || ROLE_WORDS.has(w.replace(/e?s$/, ""))) { m = mm; break; }
    }
  }
  if (!m) return null;
  const n = toNum(m[1]);
  return n && n >= 1 && n <= 50 ? n : null;
}

function detectBudget(text) {
  const unitOf = (s) => (/(per|\/|a|each)\s*(hour|hr)|hourly|ghante/.test(s) ? "hour"
    : /(per|\/|a|each)\s*day|daily|per din|roz|प्रति दिन|रोज/.test(s) ? "day" : "job");
  const patterns = [
    /(?:₹|rs\.?|inr|rupees?)\s*(\d[\d,]*(?:\.\d+)?)\s*(k)?([^.,;]{0,15})/i,
    /(\d[\d,]*(?:\.\d+)?)\s*(k)?\s*(?:₹|rs\.?|rupees?|rupaye|रुपये|\/-)([^.,;]{0,15})/i,
    /budget\s*(?:is|of|:|around|approx|upto|up to)?\s*(\d[\d,]*)\s*(k)?([^.,;]{0,15})/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m) {
      let amount = toNum(m[1]);
      if (m[2]) amount *= 1000;
      if (amount && amount > 0 && amount < 10000000) return { amount, unit: unitOf(m[0]), span: m[0] };
    }
  }
  return null;
}

function detectDuration(text) {
  if (/half[\s-]?day|aadha din|आधा दिन/.test(text)) return "Half day";
  if (/full[\s-]?day|whole day|pura din|पूरा दिन/.test(text)) return "Full day";
  const m = text.match(new RegExp(`(?:^|[^a-z0-9])(\\d{1,3}|${NUM_ALT})\\s*(hours?|hrs?|ghante|घंटे|days?|din|दिन|weeks?|months?)`, "i"));
  if (!m) return "";
  const n = toNum(m[1]);
  if (!n) return "";
  const u = m[2].toLowerCase();
  const unit = /hour|hr|ghante|घंटे/.test(u) ? "hour" : /week/.test(u) ? "week" : /month/.test(u) ? "month" : "day";
  return `${n} ${unit}${n > 1 ? "s" : ""}`;
}

function detectPlace(text, original, budgetSpan) {
  const scrubbed = budgetSpan ? text.replace(budgetSpan.toLowerCase(), " ") : text;
  const pin = scrubbed.match(/(^|\D)([1-9]\d{5})(\D|$)/);
  let city = "";
  for (const [key, c] of cityIndex) {
    if (hasWord(text, key)) {
      city = c.name;
      break;
    }
  }
  let area = "";
  const am = original.match(/\b(?:in|at|near)\s+([A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?)/);
  if (am && !cityIndex.has(am[1].toLowerCase())) area = am[1];
  if (!area && city) {
    // "Hadapsar Pune" / "Kothrud, Pune": a capitalised word right before the city name.
    const cm = original.match(new RegExp(`\\b([A-Z][a-zA-Z]{2,})\\s*,?\\s+${city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i"));
    if (cm && /^[A-Z]/.test(cm[1]) && !cityIndex.has(cm[1].toLowerCase()) && !/^(In|At|Near|From|To|Budget)$/i.test(cm[1])) area = cm[1];
  }
  const nearMe = /near me|nearby|paas|पास|around me/.test(text);
  return { city, area, pincode: pin ? pin[2] : "", nearMe };
}

function detectSkills(text, category) {
  if (!category) return [];
  const out = [];
  for (const s of byKey[category].skills) {
    const words = s.toLowerCase().split(/[\s/]+/).filter((w) => w.length > 2);
    if (words.some((w) => hasWord(text, w) || hasWord(text, w.replace(/s$/, "")))) out.push(s);
  }
  return out.slice(0, 4);
}

function makeTitle(original, category, skills = []) {
  const first = original.split(/[.!?\n]/)[0].trim().replace(/\s+/g, " ");
  // A long first sentence makes a poor title: prefer "Electrician: Switch board, Fan installation".
  if (first.length > 60 && category && skills.length) {
    return `${byKey[category].name}: ${skills.slice(0, 3).join(", ")}`;
  }
  if (first.length >= 8) {
    const t = first.length > 80 ? first.slice(0, 77).trim() + "…" : first;
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  return category ? `${byKey[category].name} needed` : "Work needed";
}

function parseRequest(input, { now = new Date() } = {}) {
  const original = String(input || "").slice(0, 1500).trim();
  if (!original) {
    return { ok: false, error: "Please describe the work you need done." };
  }
  const text = original.toLowerCase();
  const cat = detectCategory(text);
  const date = detectDate(text, now);
  const budget = detectBudget(text);
  const place = detectPlace(text, original, budget?.span);
  const result = {
    ok: true,
    category: cat.category,
    categoryConfidence: cat.confidence,
    alternatives: cat.alternatives,
    description: original,
    skills: detectSkills(text, cat.category),
    preferredDate: date ? date.date : null,
    dateLabel: date ? date.label : null,
    timeOfDay: detectTimeOfDay(text),
    workersNeeded: detectWorkers(text) || 1,
    workersNeededFound: Boolean(detectWorkers(text)),
    budget: budget ? { amount: budget.amount, unit: budget.unit } : null,
    duration: detectDuration(text),
    city: place.city,
    area: place.area,
    pincode: place.pincode,
    nearMe: place.nearMe,
  };
  result.missing = [
    !result.category && "category",
    !result.city && !result.pincode && !result.nearMe && "location",
    !result.preferredDate && "date",
    !result.budget && "budget",
  ].filter(Boolean);
  result.tips = [];
  if (!result.category) result.tips.push("Pick the type of work from the list, e.g. plumber, painter, cleaning.");
  result.title = makeTitle(original, result.category, result.skills);
  if (result.missing.includes("location")) result.tips.push("Add your area, city or 6-digit PIN code so nearby workers can find you.");
  if (result.missing.includes("date")) result.tips.push("Say when you need it, e.g. today, tomorrow, Saturday.");
  if (result.missing.includes("budget")) result.tips.push("A budget (₹) helps workers decide quickly. It is only a guide — you agree the final price with the worker.");
  return result;
}

module.exports = { parseRequest, detectCategory };
