import test from "node:test";
import assert from "node:assert/strict";
import { circleAreaKm2, estimatePopulation, haversineDistanceMeters, simulateVoluntarySpread } from "../src/core/math.js";

test("surface du cercle de rayon 1 km", () => assert.ok(Math.abs(circleAreaKm2(1) - Math.PI) < 1e-12));
test("population estimée", () => assert.ok(Math.abs(estimatePopulation(2, 100) - 400 * Math.PI) < 1e-10));
test("distance d'un point à lui-même égale zéro", () => assert.equal(haversineDistanceMeters({latitude:0,longitude:0},{latitude:0,longitude:0}),0));
test("distance approximative Ouagadougou-Paris est plausible", () => {
  const d = haversineDistanceMeters({latitude:12.3714,longitude:-1.5197},{latitude:48.8566,longitude:2.3522});
  assert.ok(d > 4000000 && d < 5000000);
});
test("simulateur respecte le plafond", () => {
  const result = simulateVoluntarySpread({initial:10,probability:1,contacts:20,duplicateRate:0,audienceCap:100,generations:10});
  assert.equal(result.reached,100);
  assert.ok(result.rows.every(row => row.cumulative <= 100));
});
test("audience nulle ne provoque pas de division par zéro", () => {
  const result = simulateVoluntarySpread({audienceCap:0});
  assert.equal(result.percentage,0);
});
test("paramètre hors limites rejeté", () => assert.throws(() => simulateVoluntarySpread({probability:2}), RangeError));

test("population initiale fractionnaire rejetée", () => {
  assert.throws(() => simulateVoluntarySpread({initial: 1.5}), RangeError);
});
test("population initiale négative rejetée", () => {
  assert.throws(() => simulateVoluntarySpread({initial: -1}), RangeError);
});
test("population initiale supérieure au plafond bornée", () => {
  const result = simulateVoluntarySpread({initial: 12, audienceCap: 5, generations: 0});
  assert.equal(result.reached, 5);
  assert.equal(result.percentage, 100);
});
