import { ArrowLeft, ArrowUpRight } from "lucide-react";

import { ExplorationMap } from "@/components/portfolio/exploration-map";
import { Button } from "@/components/ui/button";
import { explorationIntro } from "@/content/exploration";
import { profile, site } from "@/content/portfolio";

export default function ProfilePage() {
  return (
    <main
      id="top"
      className="relative z-10 mx-auto grid max-w-[1120px] gap-12 px-4 pt-10 pb-20 sm:px-6 lg:pt-16 lg:pb-28"
    >
      <Button
        asChild
        variant="ghost"
        className="-ml-3 min-h-11 justify-self-start text-muted-foreground"
      >
        <a href="/">
          <ArrowLeft aria-hidden="true" /> ホームへ戻る
        </a>
      </Button>
      <header className="grid gap-4 rounded-2xl border border-border bg-card px-6 py-8 sm:px-10 sm:py-10">
        <p className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
          <span aria-hidden="true" className="observatory-porthole" /> PROFILE / THE EXPLORER
        </p>
        <h1 className="font-name text-4xl font-semibold sm:text-5xl">{site.name}</h1>
        <p className="text-lg font-medium text-primary">{site.role}</p>
        <p className="portfolio-copy text-foreground">{explorationIntro}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">
          実務、個人開発の成果、これからの学習・調査を分けて記載しています。
        </p>
      </header>
      <ExplorationMap />
      <section
        aria-labelledby="philosophy-heading"
        className="grid gap-4 rounded-2xl border border-border bg-card p-6 sm:p-8"
      >
        <p className="text-xs font-medium tracking-widest text-primary">PHILOSOPHY</p>
        <h2 id="philosophy-heading" className="text-2xl font-semibold">
          開発の出発点
        </h2>
        <p className="portfolio-copy text-foreground">{profile.quote}</p>
        {profile.philosophy.map((paragraph) => (
          <p key={paragraph} className="portfolio-copy text-muted-foreground">
            {paragraph}
          </p>
        ))}
        <p className="portfolio-copy font-medium text-foreground">{profile.currentActivity}</p>
      </section>
      <div className="flex flex-wrap gap-3">
        <Button asChild className="min-h-11">
          <a href="/hobby">
            作品一覧を見る <ArrowUpRight aria-hidden="true" />
          </a>
        </Button>
        <Button asChild variant="outline" className="min-h-11">
          <a href="/year">年次観測記録</a>
        </Button>
        <Button asChild variant="ghost" className="min-h-11">
          <a href="/#contact">お問い合わせ</a>
        </Button>
      </div>
    </main>
  );
}
