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
const GPU_BUBBLE_TEXTURE_USAGE = 0x16; // COPY_DST | TEXTURE_BINDING | RENDER_ATTACHMENT
const SPRITE_SIZE = 64;
const SPRITE_RADIUS = SPRITE_SIZE / 2 - 1;
const SPRITE_SCALE = SPRITE_SIZE / (SPRITE_RADIUS * 2);

/** .ocean-bubble の透明な中心、水色の縁、左上の反射を両方の描画で使う。 */
function createBubbleSprite() {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = SPRITE_SIZE;
  const context = sprite.getContext("2d");
  if (!context) {
    return null;
  }

  context.translate(SPRITE_SIZE / 2, SPRITE_SIZE / 2);
  context.scale(SPRITE_RADIUS, SPRITE_RADIUS);
  context.beginPath();
  context.arc(0, 0, 1, 0, Math.PI * 2);
  context.clip();

  const rim = context.createRadialGradient(0.04, -0.08, 0, 0.04, -0.08, Math.hypot(1.04, 1.08));
  rim.addColorStop(0.5, "#94edff00");
  rim.addColorStop(0.61, "#94edff30");
  rim.addColorStop(0.68, "#c4ffff88");
  rim.addColorStop(0.71, "#c4ffff00");
  context.fillStyle = rim;
  context.fillRect(-1, -1, 2, 2);

  const upperRim = context.createRadialGradient(0.07, 0.12, 0.8, 0.07, 0.12, 1.13);
  upperRim.addColorStop(0, "#c6ffff00");
  upperRim.addColorStop(1, "#c6ffff66");
  context.fillStyle = upperRim;
  context.fillRect(-1, -1, 2, 2);

  const lowerRim = context.createRadialGradient(-0.07, -0.12, 0.76, -0.07, -0.12, 1.13);
  lowerRim.addColorStop(0, "#40dcff00");
  lowerRim.addColorStop(1, "#40dcff55");
  context.fillStyle = lowerRim;
  context.fillRect(-1, -1, 2, 2);

  context.translate(-0.4, -0.56);
  context.scale(0.24, 0.16);
  const reflection = context.createRadialGradient(0, 0, 0, 0, 0, 1);
  reflection.addColorStop(0, "#fff");
  reflection.addColorStop(1, "#ffffff00");
  context.fillStyle = reflection;
  context.fillRect(-1, -1, 2, 2);

  return sprite;
}

const shader = `
@group(0) @binding(0) var bubbleSampler: sampler;
@group(0) @binding(1) var bubbleTexture: texture_2d<f32>;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
  @location(1) opacity: f32,
}

@vertex
fn vertexMain(
  @builtin(vertex_index) vertexIndex: u32,
  @location(0) center: vec2f,
  @location(1) extent: vec2f,
  @location(2) opacity: f32,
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
  output.uv = local * vec2f(0.5, -0.5) + vec2f(0.5);
  output.opacity = opacity;
  return output;
}

@fragment
fn fragmentMain(input: VertexOutput) -> @location(0) vec4f {
  return textureSample(bubbleTexture, bubbleSampler, input.uv) * input.opacity;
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
    const sprite = createBubbleSprite();
    if (!sprite) {
      return;
    }
    const bubbleSprite = sprite;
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
    let bubbleTexture: GPUTexture | null = null;
    let bubbleBindGroup: GPUBindGroup | null = null;
    let pipeline: GPURenderPipeline | null = null;
    let gpuReady = false;
    let gpuInitialization: Promise<void> | null = null;
    let gpuFailed = false;
    const instances = new Float32Array(MAX_BUBBLES * 5);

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
        const extent = bubble.radius * SPRITE_SCALE;
        activeFallbackContext.globalAlpha = bubble.opacity * Math.min(age * 5, 1) * (1 - age);
        activeFallbackContext.drawImage(bubbleSprite, x - extent, y - extent, extent * 2, extent * 2);
      }
      activeFallbackContext.globalAlpha = 1;
    }

    function drawGpu(now: number) {
      if (!device || !gpuContext || !vertexBuffer || !pipeline || !bubbleBindGroup) {
        return;
      }
      for (let index = 0; index < bubbles.length; index += 1) {
        const bubble = bubbles[index];
        const age = (now - bubble.start) / bubble.lifetime;
        const x = bubble.x + bubble.drift * age + Math.sin(age * Math.PI * 2) * bubble.radius * 0.4;
        const y = bubble.y - bubble.rise * age;
        const extent = bubble.radius * SPRITE_SCALE;
        const offset = index * 5;
        instances[offset] = (x / width) * 2 - 1;
        instances[offset + 1] = 1 - (y / height) * 2;
        instances[offset + 2] = (extent / width) * 2;
        instances[offset + 3] = (extent / height) * 2;
        instances[offset + 4] = bubble.opacity * Math.min(age * 5, 1) * (1 - age);
      }

      if (bubbles.length) {
        device.queue.writeBuffer(vertexBuffer, 0, instances, 0, bubbles.length * 5);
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
      if (bubbles.length) {
        pass.setPipeline(pipeline);
        pass.setBindGroup(0, bubbleBindGroup);
        pass.setVertexBuffer(0, vertexBuffer);
        pass.draw(6, bubbles.length);
      }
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
      bubbleTexture?.destroy();
      bubbleTexture = null;
      bubbleBindGroup = null;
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
        if (disposed) {
          return;
        }
        if (compilation.messages.some((message) => message.type === "error")) {
          throw new Error("WebGPU bubble shader compilation failed");
        }
        const instanceStride = 5 * Float32Array.BYTES_PER_ELEMENT;
        device.pushErrorScope("validation");
        pipeline = device.createRenderPipeline({
          layout: "auto",
          vertex: {
            module,
            entryPoint: "vertexMain",
            buffers: [
              {
                arrayStride: instanceStride,
                stepMode: "instance",
                attributes: [
                  { shaderLocation: 0, offset: 0, format: "float32x2" },
                  { shaderLocation: 1, offset: 8, format: "float32x2" },
                  { shaderLocation: 2, offset: 16, format: "float32" },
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
        const textureSize = [bubbleSprite.width, bubbleSprite.height];
        bubbleTexture = device.createTexture({
          size: textureSize,
          format: "rgba8unorm",
          usage: GPU_BUBBLE_TEXTURE_USAGE,
        });
        device.queue.copyExternalImageToTexture(
          { source: bubbleSprite },
          { texture: bubbleTexture, premultipliedAlpha: true },
          textureSize,
        );
        bubbleBindGroup = device.createBindGroup({
          layout: pipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: device.createSampler({ magFilter: "linear", minFilter: "linear" }) },
            { binding: 1, resource: bubbleTexture.createView() },
          ],
        });
        const pipelineError = await device.popErrorScope();
        if (pipelineError) {
          throw new Error(pipelineError.message);
        }
        const compilationAfterPipeline = await module.getCompilationInfo();
        if (disposed) {
          return;
        }
        if (compilationAfterPipeline.messages.some((message) => message.type === "error")) {
          throw new Error("WebGPU bubble pipeline compilation failed");
        }
        vertexBuffer = device.createBuffer({
          size: MAX_BUBBLES * instanceStride,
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
        opacity: 0.65 + Math.random() * 0.3,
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
      bubbleTexture?.destroy();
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
