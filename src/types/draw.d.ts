declare module "@strudel/draw" {
  export interface GetDrawContextOptions {
    contextType?: "webgl" | "webgl2" | "2d";
    pixelRatio?: number;
    pixelated?: boolean;
  }

  export function getDrawContext(
    id?: string,
    options?: GetDrawContextOptions,
  ):
    | CanvasRenderingContext2D
    | WebGLRenderingContext
    | WebGL2RenderingContext
    | null;
}
