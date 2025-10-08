declare module 'hydra-synth' {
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
      extendTransforms?: any[];
      precision?: string;
      pb?: any;
    });
    
    hush(): void;
    setResolution(width: number, height: number): void;
  }
}

declare module '@strudel/hydra' {
  export function initHydra(options?: { canvas?: HTMLCanvasElement }): void;
  export function osc(freq?: number, sync?: number, offset?: number): any;
  export function noise(scale?: number, offset?: number): any;
  export function shape(sides?: number, radius?: number, smoothing?: number): any;
  export function gradient(speed?: number): any;
  export function src(input: any): any;
  export function solid(r?: number, g?: number, b?: number, a?: number): any;
  export function voronoi(scale?: number, speed?: number, blending?: number): any;
  // Add more Hydra functions as needed
}
