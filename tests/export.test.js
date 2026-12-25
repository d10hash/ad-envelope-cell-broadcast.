import test from "node:test";
import assert from "node:assert/strict";
import { campaignsToCSV } from "../src/services/export.js";

test("CSV conserve les champs et échappe les guillemets", () => {
  const csv = campaignsToCSV([{id:"1",title:'Campagne "test"',message:"Bonjour, monde"}]);
  assert.ok(csv.startsWith("\uFEFF"));
  assert.ok(csv.includes('"Campagne ""test"""'));
  assert.ok(csv.includes('"Bonjour, monde"'));
});

test("CSV neutralise les formules tableur dans les champs texte", () => {
  const csv = campaignsToCSV([{id:"1",title:'=HYPERLINK("https://example.invalid")',message:"  +SUM(1,1)"}]);
  assert.ok(csv.includes('"\'=HYPERLINK(""https://example.invalid"")"'));
  assert.ok(csv.includes('"\'  +SUM(1,1)"'));
});

test("CSV ne transforme pas les nombres négatifs en texte formule", () => {
  const csv = campaignsToCSV([{id:"1",latitude:-12.5,longitude:-1.5}]);
  assert.ok(csv.includes('"-12.5"'));
  assert.ok(csv.includes('"-1.5"'));
});
