import test from "node:test";
import assert from "node:assert/strict";
import { validateCampaign, safeNumber } from "../src/core/validators.js";

test("campagne valide", () => assert.equal(validateCampaign({title:"Campagne test",message:"Message",latitude:"12.3",longitude:"-1.5",radiusKm:"5"}).valid,true));
test("titre trop court rejeté", () => assert.equal(validateCampaign({title:"x",message:"ok"}).valid,false));
test("latitude hors plage rejetée", () => assert.equal(validateCampaign({title:"Test campagne",message:"ok",latitude:"91"}).valid,false));
test("nombre borné", () => assert.equal(safeNumber("12",{min:0,max:20}),12));
test("nombre non fini rejeté", () => assert.throws(() => safeNumber("NaN"),RangeError));
