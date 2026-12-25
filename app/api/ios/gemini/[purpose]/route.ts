import { NextRequest, NextResponse } from "next/server";
import { canGenerate, isPayingAccount, meterGeneration, meterChat, refundAccountGeneration, refundAccountChat, type PlanKind } from "@/lib/quota";
import { exchangeRefreshToken } from "@/lib/token-verify";
import {
  verifyAppCheck,
  appCheckErrorResponse,
  resolveAccountCaller,
  resolveDeviceCaller,
  devicePlan,
  type DeviceCaller,
} from "@/lib/caller";
import { canDeviceGenerate, meterDeviceGeneration, meterDeviceChat, refundDeviceGeneration, refundDeviceChat } from "@/lib/devices";
import { generateCore, streamStudyPack, bandForSource } from "@/lib/generate-core";
import { chatCore, tutorCore, CHILD_CHAT_SYSTEM_INSTRUCTION } from "@/lib/chat-core";
import { FREE_TEXT_FORMAT_CONTRACT, JSON_FORMAT_CONTRACT } from "@/lib/format-contract";
import { youtubeVideoId, getVideoDurationSeconds, getTranscript } from "@/lib/transcript";
import { extractYouTubeId } from "@/lib/url-dedupe";
import { linkFromContent, resolveLinkSource, PAGE_UNREADABLE_MESSAGE } from "@/lib/web-page";
import { sizeProblem, safeGenerationConfig, worstCaseMicroUsd, requestShape, TYPICAL_TRANSCRIPT_CHARS } from "@/lib/request-limits";
import { clientAddress } from "@/lib/client-address";
import { holdFreeSpend, spentMicroUsd, refusedUpstream, LOOKUP_MICRO_USD, type CeilingRefusal, type Hold } from "@/lib/free-ceiling";
import { getCachedStudyPack, getCachedStudyPackForLink, cacheFreshStudyPack, type FetchedSource } from "@/lib/pack-cache";
import { timingLog } from "@/lib/timing";
import { checkBudget, recordSpend, budgetKeyFor, resolveAccountBudget, estimateCents, RESERVE_OUTPUT_TOKENS, type BudgetPlan } from "@/lib/budget";
import { fileDataEstimateTokens } from "@/lib/file-estimate";
import { newUsageSink, sinkFromUsage, sinkMicroUsd, spendPerModel, recordCostAggregate, usageFromGeminiResponse } from "@/lib/cost-log";

export const dynamic = "force-dynamic";

// Proxy answers that the server wrote itself because Gemini sent no reply.
const noReply = new WeakSet<Response>();

// Gemini proxy for the iOS app. The API key stays server-side; the app
// authenticates with its Firebase identity (ID token, or a refresh token
// which is exchanged server-side) and quotas are enforced per account —
// or, signed out, as a device: X-Device-ID (+ App Check token, log-only
// until APP_CHECK_ENFORCE=1) with an inline StoreKit JWS receipt, quotas
// enforced per device (lib/caller, lib/devices):
//   /api/ios/gemini/generation — the notes pipeline: free = 1 lifetime,
//                              paid (subscription mirror) = 15/day
//   /api/ios/gemini/chat       — note chat + onboarding samples: 100/day
// The model is chosen here, so it can change without an app release.
// No service account for accounts: the caller is verified via Google's
// public certs (token-verify) and quotas are written under tamper-proof
// rules with the caller's own token (lib/quota); device meters are
// Admin-SDK writes (lib/devices).
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent";

// PRD item 3: a 60-minute video at default resolution is ~1.08M tokens;
// longer videos are rejected with a clear error instead of billed.
const MAX_VIDEO_SECONDS = 60 * 60;

