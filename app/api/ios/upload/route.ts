import { NextRequest, NextResponse } from "next/server";
import {
  verifyAppCheck,
  appCheckErrorResponse,
  resolveAccountCaller,
  resolveDeviceCaller,
  devicePlan,
  type DeviceCaller,
} from "@/lib/caller";
import { canDeviceGenerate } from "@/lib/devices";
import { canGenerate } from "@/lib/quota";
import { exchangeRefreshToken } from "@/lib/token-verify";

export const dynamic = "force-dynamic";

// File-upload proxy for the iOS app (large PDFs etc. destined for the
// Gemini File API). Raw body is streamed through with the caller's
// Content-Type; the API key stays server-side. Same auth as the generate
// proxy. NOTE: platform function payloads cap around 6MB — phone-sized
// documents are fine; anything larger should be split before upload.
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const UPLOAD_URL = "https://generativelanguage.googleapis.com/upload/v1beta/files";
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

export async function POST(request: NextRequest) {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: { code: 500, message: "Gemini key not configured" } }, { status: 500 });
  }

  // Account tokens win; signed-out devices fall through to the device path.
  try {
    await verifyAppCheck(request);
  } catch (error) {
    const response = appCheckErrorResponse(error);
    if (response) return response;
    throw error;
  }
  const caller = await resolveAccountCaller(request);
  let device: DeviceCaller | null = null;
  if (!caller) {
    device = await resolveDeviceCaller(request);
    if (!device) {
      return NextResponse.json({ error: { code: 401, message: "Not authenticated" } }, { status: 401 });
    }
  }

  const contentLengthHeader = Number(request.headers.get("content-length") || "0");
  if (contentLengthHeader > MAX_UPLOAD_BYTES) {
    return NextResponse.json({ error: { code: 413, message: "File exceeds 6MB limit" } }, { status: 413 });
  }

  // Read-only quota pre-flight: exhausted free/daily callers cannot upload to Gemini Files API.
  const token = caller
    ? (request.headers.get("authorization") || "").startsWith("Bearer ")
      ? (request.headers.get("authorization") || "").slice(7)
      : (await exchangeRefreshToken(request.headers.get("x-firebase-refresh") || "")) || ""
    : "";
  const allowed = device
    ? await canDeviceGenerate(device.deviceId, devicePlan(device.entitlement))
    : await canGenerate(token, caller!.uid);
  if (!allowed.ok) {
    return NextResponse.json({ error: { code: allowed.status, message: allowed.message } }, { status: allowed.status });
  }

  try {
    const body = await request.arrayBuffer();
    if (body.byteLength === 0) {
      return NextResponse.json({ error: { code: 400, message: "Empty file" } }, { status: 400 });
    }
    if (body.byteLength > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: { code: 413, message: "File exceeds 6MB limit" } }, { status: 413 });
    }

    const upstream = await fetch(`${UPLOAD_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: {
        "Content-Type": request.headers.get("content-type") || "application/octet-stream",
        "X-Goog-Upload-Protocol": request.headers.get("x-goog-upload-protocol") || "raw",
      },
      body: Buffer.from(body),
    });

    const text = await upstream.text();
    return new NextResponse(text, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("iOS upload proxy error:", error);
    return NextResponse.json({ error: { code: 500, message: "Proxy failure" } }, { status: 500 });
  }
}
