import { gsap } from "gsap";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import type { MouseEvent, SyntheticEvent } from "react";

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

/** Only animate the newly exposed level; native details own every open state. */
function useTreeGrowth() {
  const pointer = useRef(false);
  const animation = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    function clear() {
      animation.current?.revert();
      animation.current = null;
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

  function onToggle(event: SyntheticEvent<HTMLDetailsElement>) {
    // React can bubble a nested disclosure's toggle to its ancestors.
    if (event.target !== event.currentTarget) {
      return;
    }
    const details = event.currentTarget;
    animation.current?.revert();
    animation.current = null;
    const animate = pointer.current;
    pointer.current = false;
    if (
      !details.open ||
      !animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const level = details.querySelector(":scope > [data-map-growth]");
    if (!level) {
      return;
    }
    const line = level.querySelector(":scope > [data-map-line]");
    const nodes = Array.from(level.querySelectorAll("[data-map-node]")).filter(
      (node) => node.closest("[data-map-growth]") === level,
    );
    if (!line || nodes.length === 0) {
      return;
    }
    animation.current = gsap
      .timeline({ defaults: { ease: "power2.out" } })
      .fromTo(
        line,
        { scaleY: 0, transformOrigin: "top center" },
        { scaleY: 1, duration: 0.25, clearProps: "transform,transformOrigin" },
      )
      .fromTo(
        nodes,
        { y: 6, opacity: 0.55 },
        { y: 0, opacity: 1, duration: 0.2, stagger: 0.06, clearProps: "transform,opacity" },
        "-=0.08",
      );
  }

  return {
    onToggle,
    onClick: (event: MouseEvent<HTMLElement>) => {
      pointer.current = event.detail > 0;
    },
  };
}

function EvidenceNode({ leaf }: { leaf: ExplorationLeaf }) {
  return (
    <li className="exploration-leaf min-w-0">
      <details className="exploration-node min-w-0">
        <summary
          data-map-node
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
        <div className="exploration-leaf-content grid min-w-0 gap-3 rounded-b-xl border-x border-b border-border bg-card px-3 pt-3 pb-4">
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
      </details>
    </li>
  );
}

function ProblemBranch({ route }: { route: ExplorationRoute }) {
  const growth = useTreeGrowth();
  return (
    <li className="exploration-branch min-w-0">
      <details
        id={`route-${route.id}`}
        onToggle={growth.onToggle}
        className="exploration-node min-w-0 scroll-mt-24"
      >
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
      <details
        id="exploration-root"
        open
        onToggle={growth.onToggle}
        className="exploration-layout exploration-node min-w-0"
      >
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
        <div data-map-growth className="exploration-fanout">
          <span data-map-line aria-hidden="true" className="exploration-root-line" />
          <ol className="exploration-branches grid min-w-0 gap-4">
            {explorationRoutes.map((route) => (
              <ProblemBranch key={route.id} route={route} />
            ))}
          </ol>
        </div>
      </details>
    </section>
  );
}
