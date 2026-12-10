import { test } from "node:test";
import assert from "node:assert/strict";
import { friendlyAuthError } from "./maker-store";

test("login errors are explained in plain words", () => {
  assert.match(friendlyAuthError("Asili is still being tested, so only invited test numbers can log in for now.", 403), /invited test numbers/);
  assert.match(friendlyAuthError("Token has expired or is invalid", 403), /doesn't match or has expired/);
  assert.match(friendlyAuthError("For security purposes, you can only request this after 52 seconds.", 429), /wait a minute/);
  assert.match(friendlyAuthError("Unsupported phone provider", 400), /isn't switched on yet/);
});
