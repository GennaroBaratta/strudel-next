declare module '@strudel/draw' {
  export interface DrawContext {
    canvas: HTMLCanvasElement;
    ctx: CanvasRenderingContext2D | WebGLRenderingContext | WebGL2RenderingContext;
  }

  export interface GetDrawContextOptions {
    contextType?: 'webgl' | 'webgl2' | '2d';
    pixelRatio?: number;
    pixelated?: boolean;
  }

  export function getDrawContext(
    id?: string,
    options?: GetDrawContextOptions
  ): DrawContext;
}
