declare module "@strudel/codemirror" {
  export interface CodeMirrorSelection {
    main: {
      from: number;
      to: number;
      head: number;
    };
  }

  export interface CodeMirrorState {
    doc: {
      toString(): string;
      length: number;
    };
    selection: CodeMirrorSelection;
  }

  export interface CodeMirrorUpdate {
    docChanged: boolean;
    state: CodeMirrorState;
  }

  export interface CodeMirrorView {
    state: CodeMirrorState;
    focus(): void;
    destroy(): void;
    dispatch(spec: {
      changes?: {
        from: number;
        to: number;
        insert: string;
      };
    }): void;
  }

  export const codemirrorSettings: {
    get(): Record<string, unknown>;
    set(value: Record<string, unknown>): void;
  };

  export function initEditor(options: {
    initialCode?: string;
    onChange?: (update: CodeMirrorUpdate) => void;
    onEvaluate?: () => void;
    onStop?: () => void;
    root: HTMLElement;
    mondo?: boolean;
  }): CodeMirrorView;
}
