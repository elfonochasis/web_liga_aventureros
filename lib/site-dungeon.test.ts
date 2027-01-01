import { test } from "node:test";
import assert from "node:assert/strict";
import { SITE_ROOMS, SITE_CORRIDORS, roomForPath, route, routePoints } from "./site-dungeon.ts";

const overlap = (a: { x: number; y: number; w: number; h: number }, b: typeof a) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (p: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }) =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

test("las salas no se pisan y cada pasillo une sus dos salas sin cruzar otras", () => {
  for (let i = 0; i < SITE_ROOMS.length; i++)
    for (let j = i + 1; j < SITE_ROOMS.length; j++) assert.ok(!overlap(SITE_ROOMS[i], SITE_ROOMS[j]), `${SITE_ROOMS[i].id}/${SITE_ROOMS[j].id}`);
  for (const c of SITE_CORRIDORS) {
    for (const r of SITE_ROOMS) assert.ok(!overlap(c, r), `pasillo ${c.a}-${c.b} pisa ${r.id}`);
    const grow = { x: c.x - 0.5, y: c.y - 0.5, w: c.w + 1, h: c.h + 1 };
    for (const id of [c.a, c.b]) assert.ok(overlap(grow, SITE_ROOMS.find((r) => r.id === id)!), `pasillo ${c.a}-${c.b} no toca ${id}`);
  }
});

test("desde el Inicio se llega a todas las salas, por su sección", () => {
  for (const r of SITE_ROOMS) {
    const p = route("inicio", r.id);
    assert.equal(p[0], "inicio");
    assert.equal(p.at(-1), r.id);
    for (let i = 1; i < p.length; i++)
      assert.ok(SITE_CORRIDORS.some((c) => (c.a === p[i - 1] && c.b === p[i]) || (c.b === p[i - 1] && c.a === p[i])), `${p[i - 1]}→${p[i]} sin pasillo`);
  }
});

test("el camino dibujado va en tramos rectos y por dentro de salas y pasillos", () => {
  const shapes = [...SITE_ROOMS, ...SITE_CORRIDORS];
  for (const a of SITE_ROOMS)
    for (const b of SITE_ROOMS) {
      const pts = routePoints(route(a.id, b.id));
      for (let i = 1; i < pts.length; i++) {
        const [p, q] = [pts[i - 1], pts[i]];
        assert.ok(p.x === q.x || p.y === q.y, `tramo diagonal ${a.id}→${b.id}`);
        const mid = { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 };
        assert.ok(shapes.some((s) => inside(mid, s)), `tramo fuera del plano ${a.id}→${b.id}`);
      }
    }
});

test("cada página cae en su sala", () => {
  assert.equal(roomForPath("/"), "inicio");
  assert.equal(roomForPath("/ligas/liga-otono-2025/aventuras/x"), "ligas");
  assert.equal(roomForPath("/fama", "?tab=cementerio"), "caidos");
  assert.equal(roomForPath("/fama"), "clasificacion");
  assert.equal(roomForPath("/grupos/los-cuervos"), "companias");
  assert.equal(roomForPath("/gestas"), "actividad");
  assert.equal(roomForPath("/jugador/heroes/nuevo"), "heroes");
  assert.equal(roomForPath("/admin/reglas"), "administrar");
  assert.equal(roomForPath("/ligaslarga"), "inicio");
  assert.equal(roomForPath("/no-existe"), "inicio");
});

test("las migas siguen el menú: subsecciones bajo su sección", () => {
  assert.deepEqual(route("inicio", "actividad"), ["inicio", "novedades", "actividad"]);
  assert.deepEqual(route("inicio", "caidos"), ["inicio", "clasificacion", "caidos"]);
  assert.deepEqual(route("inicio", "ligas"), ["inicio", "ligas"]);
  assert.deepEqual(route("inicio", "dirigir"), ["inicio", "dirigir"]);
});
