import type { CSSProperties } from "react";

// 大きさ・位置・速度・開始タイミングをあえて不揃いにして、規則的な列に見えないようにする。
// 数は少数に抑え、モバイルでは描画負荷を下げるため後半を md 以上でのみ表示する。
const bubbles = [
  { left: 8, size: 8, duration: 24, delay: 0 },
  { left: 19, size: 16, duration: 32, delay: -6 },
  { left: 34, size: 6, duration: 19, delay: -11 },
  { left: 52, size: 12, duration: 28, delay: -4 },
  { left: 71, size: 20, duration: 36, delay: -15 },
  { left: 86, size: 10, duration: 22, delay: -9 },
  { left: 93, size: 6, duration: 26, delay: -2 },
  { left: 27, size: 14, duration: 30, delay: -18, desktopOnly: true },
  { left: 61, size: 8, duration: 21, delay: -13, desktopOnly: true },
  { left: 78, size: 12, duration: 34, delay: -7, desktopOnly: true },
] as const;

/** 画面下から上へ昇る装飾用の泡。`prefers-reduced-motion` では非表示にする。 */
export function AmbientBubbles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden motion-reduce:hidden"
    >
      {bubbles.map((bubble, index) => (
        <span
          key={index}
          className={
            "absolute -bottom-8 animate-bubble-rise rounded-full border border-primary/30 bg-[radial-gradient(circle_at_30%_30%,rgb(255_255_255/35%),rgb(0_240_255/8%)_60%,transparent)] will-change-transform" +
            ("desktopOnly" in bubble ? " hidden md:block" : "")
          }
          style={
            {
              left: `${bubble.left}%`,
              width: bubble.size,
              height: bubble.size,
              "--bubble-duration": `${bubble.duration}s`,
              animationDelay: `${bubble.delay}s`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
