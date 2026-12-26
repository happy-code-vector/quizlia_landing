import { NextRequest, NextResponse } from "next/server";
import { canGenerate, isPayingAccount, meterGeneration, refundAccountGeneration, type PlanKind } from "@/lib/quota";
import { resolveCaller } from "@/lib/token-verify";
import { generateCore } from "@/lib/generate-core";
import { youtubeVideoId, getTranscript } from "@/lib/transcript";
import { getCachedStudyPack, getCachedStudyPackForLink, cacheFreshStudyPack, type FetchedSource } from "@/lib/pack-cache";
import { timingLog } from "@/lib/timing";
import { clientAddress } from "@/lib/client-address";
import { holdFreeSpend, spentMicroUsd, LOOKUP_MICRO_USD, type CeilingRefusal, type Hold } from "@/lib/free-ceiling";
import { textFileProblem, freeGenerationMicroUsd, TYPICAL_TRANSCRIPT_CHARS } from "@/lib/request-limits";
import { extractYouTubeId } from "@/lib/url-dedupe";
import { linkFromContent, resolveLinkSource, PAGE_UNREADABLE_MESSAGE } from "@/lib/web-page";
import { checkBudget, recordSpend, resolveAccountBudget, estimateCents, RESERVE_OUTPUT_TOKENS } from "@/lib/budget";

export const dynamic = 'force-dynamic';

const MAX_CONTENT_CHARS = 250_000;
const MAX_FILE_BASE64_CHARS = 8_500_000;

// generateCore reports failures as a generic {status, message}; the web UI
// keys off route-level error codes. Map the YouTube 422s back to the codes
// this route has always returned (and that /api/ios/study-from-video uses).
// Coupled to the message strings in lib/generate-core.ts.
function youtubeErrorCode(message: string): string {
  if (message.includes("no captions")) return "no_captions";
  return "bad_link";
}

// Server-side quota enforcement — shared with the iOS proxy (lib/quota):
// one linked account = one budget everywhere. No service account: the
// caller's token is verified against Google's public certs (token-verify)
// and the counter is written under tamper-proof rules with that same token.
async function checkQuota(
  token: string,
  uid: string,
  setId?: string
): Promise<{ error: Response | null; plan: PlanKind; charged: boolean }> {
  try {
    const result = await meterGeneration(token, uid, setId);
    if (result.ok) {
      return { error: null, plan: result.plan ?? "free", charged: result.charged === true };
    }

    return {
      error: NextResponse.json(
        { error: result.message, upgrade: true },
        { status: result.status }
      ),
      plan: "free",
      charged: false,
    };
  } catch (error) {
    console.error("Quota check failed:", error);
    return {
      error: NextResponse.json({ error: "Could not verify generation quota" }, { status: 500 }),
      plan: "free",
      charged: false,
    };
  }
}

