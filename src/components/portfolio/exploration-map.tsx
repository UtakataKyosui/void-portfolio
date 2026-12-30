import { gsap } from "gsap";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import type { MouseEvent } from "react";

import { explorationRoutes, explorationStatus } from "@/content/exploration";
import type { ExplorationLeaf, ExplorationRoute } from "@/content/exploration";
import "./exploration-map.css";

const summaryClass =
  "exploration-summary min-w-0 cursor-pointer list-none rounded-xl border border-border bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary hover:border-primary/60";

function DisclosureChevron() {
  return (
    <span
      aria-hidden="true"
      className="exploration-chevron flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-primary"
    >
      <ChevronDown className="size-4" />
    </span>
  );
}

type DisclosureAnimation = {
  details: HTMLDetailsElement;
  timeline: gsap.core.Timeline;
  targetOpen: boolean;
};

// Keep the native details open during the closing tween, then commit its closed
// state. Without JS, with keyboard input, or with reduced motion, native
// disclosure works immediately and the entire subtree stays semantic.
function useTreeGrowth() {
  const animation = useRef<DisclosureAnimation | null>(null);

  function finish(active: DisclosureAnimation) {
    if (animation.current !== active) {
      return;
    }
    animation.current = null;
    active.details.open = active.targetOpen;
    active.timeline.revert();
    delete active.details.dataset.mapMotion;
  }

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function clear() {
      const active = animation.current;
      if (active) {
        finish(active);
      }
    }
    function onChange(event: MediaQueryListEvent) {
      if (event.matches) {
        clear();
      }
    }
    motion.addEventListener("change", onChange);
    return () => {
      clear();
      motion.removeEventListener("change", onChange);
    };
  }, []);

  function play(active: DisclosureAnimation) {
    const progress = active.timeline.progress();
    if ((active.targetOpen && progress >= 1) || (!active.targetOpen && progress <= 0)) {
      finish(active);
      return;
    }
    active.details.dataset.mapMotion = active.targetOpen ? "opening" : "closing";
    active.timeline.timeScale(active.targetOpen ? 1 : 1.35);
    if (active.targetOpen) {
      active.timeline.play();
    } else {
      active.timeline.reverse();
    }
  }

  function onClick(event: MouseEvent<HTMLElement>) {
    const details = event.currentTarget.closest("details");
    if (!details || details !== event.currentTarget.parentElement || event.defaultPrevented) {
      return;
    }

    const active = animation.current;
    if (event.detail === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // Settle the intended state before a native keyboard toggle.
      if (active) {
        finish(active);
      }
      return;
    }

    const content = details.querySelector<HTMLElement>(":scope > [data-map-content]");
    const level = content?.querySelector<HTMLElement>(":scope > [data-map-growth]");
    if (!content || !level) {
      return;
    }
    event.preventDefault();

    if (active) {
      // Reverse the same timeline rather than snapping back on rapid clicks.
      active.targetOpen = !active.targetOpen;
      play(active);
      return;
    }

    const targetOpen = !details.open;
    details.open = true;
    const height = content.getBoundingClientRect().height;
    if (height <= 0) {
      details.open = targetOpen;
      return;
    }

    const line = level.querySelector(":scope > [data-map-line]");
    const nodes = Array.from(level.querySelectorAll("[data-map-node]")).filter(
      (node) => node.closest("[data-map-growth]") === level,
    );
    const timeline = gsap.timeline({ paused: true });
    const next: DisclosureAnimation = { details, timeline, targetOpen };
    animation.current = next;

    // The wrapper has no padding/border. Its measured height can shrink fully
    // to zero without moving or clipping the parent summary.
    timeline
      .set(content, { overflow: "hidden" }, 0)
      .fromTo(
        content,
        { height: 0 },
        { height, duration: line ? 0.66 : 0.32, ease: "power2.inOut" },
        0,
      );

    if (line && nodes.length > 0) {
      // Root stem → sibling bus → individual branches → nodes.
      // CSS variables belong to this graph level only, never its descendants.
      timeline
        .set(line, { scaleY: 0, transformOrigin: "top center" }, 0)
        .set(level, { "--tree-bus": 0, "--tree-spine": 0, "--tree-connector": 0 }, 0)
        .set(nodes, { y: -8, opacity: 0 }, 0)
        .to(line, { scaleY: 1, duration: 0.15, ease: "power2.out" }, 0)
        .to(level, { "--tree-bus": 1, duration: 0.2, ease: "power2.out" }, 0.1)
        .to(level, { "--tree-spine": 1, duration: 0.19, ease: "power2.out" }, 0.24)
        .to(level, { "--tree-connector": 1, duration: 0.18, ease: "power2.out" }, 0.32)
        .to(nodes, { y: 0, opacity: 1, duration: 0.23, stagger: 0.045, ease: "power2.out" }, 0.37);
    } else {
      timeline.fromTo(
        level,
        { opacity: 0, y: -4 },
        { opacity: 1, y: 0, duration: 0.24, ease: "power2.out" },
        0.06,
      );
    }

    if (!targetOpen) {
      // Start a closing tween at the complete, fully visible end.
      timeline.progress(1, true);
    }
    timeline.eventCallback("onComplete", () => finish(next));
    timeline.eventCallback("onReverseComplete", () => finish(next));
    play(next);
  }

  return { onClick };
}