async function checkQuota(
  purpose: string,
  token: string,
  uid: string
): Promise<{ error: Response | null; plan: PlanKind; charged: boolean }> {
  // Shared budget with the web app (lib/quota): same doc, same units,
  // same plan limits — one linked account, one budget. Chat/onboarding
  // uses a separate generous bucket so it never eats generations.
  const result = purpose === "generation"
    ? await meterGeneration(token, uid)
    : await meterChat(token, uid);

  if (result.ok) {
    return { error: null, plan: result.plan ?? "free", charged: result.charged === true };
  }
  return {
    error: NextResponse.json(
      { error: { code: result.status, message: result.message } },
      { status: result.status }
    ),
    plan: "free",
    charged: false,
  };
}

/** The reserve of one request against the daily total for free use. */
type Reserve = { hold: Hold | null; streaming: boolean };

export async function POST(request: NextRequest, context: { params: Promise<{ purpose: string }> }) {
  const reserve: Reserve = { hold: null, streaming: false };
  try {
    return await handle(request, context, reserve);
  } finally {
    // The stream settles its own reserve.
    if (!reserve.streaming) await reserve.hold?.settle();
  }
}

async function handle(
  request: NextRequest,
  context: { params: Promise<{ purpose: string }> },
  reserve: Reserve
): Promise<Response> {
  const requestStartedAt = Date.now();
  const { purpose } = await context.params;
  if (!["generation", "chat", "onboarding"].includes(purpose)) {
    return NextResponse.json({ error: { code: 404, message: "Unknown purpose" } }, { status: 404 });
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
  const accountToken = caller
    ? (request.headers.get("authorization") || "").startsWith("Bearer ")
      ? (request.headers.get("authorization") || "").slice(7)
      : (await exchangeRefreshToken(request.headers.get("x-firebase-refresh") || "")) || ""
    : "";

  // Parse and validate BEFORE any metering, for both caller paths: a
  // rejected request (malformed body, over-long video) burns no credit —
  // not the account budget, not the device's one lifetime free note.
  let body: any;
  try {
    body = await request.json();
  } catch (error) {
    console.error("iOS proxy error:", error);
    return NextResponse.json({ error: { code: 500, message: "Proxy failure" } }, { status: 500 });
  }

  // Size limits for every purpose and both shapes, before any count or paid call.
  const tooBig = sizeProblem(purpose, body);
  if (tooBig) {
    return NextResponse.json({ error: { code: 413, message: tooBig } }, { status: 413 });
  }

  // Callers without a paid budget share one daily total (lib/free-ceiling).
  const exempt = device ? Boolean(device.entitlement) : await isPayingAccount(accountToken, caller!.uid);
  const refusedByCeiling = (r: CeilingRefusal) =>
    NextResponse.json({ error: { code: r.code, message: r.message }, resetAt: r.resetAt }, { status: r.status });

  let preGenerationChecked = false;
  const ensurePreGenerationQuota = async (): Promise<Response | null> => {
    if (purpose !== "generation" || preGenerationChecked) return null;
    preGenerationChecked = true;
    const pre = device
      ? await canDeviceGenerate(device.deviceId, devicePlan(device.entitlement))
      : await canGenerate(accountToken, caller!.uid);
    if (pre.ok) return null;
    return NextResponse.json({ error: { code: pre.status, message: pre.message } }, { status: pre.status });
  };

  // Cost guard (PRD item 3): reject over-long videos with a clear error
  // instead of sending ~1M tokens upstream. Gate on pre-flight quota first
  // so exhausted callers cannot trigger paid Supadata metadata lookups.
  for (const part of (Array.isArray(body?.contents) ? body.contents : []).flatMap((c: any) =>
    Array.isArray(c?.parts) ? c.parts : []
  )) {
    const uri: string = part?.file_data?.file_uri || part?.fileData?.fileUri || "";
    if (typeof uri === "string" && /youtu\.be|youtube\.com/i.test(uri)) {
      const preErr = await ensurePreGenerationQuota();
      if (preErr) return preErr;
      const videoId = youtubeVideoId(uri);
      if (videoId) {
        // One reserve: the lookup and the model call that follows it.
        const reserved = await holdFreeSpend(
          exempt,
          LOOKUP_MICRO_USD + worstCaseMicroUsd(purpose, body, TYPICAL_TRANSCRIPT_CHARS),
          clientAddress(request.headers)
        );
        if (!reserved.ok) return refusedByCeiling(reserved);
        reserve.hold = reserved.hold;
        reserve.hold.lookup = LOOKUP_MICRO_USD;
        const duration = await getVideoDurationSeconds(videoId);
        if (duration !== null && duration > MAX_VIDEO_SECONDS) {
          return NextResponse.json(
            {
              error: {
                code: 422,
                message: `That video is ${Math.round(duration / 60)} minutes long — the limit is 60 minutes.`,
              },
            },
            { status: 422 }
          );
        }
      }
      break;
    }
  }

  // New unified shape: {type, content, mimeType} → generateCore()
  // Old shape: full Gemini body (has "contents" array) → forward as today
  // Generation-purpose ONLY: the chat/onboarding purposes meter in the
  // 100/day chat bucket — routing a study_pack through them would bypass
  // generation metering (final-review Important #1).
  const shape = requestShape(purpose, body);
  const isNewShape = shape === "generate";

  // A YouTube address sent through the web-link field takes the video path,
  // so it is built from the transcript like any other video.
  const plainLink =
    isNewShape && !body.fileData && body.mimeType !== "video/youtube" && typeof body.content === "string"
      ? linkFromContent(body.content)
      : null;
  if (plainLink && extractYouTubeId(plainLink)) {
    body.mimeType = "video/youtube";
    body.content = plainLink;
  }

  // Worst-case input estimate for the pre-call budget check (items 22-24):
  // content text, or the transcript once the pre-check below fetched it.
  // Inline files (photo/PDF) scale with size — the old flat 3,000 tokens
  // under-reserved chapter PDFs ~3.7x (lib/file-estimate.ts).
  let sourceEstTokens = Math.ceil((body.content?.length ?? 0) / 4)
    + (body.fileData ? fileDataEstimateTokens(body.fileData.length) : 0);
  let sourceEstVideoId: string | null = null;
  let fetchedPage: FetchedSource = null; // the web page the server read

  // Pre-metering YouTube validation: a caption-less or over-60-min
  // video must not burn a credit (same guard as /api/generate 65e568d).
  if (isNewShape && body.mimeType === "video/youtube" && body.content) {
    const preVideoId = youtubeVideoId(body.content);
    if (!preVideoId) {
      return NextResponse.json(
        { error: { code: 422, message: "Invalid YouTube link" } },
        { status: 422 }
      );
    }

    // Item 9: a cached pack serves FIRST — before the transcript fetch,
    // before any metering, no model call (item 34 Tier 4: cached packs are
    // free). A hit needs no transcript: the video had captions when the
    // pack was generated and cached.
    if (body.type === "study_pack") {
      const cached = await getCachedStudyPack(preVideoId);
      if (cached) {
        timingLog("generation", {
          source: "youtube",
          type: "study_pack",
          ok: 1,
          cache: 1,
          videoId: preVideoId,
          totalMs: Date.now() - requestStartedAt,
        });
        return NextResponse.json(cached);
      }
    }

    // Check pre-flight generation quota before spending Supadata/TranscriptAPI
    // credits on an uncached video.
    const preErr = await ensurePreGenerationQuota();
    if (preErr) return preErr;

    // New-shape cost guard is the transcript itself (generateCore caps its
    // length) — no duration lookup here. The old-shape loop above keeps its
    // duration check: those bodies can carry real video URIs.
    const reserved = await holdFreeSpend(
      exempt,
      LOOKUP_MICRO_USD + worstCaseMicroUsd(purpose, body, TYPICAL_TRANSCRIPT_CHARS),
      clientAddress(request.headers)
    );
    if (!reserved.ok) return refusedByCeiling(reserved);
    reserve.hold = reserved.hold;
    reserve.hold.lookup = LOOKUP_MICRO_USD;
    const preTranscript = await getTranscript(preVideoId);
    if (!preTranscript) {
      return NextResponse.json(
        {
          error: {
            code: 422,
            message: "This video has no captions we can read. Try another video or the sample.",
          },
        },
        { status: 422 }
      );
    }
    sourceEstTokens = Math.ceil(Math.min(preTranscript.text.length, 120000) / 4);
    sourceEstVideoId = preVideoId;
  }

  // URL pack cache (dedupe spec §3): iOS website links are text/plain
  // "Analyze the following link: <url>" — serve them from the cache like
  // video packs, before any metering (free hit). A YouTube link in that
  // shape maps onto the video keys via studyPackLinkKey.
  if (
    isNewShape &&
    body.type === "study_pack" &&
    body.mimeType !== "video/youtube" &&
    typeof body.content === "string"
  ) {
    const stripped = body.content.replace(/^Analyze the following link:\s*/i, "").trim();
    const cached = await getCachedStudyPackForLink(stripped);
    if (cached) {
      timingLog("generation", {
        source: "url",
        type: "study_pack",
        ok: 1,
        cache: 1,
        totalMs: Date.now() - requestStartedAt,
      });
      return NextResponse.json(cached);
    }
  }

  // A web link is read BEFORE metering (a page we cannot read must not use
  // up a generation), gated by read-only quota pre-flight so exhausted
  // callers do not trigger server-side web fetches.
  let generationContent = body.content;
  if (plainLink && body.mimeType !== "video/youtube") {
    const preErr = await ensurePreGenerationQuota();
    if (preErr) return preErr;
    const source = await resolveLinkSource(body.content);
    if (source.kind !== "page") {
      return NextResponse.json(
        { error: { code: 422, message: PAGE_UNREADABLE_MESSAGE } },
        { status: 422 }
      );
    }
    generationContent = source.content;
    fetchedPage = { url: source.url };
    sourceEstTokens = Math.ceil(source.content.length / 4);
  }

  // Reserve the worst case before the user's quota is counted or a model runs.
  // A video has its reserve already, from before the lookup.
  if (!reserve.hold) {
    const sourceChars = String(generationContent ?? "").length;
    const reserved = await holdFreeSpend(
      exempt,
      worstCaseMicroUsd(purpose, body, sourceChars),
      clientAddress(request.headers)
    );
    if (!reserved.ok) return refusedByCeiling(reserved);
    reserve.hold = reserved.hold;
  }
  const hold = reserve.hold;

  let refundMetered: (() => Promise<void>) | null = null;
  const serve = async (): Promise<Response> => {
  if (device) {
    const plan = devicePlan(device.entitlement);
    const meter = purpose === "generation"
      ? await meterDeviceGeneration(device.deviceId, plan)
      : await meterDeviceChat(device.deviceId, plan);
    if (!meter.ok) {
      return NextResponse.json(
        { error: { code: meter.status, message: meter.message } },
        { status: meter.status }
      );
    }
    // Errors are never metered (item 42): the meter above is the quota
    // gate, so any failure after this point gives the unit back — a failed
    // model call must not consume a device's free note or a lifetime chat
    // message. Never throws into the failing response it accompanies.
    refundMetered = async () => {
      try {
        if (purpose === "generation") await refundDeviceGeneration(device!.deviceId, plan);
        else await refundDeviceChat(device!.deviceId, plan);
      } catch (error) {
        console.error("device meter refund failed:", error);
      }
    };
  } else if (caller) {
    const quota = await checkQuota(purpose, accountToken, caller.uid);
    if (quota.error) return quota.error;
    if (quota.charged) {
      refundMetered = async () => {
        try {
          if (purpose === "generation") await refundAccountGeneration(caller.uid, quota.plan);
          else await refundAccountChat(caller.uid, quota.plan);
        } catch (error) {
          console.error("account meter refund failed:", error);
        }
      };
    }
  }

  // What the server read; only this can key a shared cache entry.
  const fetchedSource: FetchedSource = sourceEstVideoId ? { videoId: sourceEstVideoId } : fetchedPage;

  if (isNewShape) {
    // Margin floor (items 22-24): paid callers get the dollar budget —
    // worst-case estimate before the call, real usage after. The budget
    // key is the PURCHASE (originalTransactionId, item 28); account
    // spend without a mirrored purchase id is recorded uid-keyed for the
    // report but not enforced. Free callers are governed by the counters
    // above, not dollars.
    const budgetKey = device?.entitlement
      ? budgetKeyFor(device.entitlement)
      : caller
        ? "uid:" + caller.uid
        : null;
    const budgetPlan: BudgetPlan | null = device?.entitlement
      ? device.entitlement.productField === "weekly"
        ? "weekly"
        : device.entitlement.plan
      : null;

    if (purpose === "generation" && budgetPlan && device?.entitlement) {
      const est = estimateCents("gemini-3.1-flash-lite", sourceEstTokens, RESERVE_OUTPUT_TOKENS);
      const check = await checkBudget(budgetKey!, budgetPlan, est);
      if (!check.ok) {
        await refundMetered?.();
        return NextResponse.json(
          { error: { code: "budget_reached", message: check.message }, resetAt: check.resetAt },
          { status: 429 }
        );
      }
    }

  // Item 62: streamed study packs. The app opts in with stream:true; old
  // builds without it take the buffered path below. One request, one
  // meter entry (metered above); the combined pack is cached at the end
  // (item 9) even if the client drops mid-stream (item 66b).
  if (isNewShape && body.stream === true && body.type === "study_pack" && !body.fileData) {
    let streamSource: string;
    try {
      streamSource =
        body.mimeType === "video/youtube" && sourceEstVideoId
          ? await getTranscript(sourceEstVideoId).then((t) => t?.text.slice(0, 120000) ?? "")
          : String(generationContent ?? "");
    } catch (error) {
      // The transcript failed before the stream opened — nothing is
      // delivered, so the metered unit goes back (item 42).
      console.error("stream transcript error:", error);
      await refundMetered?.();
      return NextResponse.json(
        { error: { code: 500, message: "Could not read this video's captions" } },
        { status: 500 }
      );
    }
    const words = streamSource.split(/\s+/).filter(Boolean).length;
    const band =
      body.mimeType === "video/youtube"
        ? bandForSource(words, "youtube")
        : bandForSource(words, "text");
    const encoder = new TextEncoder();
    // Real usage of the 3 model calls, for the cost log (lib/cost-log). The
    // budget meter below still records its worst-case guess, unchanged.
    const costSink = newUsageSink();
    hold.spent = null;
    reserve.streaming = true;
    const generation = streamStudyPack(streamSource, band, costSink);
    return new NextResponse(
      new ReadableStream({
        async start(controller) {
          const startedAt = Date.now();
          // First byte immediately: Netlify's streaming gateway drops the
          // body if the first write waits for the model (~15s here). The
          // app ignores unknown part kinds.
          controller.enqueue(encoder.encode(JSON.stringify({ part: "start" }) + "\n"));
          try {
            const { parts, pack } = await generation;
            if (costSink.calls > 0) hold.spent = sinkMicroUsd(costSink);
            for (const p of parts) {
              controller.enqueue(encoder.encode(JSON.stringify(p) + "\n"));
            }
            if (pack.note) await cacheFreshStudyPack(body, fetchedSource, pack);
            // Streamed packs (3 model calls) record their REAL usage, measured
            // by the sink. The old code recorded a worst-case 65,536 output
            // tokens (10 cents) per pack; real packs cost ~0.3 cents, so that
            // guess alone used a whole Individual day and 14 packs a month.
            // If a pack somehow measured nothing, fall back to that guess so
            // spend is never under-recorded.
            if (budgetKey && budgetPlan) {
              const measured = spendPerModel(costSink);
              if (measured.length > 0) {
                for (const m of measured) {
                  await recordSpend(budgetKey, budgetPlan, m.model, m.inTokens, m.cachedTokens, m.outTokens);
                }
              } else {
                await recordSpend(budgetKey, budgetPlan, "gemini-3.1-flash-lite", sourceEstTokens, 0, 65536);
              }
            }
            await recordCostAggregate({
              tier: budgetKey ? "paid" : "free",
              kind: "generation",
              sink: costSink,
              ok: true,
              estimated: costSink.calls === 0,
            });
            timingLog("generation", {
              source: body.mimeType === "video/youtube" ? "youtube" : "text",
              type: "study_pack",
              ok: 1,
              stream: 1,
              modelCalls: costSink.calls,
              promptTokens: costSink.inTokens,
              outputTokens: costSink.outTokens,
              thoughtTokens: costSink.thoughtTokens,
              costMicroUsd: sinkMicroUsd(costSink),
              ...(sourceEstVideoId ? { videoId: sourceEstVideoId } : {}),
              totalMs: Date.now() - startedAt,
              parts: parts.length,
            });
          } catch (err) {
            console.error("stream pack error:", err);
            // The calls run one after another, so the sink holds all billed ones.
            if (refusedUpstream(err)) hold.spent = sinkMicroUsd(costSink);
            if (costSink.calls > 0) {
              await recordCostAggregate({
                tier: budgetKey ? "paid" : "free",
                kind: "generation",
                sink: costSink,
                ok: false,
                estimated: false,
              });
            }
            await refundMetered?.();
            try {
              controller.enqueue(encoder.encode(JSON.stringify({ part: "error", message: "Generation failed" }) + "\n"));
            } catch {}
          } finally {
            await hold.settle();
            controller.close();
          }
        },
      }),
      { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } }
    );
  }


    hold.spent = null;
    const result = await generateCore({
      type: body.type,
      content: generationContent,
      mimeType: body.mimeType,
      fileData: body.fileData,
    });
    hold.spent = spentMicroUsd(result);
    if (!result.ok) {
      await refundMetered?.();
      return NextResponse.json(
        { error: { code: result.status, message: result.message } },
        { status: result.status }
      );
    }
    // Item 22: record real spend for the report; enforcement stays
    // purchase-keyed. Cache hits never reach here (free, item 34 T4).
    if (budgetKey && result.usage) {
      const recordPlan: BudgetPlan = budgetPlan ?? "individual"; // report-only keys use a permissive plan
      await recordSpend(
        budgetKey,
        recordPlan,
        "gemini-3.1-flash-lite",
        result.usage.inTokens,
        result.usage.cachedTokens,
        result.usage.outTokens
      );
    }
    await recordCostAggregate({
      tier: budgetKey ? "paid" : "free",
      kind: "generation",
      sink: sinkFromUsage("gemini-3.1-flash-lite", result.usage),
      ok: true,
      estimated: !result.usage,
    });
    // Item 9 + dedupe spec §3: cache fresh study packs (validated shape
    // only) for the next caller of the same link. Never throws.
    if (result.data?.note) await cacheFreshStudyPack(body, fetchedSource, result.data);
    return NextResponse.json(result.data);
  }

  // Tutor chat (item 6): {question, source_text, history?, profile_type?,
  // note_id?} → tutorCore. Metered above in the shared chat bucket (free:
  // 10 lifetime per device, paid 100/day). The app flips
  // ChatThread.serverTutorContract when this is live.
  if (shape === "tutor") {
    // Item 25: daily pacing pauses chat; item 27: soft step-down trims the
    // source to ~5K tokens past 75% of the period budget.
    const budget = device?.entitlement
      ? { key: budgetKeyFor(device.entitlement), plan: (device.entitlement.productField === "weekly" ? "weekly" : device.entitlement.plan) as BudgetPlan }
      : caller
        ? await resolveAccountBudget(caller.uid)
        : null;
    let source = String(body.source_text);
    if (budget?.plan) {
      const check = await checkBudget(budget.key, budget.plan, estimateCents("gemini-3.1-flash-lite", Math.ceil(source.length / 4), 500));
      if (!check.ok) {
        await refundMetered?.();
        return NextResponse.json(
          { error: { code: check.kind === "daily" ? "budget_reached" : "budget_reached", message: check.message }, resetAt: check.resetAt },
          { status: 429 }
        );
      }
      if (check.softStepDown) source = source.slice(0, 20000);
    }
    hold.spent = null;
    const result = await tutorCore({
      question: String(body.question),
      source_text: source,
      source_kind: typeof body.source_kind === "string" ? body.source_kind : undefined,
      history: Array.isArray(body.history) ? body.history : undefined,
      profile_type: body.profile_type === "child" || body.isChild === true ? "child" : "adult",
      note_id: typeof body.note_id === "string" ? body.note_id : undefined,
    });
    hold.spent = spentMicroUsd(result);
    if (!result.ok) {
      await refundMetered?.();
      return NextResponse.json(
        { error: { code: result.status, message: result.message } },
        { status: result.status }
      );
    }
    if (budget && result.usage) {
      await recordSpend(budget.key, budget.plan ?? "individual", "gemini-3.1-flash-lite", result.usage.inTokens, result.usage.cachedTokens, result.usage.outTokens);
    }
    await recordCostAggregate({
      tier: budget ? "paid" : "free",
      kind: "chat",
      sink: sinkFromUsage("gemini-3.1-flash-lite", result.usage),
      ok: true,
      estimated: !result.usage,
    });
    return NextResponse.json({ success: true, answer: result.answer });
  }

  // Chat with new shape: {question, context} → chatCore()
  if (shape === "chat") {
    const budget = device?.entitlement
      ? { key: budgetKeyFor(device.entitlement), plan: (device.entitlement.productField === "weekly" ? "weekly" : device.entitlement.plan) as BudgetPlan }
      : caller
        ? await resolveAccountBudget(caller.uid)
        : null;
    if (budget?.plan) {
      const check = await checkBudget(budget.key, budget.plan, estimateCents("gemini-3.1-flash-lite", Math.ceil(String(body.context).length / 4), 2048));
      if (!check.ok) {
        await refundMetered?.();
        return NextResponse.json(
          { error: { code: "budget_reached", message: check.message }, resetAt: check.resetAt },
          { status: 429 }
        );
      }
    }
    const profile = body.profile_type === "child" || body.isChild === true ? "child" : "adult";
    hold.spent = null;
    const result = await chatCore(body.question, body.context, profile);
    hold.spent = spentMicroUsd(result);
    if (!result.ok) {
      await refundMetered?.();
      return NextResponse.json(
        { error: { code: result.status, message: result.message } },
        { status: result.status }
      );
    }
    if (budget && result.usage) {
      await recordSpend(budget.key, budget.plan ?? "individual", "gemini-3.1-flash-lite", result.usage.inTokens, result.usage.cachedTokens, result.usage.outTokens);
    }
    await recordCostAggregate({
      tier: budget ? "paid" : "free",
      kind: "chat",
      sink: sinkFromUsage("gemini-3.1-flash-lite", result.usage),
      ok: true,
      estimated: !result.usage,
    });
    return NextResponse.json({ success: true, answer: result.answer });
  }

  // Legacy proxy path (old body shape): a non-2xx upstream means the
  // caller got nothing — refund the metered device unit (item 42).
  hold.spent = null;
  const proxied = await proxyToGemini(purpose, body);
  // Google does not bill an HTTP error reply. With no reply at all the cost
  // is unknown, so the reserve stays.
  if (proxied.status >= 400 && !noReply.has(proxied)) hold.spent = 0;
  if (proxied.status >= 400) await refundMetered?.();
  // The shipped app's chat (serverTutorContract is off) and any old-shape
  // generation land here. Measured from Gemini's own usage block. Two
  // records, same as the tutor and generation branches: the cost log, and
  // the budget meter for paid callers so this spend counts toward the
  // monthly cap. This only RECORDS spend; it adds no new block, so no paying
  // user is refused on this path. Never throws.
  try {
    const raw = await proxied.clone().text();
    const usage = proxied.status < 400 ? usageFromGeminiResponse(JSON.parse(raw)) : undefined;
    if (usage) hold.spent = sinkMicroUsd(sinkFromUsage("gemini-3.1-flash-lite", usage));
    if (usage) {
      const budget = device?.entitlement
        ? { key: budgetKeyFor(device.entitlement), plan: (device.entitlement.productField === "weekly" ? "weekly" : device.entitlement.plan) as BudgetPlan }
        : caller
          ? await resolveAccountBudget(caller.uid)
          : null;
      if (budget) {
        await recordSpend(budget.key, budget.plan ?? "individual", "gemini-3.1-flash-lite", usage.inTokens, usage.cachedTokens, usage.outTokens);
      }
    }
    if (proxied.status < 400) {
      await recordCostAggregate({
        tier: device?.entitlement || caller ? "paid" : "free",
        kind: purpose === "chat" ? "chat" : "generation",
        sink: sinkFromUsage("gemini-3.1-flash-lite", usage),
        ok: true,
        estimated: !usage,
      });
    }
  } catch (err) {
    console.warn("[cost-log] legacy proxy record failed:", err);
  }
  return proxied;
  };

  try {
    return await serve();
  } catch (error) {
    // A model call that throws (timeout, lost connection) gives nothing, so
    // the unit goes back. The reserve stays: the cost is unknown.
    console.error("iOS proxy error:", error);
    // Read through a cast: TypeScript does not see the write inside serve().
    await (refundMetered as (() => Promise<void>) | null)?.();
    return NextResponse.json({ error: { code: 500, message: "Proxy failure" } }, { status: 500 });
  }
}

