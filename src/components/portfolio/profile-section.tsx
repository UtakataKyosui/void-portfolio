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
        className="border-border bg-card backdrop-blur-md"
        style={{ viewTransitionName: overviewTransitionNames.profileCard }}
      >
        <Card.Content className="grid gap-5 px-4 sm:px-6">
          <p className="portfolio-copy text-lg text-foreground">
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
          <ul className="grid gap-2 sm:grid-cols-2" aria-label="取り組みの方向性">
            {[
              ["フロントエンド", "実務の軸"],
              ["バックエンド / Go", "これから深める"],
              ["開発ツール / Rust", "個人開発"],
              ["技術調査・執筆", "調査と知見の共有"],
            ].map(([label, status]) => (
              <li
                key={label}
                className="grid gap-1 rounded-lg border border-border bg-background/50 p-3"
              >
                <span className="font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">{status}</span>
              </li>
            ))}
          </ul>
        </Card.Content>
      </Card.Root>
    </section>
  );
}
