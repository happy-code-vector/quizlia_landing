import { NextRequest, NextResponse } from "next/server";
import { chatCore } from "@/lib/chat-core";
import { isPayingAccount, meterChat, refundAccountChat } from "@/lib/quota";
import { clientAddress } from "@/lib/client-address";
import { holdFreeSpend, spentMicroUsd } from "@/lib/free-ceiling";
import { microUsdFor } from "@/lib/request-limits";
import { resolveCaller } from "@/lib/token-verify";

export const dynamic = "force-dynamic";

// Size caps (cost guard). The web client sends the whole note as context on
// every turn, so an uncapped body is an uncapped model bill. ~60K chars is
// roughly 15K tokens, the same source ceiling tutorCore uses for iOS.
const MAX_QUESTION_CHARS = 2_000;
const MAX_CONTEXT_CHARS = 60_000;

// Web note chat. Same rules as /api/ios/gemini/chat: a verified Firebase ID
// token is required, and every message is metered in the shared chat bucket
// (lib/quota meterChat: free = 10 lifetime, paid = 100/day), so one linked
// account has one chat budget across web and iOS.
export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization") || "";
    const caller = await resolveCaller(authHeader, null);
    if (!caller) {
      return NextResponse.json({ error: "Sign in to chat", code: "auth_required" }, { status: 401 });
    }

    let body: { question?: unknown; context?: unknown; profile_type?: unknown };
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
    }
    const question = typeof body.question === "string" ? body.question.trim() : "";
    const context = typeof body.context === "string" ? body.context : "";
    if (!question || !context) {
      return NextResponse.json({ error: "Missing question or context" }, { status: 400 });
    }
    if (question.length > MAX_QUESTION_CHARS || context.length > MAX_CONTEXT_CHARS) {
      return NextResponse.json({ error: "Message or note is too long for chat" }, { status: 413 });
    }

    // Callers without a paid budget share one daily total.
    const exempt = await isPayingAccount(authHeader.slice(7), caller.uid);
    const reserved = await holdFreeSpend(
      exempt,
      microUsdFor(question.length + context.length, 2048),
      clientAddress(request.headers)
    );
    if (!reserved.ok) {
      return NextResponse.json(
        { error: reserved.message, code: reserved.code, resetAt: reserved.resetAt },
        { status: reserved.status }
      );
    }
    const hold = reserved.hold;

    // Meter before the model call; a rejected message costs nothing.
    let quota;
    try {
      quota = await meterChat(authHeader.slice(7), caller.uid);
    } catch (error) {
      await hold.settle();
      console.error("Chat quota check failed:", error);
      return NextResponse.json({ error: "Could not verify chat quota" }, { status: 500 });
    }
    if (!quota.ok) {
      await hold.settle();
      return NextResponse.json({ error: quota.message, upgrade: quota.status === 429 }, { status: quota.status });
    }

    hold.spent = null;
    const result = await chatCore(question, context, body.profile_type === "child" ? "child" : "adult");
    hold.spent = spentMicroUsd(result);
    await hold.settle();
    if (!result.ok) {
      if (quota.charged && quota.plan) {
        await refundAccountChat(caller.uid, quota.plan);
      }
      return NextResponse.json({ error: result.message }, { status: result.status });
    }
    return NextResponse.json({ success: true, answer: result.answer });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