export async function POST(request: NextRequest) {
  const requestStartedAt = Date.now();
  let hold: Hold | null = null; // reserve against the daily total for free use
  let refund: (() => Promise<void>) | null = null; // set once a unit is charged
  try {
    // Authenticate upfront so unauthenticated callers cannot trigger cache lookups,
    // paid Supadata/TranscriptAPI calls, web fetches, or model calls.
    const authHeader = request.headers.get("authorization") || "";
    const caller = await resolveCaller(authHeader, null);
    if (!caller) {
      return NextResponse.json({ error: "Sign in to generate content" }, { status: 401 });
    }
    const token = authHeader.slice(7);

    const body = await request.json();
    const { type, content, fileData, setId } = body;
    // A list or an object would pass the length checks below.
    if ([type, content, fileData, body.mimeType].some((v) => v != null && typeof v !== "string")) {
      return NextResponse.json({ error: "Content is not readable" }, { status: 400 });
    }
    if (typeof content === "string" && content.length > MAX_CONTENT_CHARS) {
      return NextResponse.json({ error: "Content is too long to process" }, { status: 413 });
    }
    if (typeof fileData === "string" && fileData.length > MAX_FILE_BASE64_CHARS) {
      return NextResponse.json({ error: "File is too large to process" }, { status: 413 });
    }
    if (textFileProblem(body.mimeType, fileData)) {
      return NextResponse.json({ error: "Content is too long to process" }, { status: 413 });
    }

    const exempt = await isPayingAccount(token, caller.uid);
    const refusedByCeiling = (r: CeilingRefusal) =>
      NextResponse.json(
        { success: false, error: r.code, message: r.message, resetAt: r.resetAt },
        { status: r.status }
      );

    let preQuotaChecked = false;
    const ensurePreQuota = async (): Promise<Response | null> => {
      if (preQuotaChecked) return null;
      try {
        const pre = await canGenerate(token, caller.uid, setId);
        preQuotaChecked = true;
        if (pre.ok) return null;
        return NextResponse.json({ error: pre.message, upgrade: true }, { status: pre.status });
      } catch (error) {
        console.error("Quota pre-check failed:", error);
        return NextResponse.json({ error: "Could not verify generation quota" }, { status: 500 });
      }
    };
    // A YouTube address sent through the web-link field takes the video
    // path, so it is built from the transcript like any other video.
    const plainLink =
      !fileData && body.mimeType !== "video/youtube" && typeof content === "string"
        ? linkFromContent(content)
        : null;
    const mimeType: string | undefined =
      plainLink && extractYouTubeId(plainLink) ? "video/youtube" : body.mimeType;

    // Cost guard (PRD item 3): reject videos over 60 minutes BEFORE
    // metering — a rejected video must not consume a generation credit.
    // The web client prefixes YouTube links with "Analyze the following
    // link: "; generateCore expects a clean URL, so the prefix is
    // stripped here and the stripped URL is what gets passed below.
    const youtubeUrl =
      mimeType === "video/youtube" && content
        ? content.replace("Analyze the following link: ", "").trim()
        : null;

    let fetched: FetchedSource = null; // what the server read; keys the cache
    if (youtubeUrl) {
      const videoId = youtubeVideoId(youtubeUrl);
      if (videoId) {
        // Item 9: cached packs serve FIRST — before the transcript fetch,
        // before quota, no model call (item 34 Tier 4: cached packs are
        // free). Same shape the study_pack branch below returns.
        if (type === "study_pack") {
          const cached = await getCachedStudyPack(videoId);
          if (cached) {
            timingLog("generation", {
              source: "youtube",
              type: "study_pack",
              ok: 1,
              cache: 1,
              videoId,
              totalMs: Date.now() - requestStartedAt,
            });
            return NextResponse.json({
              success: true,
              data: { note: cached.note, flashcards: cached.flashcards ?? [], quizzes: cached.quizzes ?? [] },
            });
          }
        }
        // Pre-metering rule: do not spend paid transcript credits when quota
        // is already exhausted, and a caption-less video must not burn a credit.
        const preErr = await ensurePreQuota();
        if (preErr) return preErr;
        // One reserve: the lookup and the model call that follows it.
        const reserved = await holdFreeSpend(
          exempt,
          LOOKUP_MICRO_USD + freeGenerationMicroUsd(TYPICAL_TRANSCRIPT_CHARS, mimeType, fileData),
          clientAddress(request.headers)
        );
        if (!reserved.ok) return refusedByCeiling(reserved);
        hold = reserved.hold;
        hold.lookup = LOOKUP_MICRO_USD;
        const preTranscript = await getTranscript(videoId);
        if (!preTranscript) {
          return NextResponse.json(
            { success: false, error: "no_captions", message: "This video has no captions we can read. Try another video or the sample." },
            { status: 422 }
          );
        }
        fetched = { videoId };
      }
    }

    // URL pack cache (dedupe spec §3): same precedence as the video cache
    // above — a hit is free (no quota, no budget, no model call). Covers
    // the web app's "url" tab (content arrives as "Analyze the following
    // link: <url>", no mimeType); a YouTube link pasted there maps onto the
    // video keys via studyPackLinkKey.
    if (type === "study_pack" && !youtubeUrl && typeof content === "string") {
      const stripped = content.replace(/^Analyze the following link:\s*/i, "").trim();
      const cached = await getCachedStudyPackForLink(stripped);
      if (cached) {
        timingLog("generation", {
          source: "url",
          type: "study_pack",
          ok: 1,
          cache: 1,
          totalMs: Date.now() - requestStartedAt,
        });
        return NextResponse.json({
          success: true,
          data: { note: cached.note, flashcards: cached.flashcards ?? [], quizzes: cached.quizzes ?? [] },
        });
      }
    }

    // A web link is read BEFORE the quota gate: a page we cannot read must
    // not use up a generation.
    let pageContent: string | null = null;
    if (plainLink && !youtubeUrl) {
      const preErr = await ensurePreQuota();
      if (preErr) return preErr;
      const source = await resolveLinkSource(content);
      if (source.kind !== "page") {
        return NextResponse.json(
          { success: false, error: "page_unreadable", message: PAGE_UNREADABLE_MESSAGE },
          { status: 422 }
        );
      }
      pageContent = source.content;
      fetched = { url: source.url };
    }

    // Reserve the worst case before the quota is counted or the model runs. A
    // video has its reserve already, from before the lookup.
    if (!hold) {
      const reserved = await holdFreeSpend(
        exempt,
        freeGenerationMicroUsd((pageContent ?? content ?? "").length, mimeType, fileData),
        clientAddress(request.headers)
      );
      if (!reserved.ok) return refusedByCeiling(reserved);
      hold = reserved.hold;
    }

    // Server-side quota gate. The web sends one study_pack request per
    // generation.
    const quota = await checkQuota(token, caller.uid, setId);
    if (quota.error) return quota.error;
    const refundIfCharged = async () => {
      if (quota.charged) await refundAccountGeneration(caller.uid, quota.plan);
    };
    refund = refundIfCharged;

    // Margin floor (items 22-24), account path: enforce only when the
    // subscription mirror carries a purchase id (item 28); always record.
    const budget = await resolveAccountBudget(caller.uid);
    if (budget.plan) {
      const estInput = Math.ceil(((pageContent ?? content)?.length ?? 0) / 4) + (fileData ? 3000 : 0);
      const est = estimateCents("gemini-3.1-flash-lite", estInput, RESERVE_OUTPUT_TOKENS);
      const check = await checkBudget(budget.key, budget.plan, est);
      if (!check.ok) {
        await refundIfCharged();
        return NextResponse.json(
          { success: false, error: "budget_reached", message: check.message, resetAt: check.resetAt },
          { status: 429 }
        );
      }
    }

    if (!type || !content) {
      await refundIfCharged();
      return NextResponse.json(
        { error: "Missing type or content" },
        { status: 400 }
      );
    }

    // Shared generation core (lib/generate-core.ts): prompt selection,
    // Supadata transcript extraction for YouTube, the Gemini call, and
    // response cleaning all live there. The Gemini-key and invalid-type
    // checks moved into it as well.
    hold.spent = null;
    const result = await generateCore({
      type,
      content: youtubeUrl ?? pageContent ?? content,
      mimeType,
      fileData,
    });

    hold.spent = spentMicroUsd(result);

    if (result.ok && result.usage) {
      // Item 22: record real spend — purchase-keyed when known, uid-keyed
      // report-only otherwise. Cache hits returned before metering.
      await recordSpend(
        budget.key,
        budget.plan ?? "individual",
        "gemini-3.1-flash-lite",
        result.usage.inTokens,
        result.usage.cachedTokens,
        result.usage.outTokens
      );
    }
    if (!result.ok) {
      await refundIfCharged();
      // YouTube failures map back to this route's error codes
      // (video_too_long / no_captions / bad_link); everything else keeps
      // the message-as-error shape this route has always used.
      if (mimeType === "video/youtube" && result.status === 422) {
        return NextResponse.json(
          {
            success: false,
            error: youtubeErrorCode(result.message),
            message: result.message,
          },
          { status: 422 }
        );
      }

      return NextResponse.json(
        { error: result.message },
        { status: result.status }
      );
    }

    const parsed = result.data;

    // Check if AI returned an error response
    if (parsed.error) {
      await refundIfCharged();
      const errorMessage = parsed.message || "Unable to generate content from the provided source";
      console.error("AI returned error:", parsed);
      return NextResponse.json(
        {
          success: false,
          error: parsed.error,
          message: errorMessage
        },
        { status: 400 }
      );
    }

    // Validate that we have actual content based on type
    if (type === "note" && (!parsed.title || !parsed.key_findings || !parsed.quick_summary)) {
      await refundIfCharged();
      console.error("Invalid note structure:", parsed);
      return NextResponse.json(
        {
          success: false,
          error: "invalid_response",
          message: "AI did not return valid note content"
        },
        { status: 500 }
      );
    }

    if (type === "flashcard" && (!parsed.flashcards || !Array.isArray(parsed.flashcards) || parsed.flashcards.length === 0)) {
      await refundIfCharged();
      console.error("Invalid flashcard structure:", parsed);
      return NextResponse.json(
        {
          success: false,
          error: "invalid_response",
          message: "AI did not return valid flashcard content"
        },
        { status: 500 }
      );
    }

    if (type === "quiz" && (!parsed.quizzes || !Array.isArray(parsed.quizzes) || parsed.quizzes.length === 0)) {
      await refundIfCharged();
      console.error("Invalid quiz structure:", parsed);
      return NextResponse.json(
        {
          success: false,
          error: "invalid_response",
          message: "AI did not return valid quiz content"
        },
        { status: 500 }
      );
    }

    if (type === "study_pack") {
      const note = parsed.note;
      const flashcards = Array.isArray(parsed.flashcards) ? parsed.flashcards : [];
      const quizzes = Array.isArray(parsed.quizzes) ? parsed.quizzes : [];
      // The note is the one mandatory artifact; cards/quiz degrade to [].
      if (!note || !note.title || !note.key_findings || !note.quick_summary) {
        await refundIfCharged();
        console.error("Invalid study_pack note structure:", parsed);
        return NextResponse.json(
          {
            success: false,
            error: "invalid_response",
            message: "AI did not return valid note content"
          },
          { status: 500 }
        );
      }
      // Item 9 + dedupe spec §3: cache validated packs for the next caller
      // of the same link. Never throws.
      await cacheFreshStudyPack(body, fetched, { note, flashcards, quizzes });
      return NextResponse.json({
        success: true,
        data: { note, flashcards, quizzes }
      });
    }

    return NextResponse.json({ success: true, data: parsed });
  } catch (error) {
    console.error("API error:", error);
    // A model call that throws (timeout, lost connection) gives no note, so
    // the unit goes back. The reserve stays: the cost is unknown.
    try {
      await refund?.();
    } catch (refundError) {
      console.error("account meter refund failed:", refundError);
    }
    return NextResponse.json(
      {
        success: false,
        error: "internal_error",
        message: "Internal server error"
      },
      { status: 500 }
    );
  } finally {
    await hold?.settle();
  }
}
