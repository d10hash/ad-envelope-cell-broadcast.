import test from "node:test";
import assert from "node:assert/strict";
import { validateCampaign, safeNumber } from "../src/core/validators.js";

test("campagne valide", () => assert.equal(validateCampaign({title:"Campagne test",message:"Message",latitude:"12.3",longitude:"-1.5",radiusKm:"5"}).valid,true));
test("titre trop court rejeté", () => assert.equal(validateCampaign({title:"x",message:"ok"}).valid,false));
test("latitude hors plage rejetée", () => assert.equal(validateCampaign({title:"Test campagne",message:"ok",latitude:"91"}).valid,false));
test("nombre borné", () => assert.equal(safeNumber("12",{min:0,max:20}),12));
test("nombre non fini rejeté", () => assert.throws(() => safeNumber("NaN"),RangeError));

test("latitude sans longitude rejetée", () => {
  assert.equal(validateCampaign({title:"Campagne test",message:"ok",latitude:"12.3",longitude:""}).valid, false);
});
test("longitude sans latitude rejetée", () => {
  assert.equal(validateCampaign({title:"Campagne test",message:"ok",latitude:"",longitude:"-1.5"}).valid, false);
});
test("coordonnées toutes deux absentes acceptées", () => {
  assert.equal(validateCampaign({title:"Campagne test",message:"ok",latitude:"",longitude:""}).valid, true);
});
test("nombre vide rejeté au lieu de devenir zéro", () => {
  assert.throws(() => safeNumber(""), RangeError);
});
test("coordonnées aux limites acceptées", () => {
  assert.equal(validateCampaign({title:"Campagne test",message:"ok",latitude:"90",longitude:"180"}).valid, true);
});
