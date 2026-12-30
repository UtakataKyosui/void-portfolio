import { gsap } from "gsap";
import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useEffect, useRef } from "react";
import type { SyntheticEvent } from "react";

import { explorationRoutes, explorationStatus } from "@/content/exploration";
import type { ExplorationLeaf, ExplorationRoute } from "@/content/exploration";
import "./exploration-map.css";

function EvidenceNode({ leaf }: { leaf: ExplorationLeaf }) {
  return (
    <li
      className="exploration-leaf relative grid min-w-0 content-start gap-3 rounded-xl border border-border bg-card p-4 sm:p-5"
      data-map-leaf
    >
      <p
        className={`w-fit rounded-full border px-2.5 py-1 text-xs font-medium ${leaf.status === "next" || leaf.status === "research" ? "border-dashed border-primary/60 text-muted-foreground" : "border-primary/40 bg-secondary text-primary"}`}
      >
        {explorationStatus[leaf.status]}
      </p>
      <h3 className="break-words text-lg leading-snug font-semibold">{leaf.title}</h3>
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
                className="inline-flex min-h-11 items-center gap-2 break-words text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                {label} <ArrowUpRight aria-hidden="true" className="size-4 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function ProblemBranch({
  route,
  initiallyOpen,
}: {
  route: ExplorationRoute;
  initiallyOpen: boolean;
}) {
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
    const details = event.currentTarget;
    animation.current?.revert();
    animation.current = null;
    const animate = pointer.current;
    pointer.current = false;
    // ネイティブの開閉を優先。キーボード操作や動きを減らす設定では即時表示する。
    if (
      !details.open ||
      !animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const line = details.querySelector("[data-map-line]");
    const nodes = details.querySelectorAll("[data-map-leaf]");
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

  return (
    <li className="exploration-branch min-w-0">
      <details
        id={`route-${route.id}`}
        open={initiallyOpen}
        onToggle={onToggle}
        className="group min-w-0 scroll-mt-24"
      >
        <summary
          className="exploration-summary grid min-h-16 cursor-pointer list-none grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl border border-border bg-card px-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary hover:border-primary/60 group-open:border-primary/65 sm:px-5"
          onClick={(event) => {
            pointer.current = event.detail > 0;
          }}
        >
          <span className="grid min-w-0 gap-1.5">
            <span className="flex flex-wrap items-center gap-x-2 text-xs font-medium tracking-wider text-primary">
              <span className="tabular-nums">{route.number}</span> / {route.domain}
            </span>
            <span className="text-lg leading-snug font-semibold break-words sm:text-xl">
              {route.problem}
            </span>
            <span className="text-sm leading-relaxed text-muted-foreground">{route.intent}</span>
          </span>
          <span className="flex size-10 items-center justify-center rounded-full border border-border text-primary group-open:bg-secondary">
            <ChevronDown aria-hidden="true" className="size-5 group-open:rotate-180" />
          </span>
        </summary>
        <div className="exploration-descendants relative">
          <span data-map-line aria-hidden="true" className="exploration-reveal-line" />
          <p className="mb-3 text-xs font-medium tracking-widest text-primary">
            APPROACH &amp; EVIDENCE / 取り組み
          </p>
          <ul className="exploration-leaves grid min-w-0 gap-3 md:grid-cols-2">
            {route.leaves.map((leaf) => (
              <EvidenceNode key={leaf.title} leaf={leaf} />
            ))}
          </ul>
        </div>
      </details>
    </li>
  );
}

/** 課題を起点に関連する取り組みへ進める、標準HTMLの探索ツリー。 */
export function ExplorationMap() {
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
          気になる課題を開くと、取り組んでいる技術や作品、これから探究する方向が分かります。
        </p>
      </header>
      <div className="exploration-layout">
        <div className="exploration-origin relative grid content-start gap-3 rounded-2xl border border-primary/55 bg-card p-5 sm:p-6">
          <span className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
            <span aria-hidden="true" className="observatory-porthole" /> ORIGIN / 起点
          </span>
          <p className="text-xl leading-snug font-semibold">日常や開発の面倒を、技術で解消する。</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            解決したい課題が、使う技術を選ぶ出発点。
          </p>
        </div>
        <ol className="exploration-branches grid min-w-0 gap-4">
          {explorationRoutes.map((route, index) => (
            <ProblemBranch key={route.id} route={route} initiallyOpen={index === 0} />
          ))}
        </ol>
      </div>
    </section>
  );
}
