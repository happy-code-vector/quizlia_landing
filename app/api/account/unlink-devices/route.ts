import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/admin-firestore";
import { verifyIdToken } from "@/lib/token-verify";
import { deleteVideoAnswersOf } from "@/lib/video-answers";

export const dynamic = "force-dynamic";

// Account deletion, server side. devices/{deviceId}.linkedUid ties a device's random
// ID to the account that signed in on it (set by /api/ios/entitlements). Clients
// cannot write devices/ (firestore.rules), so iOS and the web call this route with
// the account's ID token just before deleting the Firebase user. It removes the link
// from every device the account was linked to. The device documents stay: they hold
// no name, email or content, only plan-limit counters keyed by the device.
// It also removes the account's saved video notes (lib/video-answers), which
// only the server can reach.
// Privacy policy, section 5 (retention): /privacy.
export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    return NextResponse.json({ error: "Sign in required", code: "auth_required" }, { status: 401 });
  }
  const caller = await verifyIdToken(authHeader.slice(7));
  if (!caller) {
    return NextResponse.json({ error: "Sign in required", code: "auth_required" }, { status: 401 });
  }

  // Best effort, and they expire after a day in any case.
  try {
    await deleteVideoAnswersOf(caller.uid);
  } catch (error) {
    console.error("video answer delete failed:", error);
  }

  try {
    const db = await getAdminDb();
    const { FieldValue } = await import("firebase-admin/firestore");
    const linked = await db.collection("devices").where("linkedUid", "==", caller.uid).get();
    let unlinked = 0;
    for (let i = 0; i < linked.docs.length; i += 450) {
      const batch = db.batch();
      for (const d of linked.docs.slice(i, i + 450)) {
        batch.update(d.ref, { linkedUid: FieldValue.delete(), updatedAt: new Date().toISOString() });
        unlinked++;
      }
      await batch.commit();
    }
    return NextResponse.json({ success: true, unlinked });
  } catch (error) {
    console.error("unlink-devices failed:", error);
    return NextResponse.json({ error: "Could not unlink devices" }, { status: 500 });
  }
}
