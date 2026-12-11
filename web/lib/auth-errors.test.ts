import { test } from "node:test";
import assert from "node:assert/strict";
import { friendlyAuthError } from "./maker-store";

test("login errors are explained in plain words", () => {
  assert.match(friendlyAuthError("Asili is still being tested, so only invited test numbers can log in for now.", 403), /invited test numbers/);
  assert.match(friendlyAuthError("Token has expired or is invalid", 403), /doesn't match or has expired/);
  assert.match(friendlyAuthError("For security purposes, you can only request this after 52 seconds.", 429), /wait a minute/);
  assert.match(friendlyAuthError("Unsupported phone provider", 400), /isn't switched on yet/);
});

test("tokens coming back from Google/Facebook are read from the link", async () => {
  const { parseAuthHash } = await import("./maker-store");
  const ok = parseAuthHash("#access_token=a.b.c&expires_in=3600&refresh_token=r1&token_type=bearer");
  assert.deepEqual(ok, { accessToken: "a.b.c", refreshToken: "r1", expiresIn: 3600 });
  const bad = parseAuthHash("#error=access_denied&error_description=User+cancelled+login");
  assert.deepEqual(bad, { error: "User cancelled login" });
  assert.match(friendlyAuthError("Manual linking is disabled", 404), /isn't switched on yet/);
  assert.match(friendlyAuthError("Identity is already linked to another user", 422), /already belongs/);
});

test("each login step gets its own message (audit)", () => {
  assert.match(friendlyAuthError("Error sending otp to provider", 500, "send"), /Couldn't send a code/);
  assert.doesNotMatch(friendlyAuthError("Error sending otp to provider", 500, "send"), /doesn't match/);
  assert.match(friendlyAuthError("Invalid Refresh Token: Refresh Token Not Found", 400, "other"), /login has expired/);
  assert.match(friendlyAuthError("Token has expired or is invalid", 403, "verify"), /doesn't match/);
});