function EvidenceNode({ leaf }: { leaf: ExplorationLeaf }) {
  const growth = useTreeGrowth();
  return (
    <li className="exploration-leaf min-w-0">
      <details className="exploration-node min-w-0">
        <summary
          data-map-node
          onClick={growth.onClick}
          className={`${summaryClass} grid min-h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 p-3`}
        >
          <span className="grid min-w-0 gap-2">
            <span
              className={`w-fit rounded-full border px-2 py-1 text-xs font-medium ${leaf.status === "next" || leaf.status === "research" ? "border-dashed border-primary/60 text-muted-foreground" : "border-primary/40 bg-secondary text-primary"}`}
            >
              {explorationStatus[leaf.status]}
            </span>
            <span className="text-base leading-snug font-semibold break-words">{leaf.title}</span>
          </span>
          <DisclosureChevron />
        </summary>
        <div data-map-content className="exploration-disclosure-content">
          <div
            data-map-growth
            className="exploration-leaf-content grid min-w-0 gap-3 rounded-b-xl border-x border-b border-border bg-card px-3 pt-3 pb-4"
          >
            <p className="text-sm leading-relaxed break-words text-muted-foreground">
              {leaf.description}
            </p>
            <ul aria-label="関連技術" className="flex flex-wrap gap-1.5">
              {leaf.technologies.map((technology) => (
                <li
                  key={technology}
                  className="rounded-md border border-border px-2 py-1 text-xs text-foreground"
                >
                  {technology}
                </li>
              ))}
            </ul>
            {leaf.links.length > 0 && (
              <ul aria-label="関連する資料" className="grid gap-1 border-t border-border pt-2">
                {leaf.links.map(({ label, href }) => (
                  <li key={href}>
                    <a
                      href={href}
                      className="inline-flex min-h-11 items-center gap-1.5 break-words text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {label} <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </details>
    </li>
  );
}

function ProblemBranch({ route }: { route: ExplorationRoute }) {
  const growth = useTreeGrowth();
  return (
    <li className="exploration-branch min-w-0">
      <details id={`route-${route.id}`} className="exploration-node min-w-0 scroll-mt-24">
        <summary
          data-map-node
          className={`${summaryClass} exploration-problem grid gap-3 p-4`}
          onClick={growth.onClick}
        >
          <span className="grid min-w-0 content-start gap-2">
            <span className="text-xs font-medium tracking-wide text-primary">
              <span className="tabular-nums">{route.number}</span> / {route.domain}
            </span>
            <span className="text-lg leading-snug font-semibold break-words">{route.problem}</span>
            <span className="text-sm leading-relaxed text-muted-foreground">{route.intent}</span>
          </span>
          <span className="flex items-center justify-between gap-2 self-end border-t border-border pt-2 text-xs text-muted-foreground">
            {route.leaves.length}つの取り組み <DisclosureChevron />
          </span>
        </summary>
        <div data-map-content className="exploration-disclosure-content">
          <div data-map-growth className="exploration-descendants relative">
            <span data-map-line aria-hidden="true" className="exploration-leaf-line" />
            <ul
              aria-label={`${route.problem}の取り組み`}
              className="exploration-leaves grid min-w-0 gap-3"
            >
              {route.leaves.map((leaf) => (
                <EvidenceNode key={leaf.title} leaf={leaf} />
              ))}
            </ul>
          </div>
        </div>
      </details>
    </li>
  );
}

/** 起点→課題→取り組みの3階層。親を閉じるとその支線だけが隠れる。 */
export function ExplorationMap() {
  const growth = useTreeGrowth();
  return (
    <section
      id="exploration-map"
      aria-labelledby="exploration-heading"
      className="grid min-w-0 gap-6 scroll-mt-24"
    >
      <header className="grid gap-2">
        <p className="text-xs font-medium tracking-widest text-primary">EXPLORATION MAP</p>
        <h2 id="exploration-heading" className="text-3xl font-semibold sm:text-4xl">
          課題から広がる技術の探索マップ
        </h2>
        <p className="portfolio-copy text-muted-foreground">
          起点から下へ伸びる課題を選んで、関連する取り組みや作品を開けます。各ノードは開閉できます。
        </p>
      </header>
      <details id="exploration-root" open className="exploration-layout exploration-node min-w-0">
        <summary
          className={`${summaryClass} exploration-origin grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border-primary/55 p-5 sm:p-6`}
          onClick={growth.onClick}
        >
          <span className="grid min-w-0 gap-2">
            <span className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
              <span aria-hidden="true" className="observatory-porthole" /> ORIGIN / 起点
            </span>
            <span className="text-xl leading-snug font-semibold text-balance sm:text-2xl">
              日常や開発の面倒を、技術で解消する。
            </span>
            <span className="text-sm leading-relaxed text-muted-foreground">
              解決したい課題が技術を選ぶ出発点。
              <span className="text-primary whitespace-nowrap">
                {" "}
                {explorationRoutes.length}つの課題
              </span>
            </span>
          </span>
          <DisclosureChevron />
        </summary>
        <div data-map-content className="exploration-disclosure-content">
          <div data-map-growth className="exploration-fanout">
            <span data-map-line aria-hidden="true" className="exploration-root-line" />
            <ol className="exploration-branches grid min-w-0 gap-4">
              {explorationRoutes.map((route) => (
                <ProblemBranch key={route.id} route={route} />
              ))}
            </ol>
          </div>
        </div>
      </details>
    </section>
  );
}
