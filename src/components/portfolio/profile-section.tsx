import { ArrowRight } from "lucide-react";
import { Link } from "@void/react";

import { SectionHeading } from "@/components/portfolio/section-heading";
import { Badge, Card, LinkButton } from "@utakata-ui/react";
import { profile } from "@/content/portfolio";
import { overviewTransitionNames } from "@/lib/view-transition";

/** Home は職能と方向性だけ。詳しい思想・実績・探索ツリーは /profile に置く。 */
export function ProfileSection() {
  return (
    <section
      id="profile"
      aria-labelledby="profile-heading"
      className="flex scroll-mt-20 flex-col gap-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionHeading
          id="profile-heading"
          eyebrow="02 / TOOLKIT & KNOWLEDGE"
          title="私について"
          transitionName={overviewTransitionNames.profile}
        />
        <LinkButton
          variant="outline"
          className="min-h-11"
          href="/profile"
          render={<Link href="/profile" />}
        >
          プロフィールを詳しく見る <ArrowRight aria-hidden="true" />
        </LinkButton>
      </div>
      <Card.Root
        className="home-profile-panel border-border"
        style={{ viewTransitionName: overviewTransitionNames.profileCard }}
      >
        <Card.Content className="grid gap-6 px-5 sm:px-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10">
          <div className="grid min-w-0 gap-5">
            <p className="home-profile-lead font-name text-xl leading-relaxed font-medium text-foreground sm:text-2xl">
              フロントエンドを軸に、日常や開発の課題を解決する技術を探究しています。
            </p>
            <div className="grid gap-3">
              <p className="text-sm text-muted-foreground">得意領域</p>
              <ul className="flex flex-wrap gap-2">
                {profile.stack.map((item) => (
                  <li key={item}>
                    <Badge
                      variant="subtle"
                      className="rounded-full border-border px-3 py-1.5 text-foreground"
                    >
                      {item}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <ul className="home-direction-list grid min-w-0" aria-label="取り組みの方向性">
            {[
              ["フロントエンド", "実務の軸"],
              ["バックエンド / Go", "これから深める"],
              ["開発ツール / Rust", "個人開発"],
              ["技術調査・執筆", "調査と知見の共有"],
            ].map(([label, status]) => (
              <li
                key={label}
                className="grid min-w-0 gap-1 border-b border-border/70 py-3 last:border-b-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-3"
              >
                <span className="font-medium text-foreground">{label}</span>
                <span className="text-sm text-muted-foreground">{status}</span>
              </li>
            ))}
          </ul>
        </Card.Content>
      </Card.Root>
    </section>
  );
}
