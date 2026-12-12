import type { CSSProperties } from "react";

// 大きさ・位置・速度・開始タイミングをあえて不揃いにして、規則的な列に見えないようにする。
const foregroundBubbles = [
  { left: 5, size: 18, duration: 10, delay: 0 },
  { left: 12, size: 47, duration: 16, delay: -4.4 },
  { left: 21, size: 8, duration: 34, delay: -7.2 },
  { left: 29, size: 26, duration: 12, delay: -6.7 },
  { left: 37, size: 39, duration: 21, delay: -11.6 },
  { left: 44, size: 12, duration: 27, delay: -9 },
  { left: 51, size: 32, duration: 14, delay: -5.6 },
  { left: 58, size: 15, duration: 36, delay: -25.9 },
  { left: 64, size: 56, duration: 11, delay: -0.9 },
  { left: 71, size: 9, duration: 42, delay: -21 },
  { left: 77, size: 29, duration: 18, delay: -16.1 },
  { left: 83, size: 62, duration: 15, delay: -5.5 },
  { left: 88, size: 13, duration: 23, delay: -6 },
  { left: 92, size: 36, duration: 13, delay: -8.4 },
  { left: 96, size: 21, duration: 30, delay: -1.2 },
  { left: 16, size: 24, duration: 17, delay: -10.3 },
  { left: 9, size: 68, duration: 19, delay: -2.4, desktopOnly: true },
  { left: 25, size: 14, duration: 32, delay: -18.9, desktopOnly: true },
  { left: 41, size: 33, duration: 9, delay: -6.8, desktopOnly: true },
  { left: 55, size: 10, duration: 38, delay: -16.9, desktopOnly: true },
  { left: 68, size: 48, duration: 20, delay: -10.9, desktopOnly: true },
  { left: 74, size: 19, duration: 25, delay: -11.5, desktopOnly: true },
  { left: 86, size: 27, duration: 14, delay: -1, desktopOnly: true },
  { left: 98, size: 22, duration: 22, delay: -10.4, desktopOnly: true },
] as const;

// 遠景の細かな泡。SSR とブラウザで同じ配置になるよう固定の数列を使う。
const smallBubbles = Array.from({ length: 120 }, (_, index) => {
  // 小粒を多めに残し、同じ大きさでも異なる速度で昇らせる。
  const size = 2 + Math.round(21 * (((index * 53) % 120) / 119) ** 2);
  const duration = 10 + (23 - size) * 0.6 + ((index * 97) % 241) / 10;
  return {
    left: (index * 61.803) % 100,
    size,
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