// Everything after validation and quota pass: append the format contract
// to the already-parsed body and stream it to Gemini with the server-side
// key. Shared by account and device callers.
async function proxyToGemini(purpose: string, body: any): Promise<Response> {
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: { code: 500, message: "Gemini key not configured" } }, { status: 500 });
  }

  try {
    // Append the format contract as the LAST text part so it takes
    // precedence over prompt text older app versions still send.
    const contract = purpose === "chat" ? FREE_TEXT_FORMAT_CONTRACT : JSON_FORMAT_CONTRACT;
    const contents = Array.isArray(body.contents) ? [...body.contents] : [];
    if (contents[0] && Array.isArray(contents[0].parts)) {
      contents[0] = { ...contents[0], parts: [...contents[0].parts, { text: contract }] };
    } else {
      console.warn("iOS proxy: no parts array to append the format contract to");
    }

    // Forward only what the Gemini REST API accepts; the model is fixed
    // server-side so it can change without an app release.
    // Video requests (any part with a YouTube file URI) get low-res media
    // and a minimal thinking budget server-side (PRD item 2) — overriding
    // whatever the app version sent.
    const isVideoRequest = contents.some(
      (c: any) =>
        Array.isArray(c?.parts) &&
        c.parts.some((p: any) => {
          const uri = p?.file_data?.file_uri || p?.fileData?.fileUri || "";
          return typeof uri === "string" && /youtu\.be|youtube\.com/i.test(uri);
        })
    );

    const isChildChat =
      purpose === "chat" && (body.profile_type === "child" || body.isChild === true);

    // Only known settings, one candidate, capped output (lib/request-limits).
    const safeConfig = safeGenerationConfig(purpose, body.generationConfig);
    const generationConfig = isVideoRequest
      ? {
          ...safeConfig,
          mediaResolution: "MEDIA_RESOLUTION_LOW",
          thinkingConfig: { thinkingBudget: 0 },
        }
      : safeConfig;

    const upstream = await fetch(`${GEMINI_URL}?key=${GEMINI_API_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...(isChildChat
          ? { systemInstruction: { parts: [{ text: CHILD_CHAT_SYSTEM_INSTRUCTION }] } }
          : {}),
        contents,
        generationConfig,
      }),
    });

    const text = await upstream.text();
    if (!upstream.ok) {
      console.error("iOS proxy upstream error:", upstream.status, text);
    }
    return new NextResponse(text, {
      status: upstream.status,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("iOS proxy error:", error);
    const failed = NextResponse.json({ error: { code: 500, message: "Proxy failure" } }, { status: 500 });
    noReply.add(failed);
    return failed;
  }
}
