import { test } from "node:test";
import assert from "node:assert/strict";
import { withMsg } from "./format.ts";

test("withMsg pone el mensaje antes del ancla", () => {
  assert.equal(withMsg("/cuenta#dirigir", "ok", "hecho"), "/cuenta?ok=hecho#dirigir");
  assert.equal(withMsg("/mesas?tab=recluta", "err", "a b"), "/mesas?tab=recluta&err=a%20b");
  assert.equal(withMsg("/jugador", "ok", "x"), "/jugador?ok=x");
});
