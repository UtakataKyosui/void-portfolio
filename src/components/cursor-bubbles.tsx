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
const GPU_BUFFER_USAGE_VERTEX = 0x20;
const GPU_BUFFER_USAGE_COPY_DST = 0x08;

const shader = `
struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) radius: f32,
  @location(2) opacity: f32,
}

@vertex
fn vertexMain(
  @builtin(vertex_index) vertexIndex: u32,
  @location(0) center: vec2f,
  @location(1) extent: vec2f,
  @location(2) radius: f32,
  @location(3) opacity: f32,
) -> VertexOutput {
  let corners = array<vec2f, 6>(
    vec2f(-1.0, -1.0),
    vec2f(1.0, -1.0),
    vec2f(-1.0, 1.0),
    vec2f(-1.0, 1.0),
    vec2f(1.0, -1.0),
    vec2f(1.0, 1.0),
  );
  let local = corners[vertexIndex];
  var output: VertexOutput;
  output.position = vec4f(center + local * extent, 0.0, 1.0);
  output.local = local;
  output.radius = radius;
  output.opacity = opacity;
  return output;
}

@fragment
fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
  let distance = length(input.local);
  let antialias = fwidth(distance);
  let rim = 1.0 - smoothstep(1.0 - antialias, 1.0 + antialias, distance);
  let fill = 1.0 - smoothstep(0.82, 0.94, distance);
  let highlightDistance = length(input.local - vec2f(-0.3, -0.3));
  let highlight = (1.0 - smoothstep(0.12, 0.2, highlightDistance)) * rim;
  let alpha = max(max(rim * 0.68, fill * 0.12), highlight) * input.opacity;
  let color = mix(vec3f(0.08, 0.55, 0.66), vec3f(0.8, 0.96, 1.0), highlight);
  return vec4f(color * alpha, alpha);
}
`;

