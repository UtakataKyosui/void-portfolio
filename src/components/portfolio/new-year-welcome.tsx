import { gsap } from "gsap";
import { ArrowRight, X } from "lucide-react";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import { Button, IconButton } from "@utakata-ui/react";

import { NewYearSunrise } from "./new-year-sunrise";
import { useSeasonalTheme } from "./seasonal-theme";

const seenKey = "portfolio:new-year-welcome-seen";
const subscribeToHydration = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

/** Only the first greeting in a browser session for the active year is automatic. */
export function shouldShowNewYearWelcome(year: number, seen: string | null): boolean {
  return seen !== String(year);
}

function getSeenYear(): string | null {
  try {
    return sessionStorage.getItem(seenKey);
  } catch {
    return null;
  }
}

/** The postcard is a true modal: native focus trapping, Escape and inert background.
 * It is opened only after hydration so a saved standard-theme preference is respected. */
export function NewYearWelcome({ paused }: { paused: boolean }) {
  const { theme, seasonYear, toggleTheme } = useSeasonalTheme();
  const hydrated = useSyncExternalStore(subscribeToHydration, getClientHydrated, getServerHydrated);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const enterRef = useRef<HTMLButtonElement>(null);
  const dismissedYear = useRef<number | null>(null);
  const motionRef = useRef<gsap.core.Tween | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (
      !hydrated ||
      theme !== "new-year" ||
      seasonYear === null ||
      dismissedYear.current === seasonYear ||
      !shouldShowNewYearWelcome(seasonYear, getSeenYear()) ||
      !dialog ||
      typeof dialog.showModal !== "function"
    ) {
      return;
    }

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    function stopMotion() {
      motionRef.current?.kill();
      motionRef.current = null;
      dialog?.style.removeProperty("transform");
    }

    dialog.showModal();
    enterRef.current?.focus({ preventScroll: true });
    if (!paused && !media.matches) {
      motionRef.current = gsap.fromTo(
        dialog,
        { yPercent: -100 },
        { yPercent: 0, duration: 0.85, ease: "power3.out", clearProps: "transform" },
      );
    }

    function onMotionChange(event: MediaQueryListEvent) {
      if (event.matches) {
        stopMotion();
      }
    }

    media.addEventListener("change", onMotionChange);
    return () => {
      media.removeEventListener("change", onMotionChange);
      stopMotion();
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [hydrated, theme, seasonYear, paused]);

  if (theme !== "new-year" || seasonYear === null) {
    return null;
  }

  function dismiss(useStandardTheme = false) {
    dismissedYear.current = seasonYear;
    try {
      sessionStorage.setItem(seenKey, String(seasonYear));
    } catch {
      // The in-memory year still prevents a repeat in this mounted layout.
    }
    motionRef.current?.kill();
    motionRef.current = null;
    dialogRef.current?.style.removeProperty("transform");
    dialogRef.current?.close();
    if (useStandardTheme) {
      toggleTheme?.();
    }
    // On a fresh page the previously focused element is usually body.
    if (!document.activeElement || document.activeElement === document.body) {
      document.querySelector<HTMLElement>("[data-site-header] a")?.focus({ preventScroll: true });
    }
  }

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      data-new-year-welcome
      className="new-year-welcome"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") {
          return;
        }
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
        const first = buttons[0];
        const last = buttons.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
    >
      <div className="new-year-welcome-paper">
        <NewYearSunrise paused={paused} />
        <div className="new-year-welcome-frame" aria-hidden="true" />
        <IconButton
          icon={<X />}
          label="年賀状を閉じる"
          variant="ghost"
          className="new-year-welcome-close"
          onClick={() => dismiss()}
        />
        <div className="new-year-welcome-copy">
          <div className="new-year-welcome-kicker">
            <span className="new-year-welcome-stamp font-name" aria-hidden="true">迎春</span>
            <span>{seasonYear}<span> / HAPPY NEW YEAR</span></span>
          </div>
          <h2 id={titleId} className="new-year-welcome-heading font-name">
            <span>あけまして</span>
            <span>おめでとうございます！</span>
          </h2>
          <p id={descriptionId} className="new-year-welcome-description">
            海上の観測基地から、新年のご挨拶。<br />
            今年も、よろしくお願いいたします。
          </p>
          <div className="new-year-welcome-actions">
            <Button ref={enterRef} className="new-year-welcome-enter min-h-11" onClick={() => dismiss()}>
              ポートフォリオを見る <ArrowRight aria-hidden="true" />
            </Button>
            <Button variant="ghost" className="new-year-welcome-normal min-h-11" onClick={() => dismiss(true)}>
              通常版で見る
            </Button>
          </div>
          <span className="new-year-welcome-signature font-name">泡沫 京水</span>
        </div>
      </div>
    </dialog>
  );
}
