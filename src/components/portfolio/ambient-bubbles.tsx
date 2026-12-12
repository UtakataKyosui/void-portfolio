import { useEffect, useRef } from "react";

const MOBILE_COUNT = 64;
const DESKTOP_COUNT = 144;

function between(min: number, max: number) {
  return min + Math.random() * (max - min);
}

/** 画面外で次の泡のサイズ・出現位置・蛇行する軌道を決める。 */
function randomizePath(bubble: HTMLElement) {
  const size = Math.random() < 0.15 ? between(26, 68) : 2 + 22 * Math.random() ** 2;
  const drift = between(2, 10) * (Math.random() < 0.5 ? -1 : 1);
  const { style } = bubble;
  style.width = style.height = `${Math.round(size)}px`;
  style.left = `${between(0, 100)}%`;
  style.setProperty("--sway", `${drift}vmin`);
  style.setProperty("--counter-sway", `${-drift * between(0.25, 1.2)}vmin`);
  style.setProperty("--current", `${between(-14, 14)}vmin`);
  style.setProperty("--launch", `${between(-41, -12)}vh`);
  style.setProperty("--surge", `${between(-98, -64)}vh`);
}

/** 海中の背景。乱数はマウント後に生成し、SSR と初回描画を一致させる。 */
export function AmbientBubbles() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bubbles = layer.current?.querySelectorAll<HTMLElement>(".ocean-bubble");
    bubbles?.forEach((bubble) => {
      // 周期を途中で変えると位置が飛ぶため、速度差は初期化時に決める。
      const duration = Math.random() < 0.3 ? between(4, 9) : between(9, 34);
      randomizePath(bubble);
      bubble.style.setProperty("--bubble-duration", `${duration}s`);
      bubble.style.animationDelay = `${-Math.random() * duration}s`;
    });
  }, []);

  return (
    <div aria-hidden="true" className="ocean pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div ref={layer} className="motion-reduce:hidden">
        {Array.from({ length: DESKTOP_COUNT }, (_, index) => (
          <span
            key={index}
            className={
              "ocean-bubble absolute -bottom-18 animate-bubble-rise rounded-full" +
              (index >= MOBILE_COUNT ? " hidden md:block" : "")
            }
            onAnimationIteration={(event) => randomizePath(event.currentTarget)}
          />
        ))}
      </div>
    </div>
  );
}
