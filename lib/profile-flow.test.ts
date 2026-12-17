import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  ensureCurrentProfile,
  GUEST_DEFAULT_NAME,
  isEmptyGuestProfile,
  readCurrentProfile,
  readProfiles,
  updateProfile,
} from "./profileStore";

function installMemoryStorage(): void {
  const store = new Map<string, string>();
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

describe("instant workspace profile provisioning", () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it("ensureCurrentProfile creates a guest default profile once and reuses it", () => {
    const first = ensureCurrentProfile();
    assert.equal(first.name, GUEST_DEFAULT_NAME);
    assert.equal(first.type, "student");
    assert.equal(first.isGuestDefault, true);
    assert.equal(readProfiles().length, 1);
    assert.equal(readCurrentProfile()?.id, first.id);

    const second = ensureCurrentProfile();
    assert.equal(second.id, first.id);
    assert.equal(readProfiles().length, 1);
  });

  it("ensureCurrentProfile creates a named non-guest profile when preferredName is supplied", () => {
    const profile = ensureCurrentProfile("Maya");
    assert.equal(profile.name, "Maya");
    assert.equal(profile.isGuestDefault, undefined);
    assert.equal(isEmptyGuestProfile(profile), false);
  });

  it("isEmptyGuestProfile reflects stored study content and renaming promotes the profile", async () => {
    const guest = ensureCurrentProfile();
    assert.equal(isEmptyGuestProfile(guest), true);

    localStorage.setItem(`content_${guest.id}`, JSON.stringify([{ id: 1, title: "Photosynthesis" }]));
    assert.equal(isEmptyGuestProfile(guest), false);

    await updateProfile({ ...guest, name: "Leo" });
    const updated = readCurrentProfile()!;
    assert.equal(updated.name, "Leo");
    assert.equal(updated.isGuestDefault, undefined);
    assert.equal(isEmptyGuestProfile(updated), false);
  });
});
