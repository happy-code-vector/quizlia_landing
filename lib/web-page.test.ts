import { test } from "node:test";
import assert from "node:assert/strict";
import { htmlToText, isAllowedUrl, isBlockedAddress, linkFromContent, readWebPage } from "./web-page";

test("linkFromContent accepts both link shapes and nothing else", () => {
  assert.equal(linkFromContent("Analyze the following link: https://a.com/x"), "https://a.com/x");
  assert.equal(linkFromContent("  https://a.com/x  "), "https://a.com/x");
  assert.equal(linkFromContent("Read https://a.com/x before class"), null);
  assert.equal(linkFromContent("Photosynthesis is how plants eat."), null);
});

test("private and local addresses are blocked", () => {
  for (const a of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "0.0.0.0", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:169.254.169.254"]) {
    assert.equal(isBlockedAddress(a), true, a);
  }
  for (const a of ["8.8.8.8", "93.184.216.34", "2606:4700:4700::1111"]) {
    assert.equal(isBlockedAddress(a), false, a);
  }
});

test("isAllowedUrl refuses other schemes, ports, logins and local hosts", () => {
  for (const u of ["file:///etc/passwd", "ftp://a.com", "http://localhost/", "http://127.0.0.1/", "http://2130706433/", "http://[::1]/", "https://a.com:8080/", "https://user:pw@a.com/", "http://box.internal/"]) {
    assert.equal(isAllowedUrl(new URL(u)), false, u);
  }
  assert.equal(isAllowedUrl(new URL("https://en.wikipedia.org/wiki/Cell")), true);
});

test("readWebPage returns null for a blocked link without connecting", async () => {
  assert.equal(await readWebPage("http://169.254.169.254/latest/meta-data/"), null);
  assert.equal(await readWebPage("not a url"), null);
});

test("htmlToText keeps the article and drops scripts and menus", () => {
  const words = "The mitochondria makes energy for the cell. ".repeat(8);
  const text = htmlToText(
    `<html><head><title>Cells &amp; energy</title></head><body><nav>Home Pricing</nav>
     <script>var secret = 1;</script><article><h1>Cells</h1><p>${words}</p></article>
     <footer>Copyright</footer></body></html>`
  );
  assert.match(text, /^Cells & energy\n/);
  assert.match(text, /mitochondria makes energy/);
  assert.doesNotMatch(text, /Pricing|secret|Copyright/);
});