export function CursorBubbles() {
  const gpuCanvasRef = useRef<HTMLCanvasElement>(null);
  const fallbackCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const gpuCanvas = gpuCanvasRef.current;
    const fallbackCanvas = fallbackCanvasRef.current;
    const fallbackContext = fallbackCanvas?.getContext("2d");
    if (!gpuCanvas || !fallbackCanvas || !fallbackContext) {
      return;
    }
    const activeGpuCanvas = gpuCanvas;
    const activeFallbackCanvas = fallbackCanvas;
    const activeFallbackContext = fallbackContext;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
    const gpu = navigator.gpu;
    let bubbles: Array<Bubble> = [];
    let frame = 0;
    let lastEmission = -Infinity;
    let width = 0;
    let height = 0;
    let pixelRatio = 1;
    let disposed = false;
    let gpuContext: GPUCanvasContext | null = null;
    let device: GPUDevice | null = null;
    let vertexBuffer: GPUBuffer | null = null;
    let pipeline: GPURenderPipeline | null = null;
    let gpuReady = false;
    let gpuInitialization: Promise<void> | null = null;
    let gpuFailed = false;
    const instances = new Float32Array(MAX_BUBBLES * 6);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      activeGpuCanvas.width = Math.max(1, Math.round(width * pixelRatio));
      activeGpuCanvas.height = Math.max(1, Math.round(height * pixelRatio));
      activeFallbackCanvas.width = Math.max(1, Math.round(width * pixelRatio));
      activeFallbackCanvas.height = Math.max(1, Math.round(height * pixelRatio));
      activeFallbackContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      if (gpuReady && gpuContext && device && gpu) {
        gpuContext.configure({
          device,
          format: gpu.getPreferredCanvasFormat(),
          alphaMode: "premultiplied",
        });
      }
    }

    function drawFallback(now: number) {
      activeFallbackContext.clearRect(0, 0, width, height);
      for (const bubble of bubbles) {
        const age = (now - bubble.start) / bubble.lifetime;
        const x = bubble.x + bubble.drift * age + Math.sin(age * Math.PI * 2) * bubble.radius * 0.4;
        const y = bubble.y - bubble.rise * age;
        const opacity = bubble.opacity * Math.min(age * 5, 1) * (1 - age);

        activeFallbackContext.beginPath();
        activeFallbackContext.arc(x, y, bubble.radius, 0, Math.PI * 2);
        activeFallbackContext.fillStyle = `rgba(87, 205, 225, ${opacity * 0.2})`;
        activeFallbackContext.fill();
        activeFallbackContext.strokeStyle = `rgba(21, 153, 183, ${opacity})`;
        activeFallbackContext.lineWidth = 1;
        activeFallbackContext.stroke();
        activeFallbackContext.beginPath();
        activeFallbackContext.arc(
          x - bubble.radius * 0.28,
          y - bubble.radius * 0.28,
          bubble.radius * 0.28,
          Math.PI,
          Math.PI * 1.65,
        );
        activeFallbackContext.strokeStyle = `rgba(255, 255, 255, ${opacity})`;
        activeFallbackContext.stroke();
      }
    }

    function drawGpu(now: number) {
      if (!device || !gpuContext || !vertexBuffer || !pipeline) {
        return;
      }
      for (let index = 0; index < bubbles.length; index += 1) {
        const bubble = bubbles[index];
        const age = (now - bubble.start) / bubble.lifetime;
        const x = bubble.x + bubble.drift * age + Math.sin(age * Math.PI * 2) * bubble.radius * 0.4;
        const y = bubble.y - bubble.rise * age;
        const offset = index * 6;
        instances[offset] = (x / width) * 2 - 1;
        instances[offset + 1] = 1 - (y / height) * 2;
        instances[offset + 2] = ((bubble.radius + 1) / width) * 2;
        instances[offset + 3] = ((bubble.radius + 1) / height) * 2;
        instances[offset + 4] = bubble.radius;
        instances[offset + 5] = bubble.opacity * Math.min(age * 5, 1) * (1 - age);
      }

      if (bubbles.length) {
        device.queue.writeBuffer(vertexBuffer, 0, instances, 0, bubbles.length * 6);
      }
      const encoder = device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: gpuContext.getCurrentTexture().createView(),
            clearValue: { r: 0, g: 0, b: 0, a: 0 },
            loadOp: "clear",
            storeOp: "store",
          },
        ],
      });
      pass.setPipeline(pipeline);
      pass.setVertexBuffer(0, vertexBuffer);
      pass.draw(6, bubbles.length);
      pass.end();
      device.queue.submit([encoder.finish()]);
    }

    function showFallback() {
      gpuFailed = true;
      gpuReady = false;
      activeGpuCanvas.style.display = "none";
      activeFallbackCanvas.style.display = "block";
      vertexBuffer?.destroy();
      vertexBuffer = null;
      gpuContext?.unconfigure();
      device?.destroy();
      device = null;
      gpuContext = null;
      pipeline = null;
      drawFallback(performance.now());
      if (bubbles.length && !frame) {
        frame = requestAnimationFrame(draw);
      }
    }

    function draw(now: number) {
      frame = 0;
      bubbles = bubbles.filter((bubble) => now - bubble.start < bubble.lifetime);
      try {
        if (gpuReady) {
          drawGpu(now);
        } else {
          drawFallback(now);
        }
      } catch {
        showFallback();
        return;
      }
      if (bubbles.length) {
        frame = requestAnimationFrame(draw);
      }
    }

    async function initializeGpu() {
      if (!gpu || !window.isSecureContext || gpuFailed || disposed) {
        return;
      }
      try {
        const adapter = await gpu.requestAdapter();
        if (!adapter || disposed) {
          if (!disposed) {
            gpuFailed = true;
          }
          return;
        }
        const nextDevice = await adapter.requestDevice();
        if (disposed) {
          nextDevice.destroy();
          return;
        }
        device = nextDevice;
        const context = activeGpuCanvas.getContext("webgpu");
        if (!context || !("configure" in context) || !("getCurrentTexture" in context)) {
          showFallback();
          return;
        }
        gpuContext = context;
        resize();
        const module = device.createShaderModule({ code: shader });
        const compilation = await module.getCompilationInfo();
        if (compilation.messages.some((message) => message.type === "error")) {
          throw new Error("WebGPU bubble shader compilation failed");
        }
        device.pushErrorScope("validation");
        pipeline = device.createRenderPipeline({
          layout: "auto",
          vertex: {
            module,
            entryPoint: "vertexMain",
            buffers: [
              {
                arrayStride: 24,
                stepMode: "instance",
                attributes: [
                  { shaderLocation: 0, offset: 0, format: "float32x2" },
                  { shaderLocation: 1, offset: 8, format: "float32x2" },
                  { shaderLocation: 2, offset: 16, format: "float32" },
                  { shaderLocation: 3, offset: 20, format: "float32" },
                ],
              },
            ],
          },
          fragment: {
            module,
            entryPoint: "fragmentMain",
            targets: [
              {
                format: gpu.getPreferredCanvasFormat(),
                blend: {
                  color: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
                  alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" },
                },
              },
            ],
          },
          primitive: { topology: "triangle-list" },
        });
        const pipelineError = await device.popErrorScope();
        if (pipelineError) {
          throw new Error(pipelineError.message);
        }
        const compilationAfterPipeline = await module.getCompilationInfo();
        if (compilationAfterPipeline.messages.some((message) => message.type === "error")) {
          throw new Error("WebGPU bubble pipeline compilation failed");
        }
        vertexBuffer = device.createBuffer({
          size: MAX_BUBBLES * 24,
          usage: GPU_BUFFER_USAGE_VERTEX | GPU_BUFFER_USAGE_COPY_DST,
        });
        gpuContext.configure({
          device,
          format: gpu.getPreferredCanvasFormat(),
          alphaMode: "premultiplied",
        });
        activeGpuCanvas.style.display = "block";
        activeFallbackCanvas.style.display = "none";
        gpuReady = true;
        drawGpu(performance.now());
        if (bubbles.length && !frame) {
          frame = requestAnimationFrame(draw);
        }
        const initializedDevice = device;
        void initializedDevice.lost.then((info) => {
          if (!disposed && info.reason !== "destroyed") {
            showFallback();
          }
        });
      } catch {
        if (!disposed) {
          showFallback();
        }
      }
    }

    function clear() {
      cancelAnimationFrame(frame);
      frame = 0;
      bubbles = [];
      lastEmission = -Infinity;
      activeFallbackContext.clearRect(0, 0, width, height);
      if (gpuReady) {
        try {
          drawGpu(performance.now());
        } catch {
          showFallback();
        }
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
      if (gpu && !gpuFailed && !gpuReady && !gpuInitialization) {
        gpuInitialization = initializeGpu();
      }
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
      disposed = true;
      clear();
      vertexBuffer?.destroy();
      device?.destroy();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      motion.removeEventListener("change", onPreferenceChange);
      pointer.removeEventListener("change", onPreferenceChange);
    };
  }, []);

  return (
    <>
      <canvas ref={gpuCanvasRef} className="cursor-bubbles cursor-bubbles-gpu" aria-hidden="true" />
      <canvas
        ref={fallbackCanvasRef}
        className="cursor-bubbles cursor-bubbles-fallback"
        aria-hidden="true"
      />
    </>
  );
}
