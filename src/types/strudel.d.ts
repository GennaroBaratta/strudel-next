declare module '@strudel/core' {
  export const evaluate: (code: string, options?: any) => Promise<any>;
  export const repl: any;
  export const Pattern: any;
  export const controls: any;
  export const logger: any;
  export * from '@strudel/core';
}

declare module '@strudel/webaudio' {
  export const initAudioOnFirstClick: () => Promise<void>;
  export const getAudioContext: () => AudioContext;
  export const scheduler: any;
  export const webaudioOutput: any;
  export const getWebAudioOutput: () => any;
  export * from '@strudel/webaudio';
}

declare module '@strudel/web' {
  export const initStrudel: (options?: {
    prebake?: () => void;
    [key: string]: any;
  }) => void;
  export const evaluate: (code: string) => Promise<any>;
  export const hush: () => void;
  export const samples: (url: string, options?: any) => any;
  export const note: any;
  export const sound: any;
  export const s: any;
  export * from '@strudel/web';
}

declare module '@strudel/repl' {
  export const repl: any;
  export const evaluate: (code: string) => Promise<any>;
  export const initAudioOnFirstClick: () => Promise<void>;
  export * from '@strudel/repl';
}
