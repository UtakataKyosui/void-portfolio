import { useEffect, useState } from "react";
import { CalendarDays, Clock, ArrowUpRight } from "lucide-react";

import { SectionHeading } from "@/components/portfolio/section-heading";
import {
  birthdayCountdown,
  countdownUntil,
  formatJapanTime,
  UNIX_2038_INSTANT,
} from "@/lib/countdown";
import type { Countdown } from "@/lib/countdown";
import { Temporal } from "@/lib/time";

function Digits({ value, label }: { value: Countdown; label: string }) {
  const units = [
    { label: "日", value: value.days },
    { label: "時間", value: value.hours },
    { label: "分", value: value.minutes },
    { label: "秒", value: value.seconds },
  ];
  return (
    <div
      role="timer"
      aria-label={label}
      aria-live="off"
      className="grid grid-cols-4 gap-1.5 sm:gap-2"
    >
      {units.map((unit) => (
        <div
          key={unit.label}
          className="grid min-w-0 justify-items-center gap-1 rounded-lg border border-border bg-background/75 px-1 py-3"
        >
          <span className="font-heading text-xl leading-none font-semibold tracking-tight text-primary tabular-nums sm:text-3xl">
            {String(unit.value).padStart(2, "0")}
          </span>
          <span className="text-xs text-muted-foreground">{unit.label}</span>
        </div>
      ))}
    </div>
  );
}

/** SSR時の一つの瞬間から開始し、ハイドレーション後は端末の時計を毎秒読み直す。 */
export function ObservationCountdowns({ initialNow }: { initialNow: string }) {
  const [now, setNow] = useState(() => Temporal.Instant.from(initialNow));
  useEffect(() => {
    const update = () => setNow(Temporal.Now.instant());
    const timer = window.setInterval(update, 1000);
    // バックグラウンドタブから戻った時も、経過回数ではなく実時刻から計算する。
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [initialNow]);

  const unix = countdownUntil(UNIX_2038_INSTANT, now);
  const birthday = birthdayCountdown(now);
  return (
    <section
      id="time-observation"
      aria-labelledby="time-observation-heading"
      className="grid scroll-mt-28 gap-5 border-t border-border pt-8"
    >
      <SectionHeading
        id="time-observation-heading"
        eyebrow="TIME OBSERVATION"
        title="時間の観測"
        description="1月19日につながる、二つのカウントダウン。"
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <article
          aria-labelledby="birthday-heading"
          className="grid min-w-0 content-start gap-5 rounded-2xl border border-border bg-card p-5 sm:p-7"
        >
          <div className="grid gap-2">
            <p className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
              <CalendarDays aria-hidden="true" className="size-4" /> BIRTHDAY / 01.19
            </p>
            <h3 id="birthday-heading" className="text-2xl font-semibold">
              次の誕生日まで
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              <time dateTime={birthday.target.toString()}>
                {formatJapanTime(birthday.target)} JST
              </time>
            </p>
            <p className="text-xs text-muted-foreground">毎年1月19日 / 日本時間</p>
          </div>
          {birthday.isBirthday ? (
            <p
              role="status"
              className="rounded-lg border border-primary/40 bg-secondary p-4 font-semibold text-primary"
            >
              今日は誕生日！
            </p>
          ) : (
            <Digits value={birthday.countdown} label="次の誕生日までの残り時間" />
          )}
          <p className="portfolio-copy text-sm text-muted-foreground">
            当日は誕生日の表示に切り替わり、翌日から次の年を数えます。
          </p>
        </article>
        <article
          aria-labelledby="unix-heading"
          className="grid min-w-0 content-start gap-5 rounded-2xl border border-border bg-card p-5 sm:p-7"
        >
          <div className="grid gap-2">
            <p className="flex items-center gap-2 text-xs font-medium tracking-widest text-primary">
              <Clock aria-hidden="true" className="size-4" /> UNIX TIME / Y2038
            </p>
            <h3 id="unix-heading" className="text-2xl font-semibold">
              2038年問題まで
            </h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              <time dateTime={UNIX_2038_INSTANT.toString()}>
                {formatJapanTime(UNIX_2038_INSTANT)} JST
              </time>
            </p>
            <p className="font-heading text-xs text-muted-foreground">2038-01-19 03:14:08 UTC</p>
          </div>
          {unix.reached ? (
            <p
              role="status"
              className="rounded-lg border border-primary/40 bg-secondary p-4 font-semibold text-primary"
            >
              対象時刻に到達しました。
            </p>
          ) : (
            <Digits value={unix} label="2038年問題の時刻までの残り時間" />
          )}
          <p className="portfolio-copy text-sm text-muted-foreground">
            32ビット符号付き整数のUnix秒が最後に表現できるのは03:14:07
            UTC。その1秒後の上限超過時刻を数えています。すべてのシステムに障害が起きるわけではありません。
          </p>
          <a
            href="https://sourceware.org/glibc/manual/latest/html_node/64_002dbit-time-symbol-handling.html"
            className="inline-flex min-h-11 w-fit items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            GNU C Library の時刻対応 <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </article>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        表示は端末の時計をもとに1秒ごとに更新されます。暦と時刻の計算にはTemporal
        APIを使用しています。
      </p>
    </section>
  );
}
