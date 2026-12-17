import type { GameResult } from "./types";

export type HapticStyle = "light" | "success" | "warning";

type WebkitMessageHandler = {
  postMessage: (message: unknown) => void;
};

type AndroidMessageHandler = {
  postMessage: (message: string) => void;
};

declare global {
  interface Window {
    webkit?: {
      messageHandlers?: {
        quizliGame?: WebkitMessageHandler;
      };
    };
    QuizliGame?: AndroidMessageHandler;
  }
}

function sendNativeMessage(message: Record<string, unknown>): boolean {
  if (typeof window === "undefined") return false;

  const iosHandler = window.webkit?.messageHandlers?.quizliGame;
  if (iosHandler && typeof iosHandler.postMessage === "function") {
    iosHandler.postMessage(message);
    return true;
  }

  const androidHandler = window.QuizliGame;
  if (androidHandler && typeof androidHandler.postMessage === "function") {
    androidHandler.postMessage(JSON.stringify(message));
    return true;
  }

  return false;
}

export function hapticFeedback(style: HapticStyle): void {
  if (typeof window === "undefined") return;

  if (sendNativeMessage({ type: "haptic", style })) {
    return;
  }

  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    try {
      if (style === "light") {
        navigator.vibrate(10);
      } else if (style === "success") {
        navigator.vibrate([15, 40, 15]);
      } else if (style === "warning") {
        navigator.vibrate(30);
      }
    } catch {
      // Ignore vibration errors on unsupported environments
    }
  }
}

export function postResult(payload: GameResult): void {
  if (typeof window === "undefined") return;

  if (sendNativeMessage({ type: "result", payload })) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent("quizli:game", {
      detail: { type: "result", payload },
    })
  );
}

export function closeGame(): void {
  if (typeof window === "undefined") return;

  if (sendNativeMessage({ type: "close" })) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent("quizli:game", {
      detail: { type: "close" },
    })
  );

  const hasSameOriginReferrer =
    Boolean(document.referrer) && document.referrer.startsWith(window.location.origin);

  if (hasSameOriginReferrer && window.history.length > 1) {
    window.history.back();
    return;
  }

  const fallback = window.location.pathname.startsWith("/note/") ? "/note/arcade" : "/arcade";
  window.location.assign(fallback);
}

/**
 * Asks the host app to open a quiz on these cards ("Quiz me on these N" on results).
 * Message: { type: "quiz", cardIds }. Result payloads are unchanged.
 */
export function requestQuiz(cardIds: string[]): void {
  if (typeof window === "undefined") return;

  if (sendNativeMessage({ type: "quiz", cardIds })) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent("quizli:game", {
      detail: { type: "quiz", cardIds },
    })
  );
}

/**
 * "Explain more" on the miss sheet. The host wires this to the existing explain endpoint;
 * it fires only when the player taps. Message: { type: "explain", cardIds }.
 */
export function requestExplain(cardIds: string[]): void {
  if (typeof window === "undefined") return;

  if (sendNativeMessage({ type: "explain", cardIds })) {
    return;
  }

  window.dispatchEvent(
    new CustomEvent("quizli:game", {
      detail: { type: "explain", cardIds },
    })
  );
}
