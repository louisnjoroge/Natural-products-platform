import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDistance, formatDuration, parseLatLng, parseOsrm, phoneMapsLink, routeUrl, stepText } from "./directions";

test("route URL uses the right profile and lng,lat order", () => {
  const u = routeUrl("foot", { lat: -1.2925, lng: 36.7875 }, { lat: -1.2297, lng: 36.8045 }, "https://r.example");
  assert.equal(u, "https://r.example/routed-foot/route/v1/driving/36.78750,-1.29250;36.80450,-1.22970?overview=full&geometries=geojson&steps=true");
  assert.ok(routeUrl("car", { lat: 0, lng: 37 }, { lat: 0, lng: 37 }).includes("/routed-car/"));
});

test("only points in and around Kenya are accepted", () => {
  assert.deepEqual(parseLatLng("-1.2925,36.7875"), { lat: -1.2925, lng: 36.7875 });
  assert.equal(parseLatLng("51.5,-0.12"), null); // London
  assert.equal(parseLatLng("abc"), null);
  assert.equal(parseLatLng(null), null);
});

test("turn-by-turn wording", () => {
  assert.equal(stepText({ name: "Ngong Road", maneuver: { type: "turn", modifier: "left" } }), "Turn left onto Ngong Road");
  assert.equal(stepText({ name: "Limuru Road", maneuver: { type: "roundabout", exit: 2 } }), "At the roundabout, take the 2nd exit onto Limuru Road");
  assert.equal(stepText({ name: "Argwings Kodhek Road", maneuver: { type: "depart" } }), "Head out on Argwings Kodhek Road");
  assert.equal(stepText({ maneuver: { type: "arrive" } }), "You have arrived");
  assert.equal(stepText({ name: "", maneuver: { type: "turn", modifier: "slight right" } }), "Turn slight right");
});

test("OSRM response becomes a route; repeated steps are merged", () => {
  const r = parseOsrm({
    code: "Ok",
    routes: [{
      distance: 4321.4, duration: 734.2,
      geometry: { coordinates: [[36.7875, -1.2925], [36.80, -1.26], [36.8045, -1.2297]] },
      legs: [{ steps: [
        { name: "Argwings Kodhek Road", distance: 500, maneuver: { type: "depart" } },
        { name: "Ngong Road", distance: 1200, maneuver: { type: "turn", modifier: "right" } },
        { name: "Ngong Road", distance: 300, maneuver: { type: "turn", modifier: "right" } },
        { name: "Limuru Road", distance: 20.4, maneuver: { type: "roundabout", exit: 2 } },
        { name: "Limuru Road", distance: 600.3, maneuver: { type: "exit roundabout" } },
        { name: "", distance: 0, maneuver: { type: "arrive" } },
      ] }],
    }],
  }, "car")!;
  assert.equal(r.distanceM, 4321);
  assert.equal(r.durationS, 734);
  assert.deepEqual(r.line[0], [-1.2925, 36.7875]);
  assert.equal(r.steps.length, 4);
  assert.equal(r.steps[1].distanceM, 1500);
  assert.equal(r.steps[2].text, "At the roundabout, take the 2nd exit onto Limuru Road");
  assert.equal(r.steps[2].distanceM, 621);
  assert.equal(parseOsrm({ code: "NoRoute" }, "car"), null);
});

test("time and distance labels", () => {
  assert.equal(formatDuration(734), "12 min");
  assert.equal(formatDuration(5400), "1 h 30 min");
  assert.equal(formatDistance(432), "430 m");
  assert.equal(formatDistance(4321), "4.3 km");
  assert.equal(formatDistance(152_000), "152 km");
});

test("phone map app link: chooser on Android", () => {
  assert.ok(phoneMapsLink({ lat: -1.23, lng: 36.8, name: "Village Market" }, "Mozilla/5.0 (Linux; Android 12; HUAWEI)").startsWith("geo:-1.23,36.8?q="));
  assert.ok(phoneMapsLink({ lat: -1.23, lng: 36.8 }, "iPhone").startsWith("https://maps.apple.com/"));
});
