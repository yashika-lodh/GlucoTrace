import { describe, it, expect } from "vitest";
import request from "supertest";
import { createApp } from "./app";

const app = createApp();

// The output contract (docs/AGENTS.md): any object holding a number also holds a string `source`.
function unsourced(v: unknown, at = "body"): string[] {
  if (Array.isArray(v)) return v.flatMap((x, i) => unsourced(x, `${at}[${i}]`));
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const nums = Object.entries(o).filter(
      ([, x]) => typeof x === "number" || (Array.isArray(x) && x.some((y) => typeof y === "number")));
    const here = nums.length && typeof o.source !== "string" ? [`${at}: ${nums.map(([k]) => k).join(", ")}`] : [];
    return [...here, ...Object.entries(o).flatMap(([k, x]) => (x && typeof x === "object" ? unsourced(x, `${at}.${k}`) : []))];
  }
  return [];
}

describe("GET /api/health", () => {
  it("returns ok", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("GET /api/participants", () => {
  it("lists the fixture participants with sources", async () => {
    const res = await request(app).get("/api/participants");
    expect(res.status).toBe(200);
    expect(res.body.participants.map((p: { id: string }) => p.id)).toEqual(["CGMacros-004", "CGMacros-005"]);
    expect(unsourced(res.body)).toEqual([]);
  });
});

describe("GET /api/participants/:id/timeline", () => {
  it("returns readings and meals, each traced to its CGMacros row", async () => {
    const res = await request(app).get("/api/participants/CGMacros-004/timeline");
    expect(res.status).toBe(200);
    expect(res.body.readings.length).toBeGreaterThan(0);
    expect(res.body.readings[0].source).toMatch(/line \d+/);
    expect(res.body.meals.some((m: { has_explanation: boolean }) => m.has_explanation)).toBe(true);
    expect(unsourced(res.body)).toEqual([]);
  });
  it("rejects a bad id and an unknown participant", async () => {
    expect((await request(app).get("/api/participants/bad-id/timeline")).status).toBe(400);
    expect((await request(app).get("/api/participants/CGMacros-999/timeline")).status).toBe(404);
  });
});

describe("GET /api/participants/:id/meals/:ts", () => {
  it("returns facts, cited readings and a verified explanation", async () => {
    const res = await request(app).get("/api/participants/CGMacros-004/meals/2023-09-12T13:29");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("computed");
    expect(res.body.facts.peak).toBe(153);
    expect(res.body.cited_reading_ids.peak).toHaveLength(1);
    expect(res.body.windows).toMatchObject({ baseline_min: 30, peak_min: 120, settle_min: 180, settle_margin_mg_dl: 10 });
    expect(res.body.explanation.label).toBe("verified");
    expect(res.body.explanation.sentences).toHaveLength(3);
    expect(unsourced(res.body)).toEqual([]);
  });
  it("rejects a bad time and an unknown meal", async () => {
    expect((await request(app).get("/api/participants/CGMacros-004/meals/noon")).status).toBe(400);
    expect((await request(app).get("/api/participants/CGMacros-004/meals/2023-09-12T00:00")).status).toBe(404);
  });
});

describe("GET /api/gates", () => {
  it("summarises every gate file with a source", async () => {
    const res = await request(app).get("/api/gates");
    expect(res.status).toBe(200);
    expect(res.body.gates.map((g: { name: string }) => g.name)).toEqual(["handcheck", "verifier", "planted", "review", "plausibility"]);
    expect(unsourced(res.body)).toEqual([]);
  });
});

describe("meal list and skipped meals", () => {
  it("gives each computed meal its rise, with a source", async () => {
    const res = await request(app).get("/api/participants/CGMacros-004/timeline");
    const lunch = res.body.meals.find((m: { ts: string }) => m.ts === "2023-09-12T13:29");
    expect(lunch.response.rise_mg_dl).toBe(56);
    expect(unsourced(res.body)).toEqual([]);
  });
  it("explains a skipped meal with the meals it overlaps", async () => {
    const res = await request(app).get("/api/participants/CGMacros-004/meals/2023-09-12T18:11");
    expect(res.body.status).toBe("skipped");
    expect(res.body.skip).toBe("overlap");
    expect(res.body.nearby_meals.map((m: { ts: string }) => m.ts)).toContain("2023-09-12T18:43");
    expect(unsourced(res.body)).toEqual([]);
  });
  it("counts the hand-checked meals", async () => {
    const res = await request(app).get("/api/gates");
    const hc = res.body.gates.find((g: { name: string }) => g.name === "handcheck");
    expect(hc.total).toBeGreaterThan(0);
    expect(hc.matched).toBe(hc.total);
  });
});

describe("unknown routes", () => {
  it("return 404", async () => {
    expect((await request(app).get("/api/nothing")).status).toBe(404);
  });
});
