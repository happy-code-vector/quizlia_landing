// The caller's address, as a bucket name for the free daily total. Only the
// header that Netlify sets is read; x-forwarded-for is under the caller's
// control. No header (a local run) or an unreadable value: one shared bucket.
// The result is never stored or logged; lib/free-ceiling keeps an HMAC of it.
import { isIPv4, isIPv6 } from "node:net";

const SHARED = "shared";

/** IPv4: the address. IPv6: its /64 part, because one user holds a whole /64. */
export function addressBucket(address: string | null | undefined): string {
  const value = (address ?? "").trim().split("%")[0].toLowerCase();
  if (isIPv4(value)) return value;
  if (!isIPv6(value)) return SHARED;
  // A dotted tail ("::ffff:192.0.2.1") is two groups.
  const hex = value.replace(/(\d+)\.(\d+)\.(\d+)\.(\d+)$/, (_, a, b, c, d) =>
    `${((+a << 8) | +b).toString(16)}:${((+c << 8) | +d).toString(16)}`);
  const [head, tail] = hex.split("::").map((part) => (part ? part.split(":") : []));
  const groups = (tail ? [...head, ...Array(8 - head.length - tail.length).fill("0"), ...tail] : head)
    .map((g) => parseInt(g, 16));
  // IPv4 written as IPv6 (::ffff:a.b.c.d).
  if (groups.slice(0, 5).every((g) => g === 0) && groups[5] === 0xffff) {
    return [groups[6] >> 8, groups[6] & 255, groups[7] >> 8, groups[7] & 255].join(".");
  }
  return `${groups.slice(0, 4).map((g) => g.toString(16)).join(":")}::/64`;
}

export const clientAddress = (headers: { get(name: string): string | null }) =>
  addressBucket(headers.get("x-nf-client-connection-ip"));
