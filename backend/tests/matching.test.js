const { scoreWorker, scoreRequestForWorker } = require("../services/matching");

const base = {
  services: ["plumber"], skills: ["Leak repair"], city: "Pune", pincode: "411038", area: "Kothrud",
  availability: { status: "available", days: [0, 1, 2, 3, 4, 5, 6] }, charge: { amount: 500, unit: "day" },
  experienceYears: 5, ratingAvg: 0, ratingCount: 0, createdAt: new Date(Date.now() - 200 * 86400000),
};
const need = { category: "plumber", place: { city: "Pune", pincode: "411038" } };

describe("matching", () => {
  test("excludes workers who don't offer the service", () => {
    expect(scoreWorker({ ...base, services: ["painter"] }, need)).toBeNull();
  });

  test("closer workers score higher than far ones", () => {
    const near = scoreWorker(base, need);
    const far = scoreWorker({ ...base, city: "Delhi", pincode: "110024", area: "" }, need);
    expect(near.score).toBeGreaterThan(far.score);
    expect(near.reasons.map((r) => r.code)).toContain("same_pincode");
  });

  test("radius filter uses exact GPS distance", () => {
    const withGps = { ...base, locationCoords: { coordinates: [73.8077, 18.5074] } };
    const farGps = { ...base, locationCoords: { coordinates: [73.95, 18.62] } }; // ~20 km
    const n = { ...need, place: { coords: { coordinates: [73.8077, 18.5074] } }, radiusKm: 5 };
    expect(scoreWorker(withGps, n)).not.toBeNull();
    expect(scoreWorker(farGps, n)).toBeNull();
  });

  test("a new worker with no reviews is not scored below an average-rated worker", () => {
    const newbie = scoreWorker({ ...base, ratingCount: 0 }, need);
    const average = scoreWorker({ ...base, ratingAvg: 3.5, ratingCount: 4 }, need);
    expect(newbie.score).toBeGreaterThanOrEqual(average.score);
    expect(newbie.reasons.map((r) => r.code)).toContain("new_worker");
  });

  test("newcomer discovery boost applies only to recent joiners without reviews", () => {
    const fresh = scoreWorker({ ...base, createdAt: new Date() }, need);
    expect(fresh.reasons.map((r) => r.code)).toContain("newcomer_boost");
    const old = scoreWorker(base, need);
    expect(old.reasons.map((r) => r.code)).not.toContain("newcomer_boost");
  });

  test("experience is capped so very long careers don't bury others", () => {
    const ten = scoreWorker({ ...base, experienceYears: 10 }, need);
    const forty = scoreWorker({ ...base, experienceYears: 40 }, need);
    expect(forty.score).toBe(ten.score);
  });

  test("availability: away workers are filtered when availableOnly", () => {
    expect(scoreWorker({ ...base, availability: { status: "away" } }, { ...need, availableOnly: true })).toBeNull();
  });

  test("budget compatibility", () => {
    const within = scoreWorker(base, { ...need, budget: { amount: 600, unit: "day" } });
    const above = scoreWorker(base, { ...need, budget: { amount: 300, unit: "day" } });
    expect(within.score).toBeGreaterThan(above.score);
    expect(within.reasons.map((r) => r.code)).toContain("within_budget");
  });

  test("protected attributes have no effect", () => {
    const a = scoreWorker({ ...base, gender: "female", age: 22 }, need);
    const b = scoreWorker({ ...base, gender: "male", age: 55 }, need);
    expect(a.score).toBe(b.score);
  });

  test("open requests matched for a worker", () => {
    const r = { category: "plumber", city: "Pune", pincode: "411038", skills: ["Leak repair"], title: "Leak", description: "", createdAt: new Date() };
    const s = scoreRequestForWorker(r, base);
    expect(s.score).toBeGreaterThan(50);
    expect(scoreRequestForWorker({ ...r, category: "painter" }, base)).toBeNull();
  });
});
