declare module "@strudel/core" {
  export const evaluate: (code: string, options?: unknown) => Promise<unknown>;
  export const repl: unknown;
  export const Pattern: unknown;
  export const controls: Record<string, unknown>;
  export const logger: (...args: unknown[]) => void;
  export const evalScope: (...modules: unknown[]) => Promise<unknown>;
  export * from "@strudel/core";
}

declare module "@strudel/webaudio" {
  export const initAudioOnFirstClick: () => Promise<void>;
  export const getAudioContext: () => AudioContext;
  export const scheduler: unknown;
  export const webaudioOutput: unknown;
  export const getWebAudioOutput: () => unknown;
  export * from "@strudel/webaudio";
}

declare module "@strudel/web" {
  export const initStrudel: (options?: {
    prebake?: () => void;
    [key: string]: unknown;
  }) => Promise<unknown> | unknown;
  export const evaluate: (code: string, autoplay?: boolean) => Promise<unknown>;
  export const hush: () => void;
  export const samples: (url: string, options?: unknown) => unknown;
  export const note: unknown;
  export const sound: unknown;
  export const s: unknown;
  export const evalScope: (...modules: unknown[]) => Promise<unknown>;
  export * from "@strudel/web";
}

declare module "@strudel/repl" {
  export const repl: unknown;
  export const evaluate: (code: string) => Promise<unknown>;
  export const initAudioOnFirstClick: () => Promise<void>;
  export * from "@strudel/repl";
}
