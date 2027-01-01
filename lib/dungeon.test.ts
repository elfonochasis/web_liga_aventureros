import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutDungeon, seedFrom } from "./dungeon.ts";

const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

for (const shape of ["wide", "tall", "square"] as const) {
  for (const n of [1, 6, 14, 24]) {
    test(`${shape} con ${n} salas: sin solapes, unidas, dentro del hueco y repetible`, () => {
      const seed = seedFrom(`prueba-${shape}-${n}`);
      const a = layoutDungeon(n, seed, shape, 12);
      assert.ok(a.rooms.length >= Math.min(n, 6), `solo ${a.rooms.length} salas`);
      for (let i = 0; i < a.rooms.length; i++)
        for (let j = i + 1; j < a.rooms.length; j++) assert.ok(!overlap(a.rooms[i], a.rooms[j]), `salas ${i} y ${j}`);
      for (const c of a.corridors) for (const r of a.rooms) assert.ok(!overlap(c, r), `pasillo ${c.from}→${c.to} pisa la sala ${r.index}`);
      assert.equal(a.corridors.length, a.rooms.length - 1, "cada sala menos la entrada tiene su pasillo");
      if (shape === "wide") assert.ok(a.bounds.h <= 12 + 2, `alto ${a.bounds.h}`);
      if (shape === "tall") assert.ok(a.bounds.w <= 12 + 2, `ancho ${a.bounds.w}`);
      assert.deepEqual(layoutDungeon(n, seed, shape, 12), a);
    });
  }
}
