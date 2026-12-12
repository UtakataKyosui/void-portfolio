import type { CSSProperties } from "react";

// 大きさ・位置・速度・開始タイミングをあえて不揃いにして、規則的な列に見えないようにする。
const foregroundBubbles = [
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

// 遠景の細かな泡。SSR とブラウザで同じ配置になるよう固定の数列を使う。
const smallBubbles = Array.from({ length: 120 }, (_, index) => {
  const duration = 16 + ((index * 7) % 23);
  return {
    left: (index * 61.803) % 100,
    size: 3 + ((index * 5) % 9),
    duration,
    delay: -duration * (((index * 37) % 121) / 121),
    desktopOnly: index >= 48,
  };
});

const bubbles = [...foregroundBubbles, ...smallBubbles];

/** 海中の背景。動きを抑える設定では光を静止させ、泡を非表示にする。 */
export function AmbientBubbles() {
  return (
    <div
      aria-hidden="true"
      className="ocean pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div className="motion-reduce:hidden">
        {bubbles.map((bubble, index) => (
          <span
            key={index}
            className={
              "ocean-bubble absolute -bottom-14 animate-bubble-rise rounded-full" +
              ("desktopOnly" in bubble && bubble.desktopOnly ? " hidden md:block" : "")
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
    </div>
  );
}
