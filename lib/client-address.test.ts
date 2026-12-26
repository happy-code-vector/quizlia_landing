import { test } from "node:test";
import assert from "node:assert/strict";
import { addressBucket } from "./client-address";

test("IPv4 is its own bucket; IPv6 is its /64 part", () => {
  assert.equal(addressBucket("203.0.113.1"), "203.0.113.1");
  assert.equal(addressBucket("2001:db8::1"), addressBucket("2001:0DB8:0000:0000:ffff::2"));
  assert.notEqual(addressBucket("2001:db8::1"), addressBucket("2001:db8:0:1::1"));
  assert.equal(addressBucket("::ffff:203.0.113.1"), "203.0.113.1");
  assert.equal(addressBucket("::ffff:cb00:7101"), "203.0.113.1");
  assert.equal(addressBucket("fe80::1%en0"), "fe80:0:0:0::/64");
});

test("no address, or an unreadable one, goes to the shared bucket", () => {
  for (const value of [null, undefined, "", "not an address", "203.0.113.1, 10.0.0.1"]) {
    assert.equal(addressBucket(value), "shared");
  }
});
