import type { CSSProperties } from "react";

// 大きさ・位置・速度・開始タイミングをあえて不揃いにして、規則的な列に見えないようにする。
// 同時に表示する数には上限を設ける。モバイルは 16 個、md 以上は 24 個までにして描画負荷を抑える。
const bubbles = [
  { left: 5, size: 14, duration: 24, delay: 0 },
  { left: 12, size: 34, duration: 33, delay: -9 },
  { left: 21, size: 10, duration: 19, delay: -4 },
  { left: 29, size: 22, duration: 27, delay: -15 },
  { left: 37, size: 52, duration: 40, delay: -22 },
  { left: 44, size: 12, duration: 21, delay: -7 },
  { left: 51, size: 28, duration: 30, delay: -12 },
  { left: 58, size: 16, duration: 25, delay: -18 },
  { left: 64, size: 40, duration: 37, delay: -3 },
  { left: 71, size: 11, duration: 20, delay: -10 },
  { left: 77, size: 24, duration: 29, delay: -26 },
  { left: 83, size: 46, duration: 38, delay: -14 },
  { left: 88, size: 13, duration: 23, delay: -6 },
  { left: 92, size: 30, duration: 31, delay: -20 },
  { left: 96, size: 18, duration: 26, delay: -1 },
  { left: 16, size: 20, duration: 28, delay: -17 },
  { left: 9, size: 44, duration: 39, delay: -5, desktopOnly: true },
  { left: 25, size: 15, duration: 22, delay: -13, desktopOnly: true },
  { left: 41, size: 26, duration: 32, delay: -24, desktopOnly: true },
  { left: 55, size: 12, duration: 18, delay: -8, desktopOnly: true },
  { left: 68, size: 36, duration: 35, delay: -19, desktopOnly: true },
  { left: 74, size: 17, duration: 24, delay: -11, desktopOnly: true },
  { left: 86, size: 22, duration: 29, delay: -2, desktopOnly: true },
  { left: 98, size: 32, duration: 34, delay: -16, desktopOnly: true },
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
            "absolute -bottom-14 animate-bubble-rise rounded-full border border-primary/45 bg-[radial-gradient(circle_at_30%_28%,rgb(255_255_255/55%),rgb(125_244_255/16%)_38%,rgb(0_240_255/6%)_70%,transparent)] shadow-[inset_0_0_8px_rgb(0_240_255/25%)] will-change-transform" +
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
