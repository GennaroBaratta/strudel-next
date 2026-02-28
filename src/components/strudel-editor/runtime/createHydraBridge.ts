import type { HydraRuntimeConfig } from "../types";

type HydraSource = {
  clear?: () => void;
  init?: (options: { src: CanvasImageSource }) => void;
};

type HydraSynth = Record<string, unknown> &
  Partial<Record<(typeof HYDRA_SOURCE_KEYS)[number], HydraSource | undefined>>;

type HydraInstance = {
  hush?: () => void;
  setResolution?: (width: number, height: number) => void;
  synth?: HydraSynth;
  tick?: (delta: number) => void;
};

type HydraBridge = {
  init: (
    stageEl: HTMLElement | null,
    config: Required<HydraRuntimeConfig>,
  ) => Promise<HydraInstance | null>;
  clear: () => void;
  getInstance: () => HydraInstance | null;
  getScopeModule: () => Record<string, unknown>;
};

const HYDRA_SOURCE_KEYS = ["s0", "s1", "s2", "s3"] as const;
let hydraCanvasId = 0;

export function createHydraBridge(): HydraBridge {
  hydraCanvasId += 1;
  const canvasId = `strudel-hydra-${hydraCanvasId}`;
  let hydra: HydraInstance | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let stageEl: HTMLElement | null = null;
  let resizeObserver: ResizeObserver | null = null;
  let cleanupResize: (() => void) | null = null;
  let animationFrameId = 0;
  let lastFrameTime = 0;
  let config: Required<HydraRuntimeConfig> | null = null;

  function isSameHydraConfig(
    currentConfig: Required<HydraRuntimeConfig> | null,
    nextConfig: Required<HydraRuntimeConfig>,
  ) {
    return (
      currentConfig?.enabled === nextConfig.enabled &&
      currentConfig.makeGlobal === nextConfig.makeGlobal &&
      currentConfig.feedStrudel === nextConfig.feedStrudel &&
      currentConfig.detectAudio === nextConfig.detectAudio &&
      currentConfig.pixelRatio === nextConfig.pixelRatio &&
      currentConfig.pixelated === nextConfig.pixelated &&
      currentConfig.contextType === nextConfig.contextType
    );
  }

  function applyCanvasStyles() {
    if (!canvas) {
      return;
    }

    canvas.style.position = "absolute";
    canvas.style.inset = "0";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.pointerEvents = "none";
    canvas.style.zIndex = "0";
    canvas.style.backgroundColor = "#020617";
    canvas.style.display = "block";
    canvas.style.imageRendering = config?.pixelated ? "pixelated" : "auto";
  }

  function syncCanvasSize() {
    if (!canvas || !stageEl || !config) {
      return;
    }

    const pixelRatio = config.pixelRatio || window.devicePixelRatio || 1;
    const width = Math.max(1, Math.floor(stageEl.clientWidth * pixelRatio));
    const height = Math.max(1, Math.floor(stageEl.clientHeight * pixelRatio));

    if (canvas.width !== width) {
      canvas.width = width;
    }

    if (canvas.height !== height) {
      canvas.height = height;
    }

    hydra?.setResolution?.(width, height);
  }

  function startResizeTracking() {
    cleanupResize?.();

    if (!stageEl) {
      return;
    }

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        syncCanvasSize();
      });
      resizeObserver.observe(stageEl);
      cleanupResize = () => {
        resizeObserver?.disconnect();
        resizeObserver = null;
      };
      return;
    }

    const onResize = () => {
      syncCanvasSize();
    };

    window.addEventListener("resize", onResize);
    cleanupResize = () => {
      window.removeEventListener("resize", onResize);
    };
  }

  function stopAnimationLoop() {
    if (animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = 0;
    }

    lastFrameTime = 0;
  }

  function startAnimationLoop() {
    stopAnimationLoop();

    const frame = (now: number) => {
      const delta = lastFrameTime === 0 ? 1000 / 60 : now - lastFrameTime;
      lastFrameTime = now;
      hydra?.tick?.(Number.isFinite(delta) ? delta : 1000 / 60);
      animationFrameId = requestAnimationFrame(frame);
    };

    animationFrameId = requestAnimationFrame(frame);
  }

  function applyFeedStrudelSource() {
    if (!hydra?.synth) {
      return;
    }

    if (config?.feedStrudel && canvas) {
      hydra.synth.s0?.init?.({ src: canvas });
      return;
    }

    hydra.synth.s0?.clear?.();
  }

  function clearWebGlContext() {
    if (!canvas || !config || config.contextType === "2d") {
      return;
    }

    const gl =
      canvas.getContext("webgl2", { preserveDrawingBuffer: false }) ||
      canvas.getContext("webgl", { preserveDrawingBuffer: false });

    if (!gl) {
      return;
    }

    const loseContext = gl.getExtension("WEBGL_lose_context");
    loseContext?.loseContext();
  }

  function clear() {
    hydra?.hush?.();

    if (hydra?.synth) {
      for (const key of HYDRA_SOURCE_KEYS) {
        hydra.synth[key]?.clear?.();
      }
    }

    cleanupResize?.();
    cleanupResize = null;
    resizeObserver = null;
    stopAnimationLoop();
    clearWebGlContext();

    canvas?.remove();
    canvas = null;
    stageEl = null;
    hydra = null;
    config = null;
  }

  async function init(
    nextStageEl: HTMLElement | null,
    nextConfig: Required<HydraRuntimeConfig>,
  ) {
    if (!nextConfig.enabled || !nextStageEl) {
      clear();
      return null;
    }

    if (
      hydra &&
      canvas &&
      stageEl === nextStageEl &&
      isSameHydraConfig(config, nextConfig)
    ) {
      config = nextConfig;
      applyCanvasStyles();
      syncCanvasSize();
      applyFeedStrudelSource();
      return hydra;
    }

    clear();

    stageEl = nextStageEl;
    config = nextConfig;

    const [{ getDrawContext }, { default: Hydra }] = await Promise.all([
      import("@strudel/draw"),
      import("hydra-synth"),
    ]);
    const context = getDrawContext(canvasId, {
      contextType: nextConfig.contextType,
      pixelRatio: nextConfig.pixelRatio,
      pixelated: nextConfig.pixelated,
    });

    if (!context) {
      throw new Error("Failed to create Hydra draw context");
    }

    canvas = context.canvas as HTMLCanvasElement;
    canvas.dataset.strudelHydraCanvas = "true";
    applyCanvasStyles();

    if (canvas.parentElement !== stageEl) {
      stageEl.prepend(canvas);
    }

    syncCanvasSize();
    startResizeTracking();

    hydra = new Hydra({
      canvas,
      autoLoop: false,
      detectAudio: nextConfig.detectAudio,
      makeGlobal: false,
    }) as HydraInstance;

    applyFeedStrudelSource();
    syncCanvasSize();
    startAnimationLoop();
    return hydra;
  }

  return {
    init,
    clear,
    getInstance: () => hydra,
    getScopeModule: () => ({ ...(hydra?.synth ?? {}) }),
  };
}
