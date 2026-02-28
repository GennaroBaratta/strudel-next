declare module "hydra-synth" {
  export default class Hydra {
    constructor(options?: {
      canvas?: HTMLCanvasElement;
      width?: number;
      height?: number;
      autoLoop?: boolean;
      makeGlobal?: boolean;
      detectAudio?: boolean;
      enableStreamCapture?: boolean;
      numSources?: number;
      numOutputs?: number;
      extendTransforms?: unknown[];
      precision?: string;
      pb?: unknown;
    });

    hush(): void;
    setResolution(width: number, height: number): void;
    synth?: Record<
      string,
      | {
          clear?: () => void;
          init?: (options: { src: CanvasImageSource }) => void;
        }
      | undefined
    >;
  }
}

declare module "@strudel/hydra" {
  export interface InitHydraOptions {
    canvas?: HTMLCanvasElement;
    src?: string;
    feedStrudel?: boolean;
    contextType?: "2d" | "webgl" | "webgl2";
    pixelRatio?: number;
    pixelated?: boolean;
    detectAudio?: boolean;
    makeGlobal?: boolean;
    [key: string]: unknown;
  }

  export function initHydra(options?: InitHydraOptions): Promise<unknown>;
  export function clearHydra(): void;
  export function osc(freq?: number, sync?: number, offset?: number): unknown;
  export function noise(scale?: number, offset?: number): unknown;
  export function shape(
    sides?: number,
    radius?: number,
    smoothing?: number,
  ): unknown;
  export function gradient(speed?: number): unknown;
  export function src(input: unknown): unknown;
  export function solid(
    r?: number,
    g?: number,
    b?: number,
    a?: number,
  ): unknown;
  export function voronoi(
    scale?: number,
    speed?: number,
    blending?: number,
  ): unknown;
}
