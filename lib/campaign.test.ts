import test from "node:test"
import assert from "node:assert/strict"
import { cleanVideoCode, videoCampaign, studyCampaign } from "./campaign"

test("video campaign code is v-<alias>-<surface>", () => {
  assert.equal(videoCampaign("ww1", "s"), "v-ww1-s")
  assert.equal(videoCampaign("ww1", "r"), "v-ww1-r")
})

test("video code is cleaned and short", () => {
  assert.equal(cleanVideoCode("WW1"), "ww1")
  assert.equal(cleanVideoCode("a b/../c"), "abc")
  assert.equal(cleanVideoCode(""), null)
  assert.equal(cleanVideoCode(null), null)
  assert.ok(videoCampaign(cleanVideoCode("x".repeat(40))!, "q").length <= 30)
})

test("page campaign code is unchanged", () => {
  assert.equal(studyCampaign("comma-splice", "m"), "m-comma-splice")
})
