const { parseRequest } = require("../services/nlParser");

// Fixed "now": Monday 14 Dec 2026, 10:00 local time.
const now = new Date(2026, 11, 14, 10, 0, 0);
const p = (text) => parseRequest(text, { now });

describe("natural-language request parser", () => {
  test("electrician near me", () => {
    const r = p("Find an electrician near me");
    expect(r.category).toBe("electrician");
    expect(r.nearMe).toBe(true);
    expect(r.missing).not.toContain("location");
  });

  test("paint my house", () => {
    const r = p("I need someone to paint my house");
    expect(r.category).toBe("painter");
    expect(r.categoryConfidence).toBe("high");
  });

  test("plumber available tomorrow", () => {
    const r = p("Find a plumber available tomorrow");
    expect(r.category).toBe("plumber");
    expect(r.preferredDate).toBe("2026-12-15");
    expect(r.dateLabel).toBe("tomorrow");
  });

  test("two people to help moving furniture", () => {
    const r = p("I need two people to help with moving furniture");
    expect(r.category).toBe("movers");
    expect(r.workersNeeded).toBe(2);
    expect(r.workersNeededFound).toBe(true);
  });

  test("budget, city, PIN, time of day and duration", () => {
    const r = p("Need 3 helpers for loading on Saturday morning in Pune 411028, budget ₹1,500 per day for 2 days");
    expect(r.workersNeeded).toBe(3);
    expect(r.preferredDate).toBe("2026-12-19");
    expect(r.timeOfDay).toBe("morning");
    expect(r.city).toBe("Pune");
    expect(r.pincode).toBe("411028");
    expect(r.budget).toEqual({ amount: 1500, unit: "day" });
    expect(r.duration).toBe("2 days");
  });

  test("budget amounts are not mistaken for PIN codes", () => {
    const r = p("AC service needed, budget rs 100000");
    expect(r.category).toBe("repair");
    expect(r.budget.amount).toBe(100000);
    expect(r.pincode).toBe("");
  });

  test("Hinglish and Hindi", () => {
    expect(p("kal subah nal theek karna hai").category).toBe("plumber");
    expect(p("kal subah nal theek karna hai").preferredDate).toBe("2026-12-15");
    const hi = p("मुझे घर की सफाई के लिए दो लोग चाहिए");
    expect(hi.category).toBe("cleaning");
    expect(hi.workersNeeded).toBe(2);
  });

  test("ambiguous / unsupported input is reported honestly", () => {
    const r = p("hello there");
    expect(r.ok).toBe(true);
    expect(r.category).toBeNull();
    expect(r.missing).toEqual(expect.arrayContaining(["category", "location", "date", "budget"]));
    expect(r.tips.length).toBeGreaterThan(0);
  });

  test("empty input", () => {
    expect(p("   ").ok).toBe(false);
  });

  test("reads counts written as trade names, plurals and area before city", () => {
    const r = p("kal subah 2 electrician chahiye, Hadapsar Pune 411028, budget 800 per day");
    expect(r.category).toBe("electrician");
    expect(r.workersNeeded).toBe(2);
    expect(r.area).toBe("Hadapsar");
    expect(r.city).toBe("Pune");
    const q = p("Need 3 painters in Kothrud, Pune");
    expect(q.category).toBe("painter");
    expect(q.workersNeeded).toBe(3);
    expect(p("2 bhk flat cleaning").workersNeededFound).toBe(false);
  });

  test("does not invent values", () => {
    const r = p("Need a cook");
    expect(r.budget).toBeNull();
    expect(r.preferredDate).toBeNull();
    expect(r.city).toBe("");
    expect(r.workersNeeded).toBe(1);
    expect(r.workersNeededFound).toBe(false);
  });
});
