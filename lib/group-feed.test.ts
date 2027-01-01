import { test } from "node:test";
import assert from "node:assert/strict";
import { groupFeed } from "./group-feed.ts";

const ev = (id: string, kind: string, day: string, title = id) => ({ id, kind, title, created_at: `${day}T10:00:00Z` });

test("agrupa 3+ altas de héroe seguidas del mismo día", () => {
  const out = groupFeed([
    ev("a", "hero_created", "2026-12-31", "Ilsa forjado"),
    ev("b", "hero_created", "2026-12-31", "Mira forjada"),
    ev("c", "hero_created", "2026-12-31", "Borgul forjado"),
    ev("d", "report_validated", "2026-12-31"),
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].title, "3 héroes forjados");
  assert.equal(out[0].summary, "Ilsa · Mira · Borgul");
  assert.equal(out[1].id, "d");
});

test("no agrupa tandas cortas ni días distintos", () => {
  const out = groupFeed([
    ev("a", "hero_created", "2026-12-31"),
    ev("b", "hero_created", "2026-12-31"),
    ev("c", "hero_created", "2026-12-30"),
  ]);
  assert.deepEqual(out.map((e) => e.id), ["a", "b", "c"]);
});
