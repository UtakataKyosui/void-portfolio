import { useEffect, useRef } from "react";

type Bubble = {
  x: number;
  y: number;
  radius: number;
  drift: number;
  rise: number;
  opacity: number;
  start: number;
  lifetime: number;
};

const MAX_BUBBLES = 60;
const EMIT_INTERVAL = 60;

export function CursorBubbles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    let bubbles: Array<Bubble> = [];
    let frame = 0;
    let lastEmission = -Infinity;
    let width = 0;
    let height = 0;

    function resize() {
      if (!canvas || !context) {
        return;
      }
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      bubbles = [];
      lastEmission = -Infinity;
      context?.clearRect(0, 0, width, height);
    }

    function draw(now: number) {
      if (!context) {
        return;
      }
      frame = 0;
      context.clearRect(0, 0, width, height);
      bubbles = bubbles.filter((bubble) => now - bubble.start < bubble.lifetime);

      for (const bubble of bubbles) {
        const age = (now - bubble.start) / bubble.lifetime;
        const x = bubble.x + bubble.drift * age + Math.sin(age * Math.PI * 2) * bubble.radius * 0.4;
        const y = bubble.y - bubble.rise * age;
        const opacity = bubble.opacity * Math.min(age * 5, 1) * (1 - age);

        context.beginPath();
        context.arc(x, y, bubble.radius, 0, Math.PI * 2);
        context.fillStyle = `rgba(87, 205, 225, ${opacity * 0.2})`;
        context.fill();
        context.strokeStyle = `rgba(21, 153, 183, ${opacity})`;
        context.lineWidth = 1;
        context.stroke();
        context.beginPath();
        context.arc(
          x - bubble.radius * 0.28,
          y - bubble.radius * 0.28,
          bubble.radius * 0.28,
          Math.PI,
          Math.PI * 1.65,
        );
        context.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
        context.stroke();
      }

      if (bubbles.length) {
        frame = requestAnimationFrame(draw);
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType === "touch" || !pointer.matches || motion.matches || document.hidden) {
        return;
      }
      const now = performance.now();
      if (now - lastEmission < EMIT_INTERVAL) {
        return;
      }
      lastEmission = now;
      if (bubbles.length >= MAX_BUBBLES) {
        bubbles.shift();
      }
      bubbles.push({
        x: event.clientX,
        y: event.clientY,
        radius: 3 + Math.random() * 9,
        drift: (Math.random() - 0.5) * 35,
        rise: 45 + Math.random() * 65,
        opacity: 0.35 + Math.random() * 0.35,
        start: now,
        lifetime: 2200 + Math.random() * 1800,
      });
      if (!frame) {
        frame = requestAnimationFrame(draw);
      }
    }

    function onPreferenceChange() {
      if (motion.matches || !pointer.matches) {
        clear();
      }
    }

    function onVisibilityChange() {
      if (document.hidden) {
        clear();
      }
    }

    resize();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    motion.addEventListener("change", onPreferenceChange);
    pointer.addEventListener("change", onPreferenceChange);

    return () => {
      clear();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motion.removeEventListener("change", onPreferenceChange);
      pointer.removeEventListener("change", onPreferenceChange);
    };
  }, []);

  return <canvas ref={canvasRef} className="cursor-bubbles" aria-hidden="true" />;
}
