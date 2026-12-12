import { Color, MeshBasicNodeMaterial, QuadMesh, WebGPURenderer } from "three/webgpu";
import { mix, screenUV, smoothstep, uniform, vec2 } from "three/tsl";

function createUnderwaterMaterial() {
  const time = uniform(0);
  const depth = uniform(0);
  const aspect = uniform(1);
  const { x, y } = screenUV;
  const offset = x.sub(0.68).mul(aspect.max(0.72));
  const surfaceLight = mix(1, 0.16, depth);
  const glow = offset.mul(offset).mul(-12).sub(y.mul(7)).exp();
  const haze = offset.mul(offset).mul(-1.4).sub(y.mul(3.2)).exp();

  // Light from the same source fans out into two layers with different reach and cadence.
  const ray = offset.div(y.add(0.12));
  const sway = time.mul(0.33).sin().mul(0.65);
  const fan = ray.mul(ray).mul(-0.62).sub(y.mul(2.9)).exp();
  const broadShafts = ray
    .mul(15)
    .add(ray.mul(5).sin())
    .add(sway)
    .sin()
    .mul(0.5)
    .add(0.5)
    .pow(4)
    .mul(fan);
  const thinShafts = ray
    .mul(33)
    .add(ray.mul(11).sin())
    .sub(sway.mul(0.7))
    .sin()
    .mul(0.5)
    .add(0.5)
    .pow(10)
    .mul(fan);

  // Independent waves distort the bands of light on the underside of the surface.
  const wave = time.mul(0.31);
  const warp = offset.mul(9).add(y.mul(36)).sub(wave).sin();
  const swell = offset.mul(18).sub(y.mul(58)).add(warp.mul(1.5)).add(wave).sin();
  const ripples = smoothstep(0.66, 0.99, swell)
    .mul(warp.mul(0.35).add(0.65))
    .mul(offset.mul(offset).mul(-7).sub(y.mul(16)).exp());

  // Each cell has its own moving speck. A finer layer drifts more slowly in the distance.
  function motes(density: number, speed: number, radius: number) {
    const grid = vec2(x.mul(aspect), y)
      .mul(density)
      .add(vec2(time.mul(speed * 0.2), time.mul(speed)));
    const cell = grid.floor();
    const seed = cell.dot(vec2(127.1, 311.7)).sin().mul(4375.85).fract();
    const center = vec2(seed.mul(7.3).fract(), seed.mul(13.7).fract()).mul(0.64).add(0.18);
    const distance = grid.fract().sub(center).length();
    const shape = smoothstep(radius, radius * 2.4, distance).oneMinus();
    return shape.mul(seed.pow(3)).mul(time.mul(0.7).add(seed.mul(12)).sin().mul(0.25).add(0.75));
  }

  const particles = motes(24, 0.14, 0.026)
    .add(motes(43, 0.045, 0.021).mul(0.65))
    .mul(mix(haze, 0.22, depth));
  const material = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
  const black = new Color("#000000");
  const water = mix(new Color("#06243b"), new Color("#01040c"), smoothstep(0, 0.85, y));
  material.colorNode = mix(water, new Color("#01040c"), depth.mul(0.75))
    .add(mix(black, new Color("#145579"), haze.mul(surfaceLight).mul(0.55)))
    .add(mix(black, new Color("#67cddd"), glow.mul(0.24).add(ripples.mul(0.18)).mul(surfaceLight)))
    .add(mix(black, new Color("#3d91c1"), broadShafts.mul(surfaceLight).mul(0.26)))
    .add(mix(black, new Color("#9ce9ef"), thinShafts.mul(surfaceLight).mul(0.12)))
    .add(mix(black, new Color("#80d8eb"), particles.mul(0.12)));

  return { material, time, depth, aspect };
}

export function mountUnderwaterScene(host: HTMLDivElement) {
  const canvas = document.createElement("canvas");
  const renderer = new WebGPURenderer({ canvas, alpha: false, depth: false, antialias: false });
  const { material, time, depth, aspect } = createUnderwaterMaterial();
  const quad = new QuadMesh(material);
  const frameInterval = 1000 / 30;
  let frame = 0;
  let previousFrame = 0;
  let ready = false;
  let stopped = false;

  function updateDepth() {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    depth.value = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
  }

  function resize() {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    aspect.value = width / height;
    // This soft background does not need to render at the device's full pixel density.
    renderer.setPixelRatio(Math.min(0.85, Math.sqrt(1_000_000 / (width * height))));
    renderer.setSize(width, height, false);
    updateDepth();
  }

  function render(now: number) {
    frame = 0;
    const elapsed = now - previousFrame;
    if (!previousFrame || elapsed >= frameInterval - 1) {
      time.value += previousFrame ? Math.min(elapsed / 1000, 0.1) : 0;
      previousFrame = now;
      try {
        quad.render(renderer);
        if (!canvas.isConnected) {
          host.replaceChildren(canvas);
        }
      } catch {
        stop();
        return;
      }
    }
    frame = requestAnimationFrame(render);
  }

  function updateVisibility() {
    cancelAnimationFrame(frame);
    previousFrame = 0;
    if (ready && !stopped && !document.hidden) {
      frame = requestAnimationFrame(render);
    }
  }

  const observer = new ResizeObserver(resize);

  function stop() {
    if (stopped) {
      return;
    }
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener("visibilitychange", updateVisibility);
    window.removeEventListener("scroll", updateDepth);
    canvas.remove();
    material.dispose();
    void renderer.dispose().catch(() => {
      // Initialization may have already failed.
    });
  }

  renderer.onDeviceLost = stop;
  void renderer
    .init()
    .then(() => {
      if (stopped) {
        return;
      }
      ready = true;
      resize();
      observer.observe(host);
      observer.observe(document.body);
      window.addEventListener("scroll", updateDepth, { passive: true });
      document.addEventListener("visibilitychange", updateVisibility);
      updateVisibility();
    })
    .catch(stop);

  return stop;
}
