"use client";

import { startTransition, useEffect, useRef, useState } from "react";

import { StrudelEditorContext } from "./context";
import { createStrudelRuntime } from "./runtime/createStrudelRuntime";
import {
  getLineTextAtOffset,
  getSelectionHead,
  getSelectionText,
  hasRunnableCode,
  normalizeSelection,
} from "./runtime/extractTargets";
import type { StrudelRuntimeState } from "./runtime/types";
import type {
  ExecutionTarget,
  HydraRuntimeConfig,
  StrudelCodeEditorApi,
  StrudelEditorContextValue,
  StrudelEditorProviderProps,
  StrudelEditorState,
  TextSelection,
} from "./types";

const defaultRuntimeState: StrudelRuntimeState = {
  status: "stopped",
  isReady: false,
  isPlaying: false,
  isPending: false,
  error: null,
  lastDocumentCode: "",
};

const defaultHydraConfig: Required<HydraRuntimeConfig> = {
  enabled: true,
  makeGlobal: true,
  feedStrudel: false,
  detectAudio: false,
  pixelRatio: 1,
  pixelated: true,
  contextType: "webgl",
};

let activeProviderCount = 0;

function normalizeHydraConfig(
  config: HydraRuntimeConfig | undefined,
): Required<HydraRuntimeConfig> {
  return {
    ...defaultHydraConfig,
    ...config,
    pixelRatio:
      config?.pixelRatio ??
      (typeof window === "undefined" ? 1 : window.devicePixelRatio || 1),
  };
}

export function StrudelEditorProvider({
  children,
  initialCode = 'sound("bd sd hh cp")',
  samplesUrl = "github:tidalcycles/dirt-samples",
  hydra,
  onStateChange,
  onExecution,
}: StrudelEditorProviderProps) {
  const runtimeRef = useRef(createStrudelRuntime());
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const editorApiRef = useRef<StrudelCodeEditorApi | null>(null);
  const hydraConfigRef = useRef(normalizeHydraConfig(hydra));
  const samplesUrlRef = useRef(samplesUrl);

  const [code, setCode] = useState(initialCode);
  const [selection, setSelection] = useState<TextSelection | null>(null);
  const [activeTarget, setActiveTarget] = useState<ExecutionTarget | null>(
    null,
  );
  const [runtimeState, setRuntimeState] = useState(defaultRuntimeState);

  useEffect(() => {
    activeProviderCount += 1;

    if (process.env.NODE_ENV !== "production" && activeProviderCount > 1) {
      console.warn(
        "Multiple StrudelEditorProvider instances are mounted; the Strudel runtime behaves like a singleton.",
      );
    }

    return () => {
      activeProviderCount -= 1;
    };
  }, []);

  useEffect(() => {
    return runtimeRef.current.subscribe((nextState) => {
      startTransition(() => {
        setRuntimeState(nextState);
      });
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let frameId = 0;

    const initialize = async () => {
      const stageEl = stageRef.current;

      if (!stageEl) {
        frameId = window.requestAnimationFrame(() => {
          void initialize();
        });
        return;
      }

      try {
        await runtimeRef.current.initialize({
          stageEl,
          samplesUrl: samplesUrlRef.current,
          hydraConfig: hydraConfigRef.current,
        });
      } catch (error) {
        if (!cancelled) {
          console.error("Failed to initialize Strudel editor runtime", error);
        }
      }
    };

    void initialize();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      void runtimeRef.current.dispose();
    };
  }, []);

  function getSelectionFromEditor() {
    return normalizeSelection(
      editorApiRef.current?.getSelection() ?? selection,
    );
  }

  function getCursorOffset() {
    if (editorApiRef.current) {
      return editorApiRef.current.getCursorOffset();
    }

    return getSelectionHead(selection);
  }

  async function executeTarget(target: ExecutionTarget, sync = false) {
    let snippet = "";

    if (target === "document") {
      snippet = code;
    } else if (target === "selection") {
      snippet = getSelectionText(code, getSelectionFromEditor());
    } else {
      snippet = getLineTextAtOffset(code, getCursorOffset());
    }

    if (!hasRunnableCode(snippet)) {
      return;
    }

    setActiveTarget(target);

    const result = await runtimeRef.current.run({
      code: snippet,
      target,
      sync,
    });

    onExecution?.(result);
  }

  const state: StrudelEditorState = {
    code,
    selection,
    activeTarget,
    ...runtimeState,
  };

  useEffect(() => {
    onStateChange?.({
      code,
      selection,
      activeTarget,
      status: runtimeState.status,
      isReady: runtimeState.isReady,
      isPlaying: runtimeState.isPlaying,
      isPending: runtimeState.isPending,
      error: runtimeState.error,
      lastDocumentCode: runtimeState.lastDocumentCode,
    });
  }, [
    activeTarget,
    code,
    onStateChange,
    runtimeState.error,
    runtimeState.isPending,
    runtimeState.isPlaying,
    runtimeState.isReady,
    runtimeState.lastDocumentCode,
    runtimeState.status,
    selection,
  ]);

  const contextValue: StrudelEditorContextValue = {
    state,
    actions: {
      setCode(nextCode) {
        setCode(nextCode);
      },
      setSelection(nextSelection) {
        setSelection(normalizeSelection(nextSelection));
      },
      async runDocument(options) {
        await executeTarget("document", Boolean(options?.sync));
      },
      async runSelection() {
        await executeTarget("selection");
      },
      async runLine() {
        await executeTarget("line");
      },
      async togglePlayback() {
        if (runtimeState.isPlaying && code === runtimeState.lastDocumentCode) {
          runtimeRef.current.stop();
          return;
        }

        await executeTarget(
          "document",
          runtimeState.isPlaying && code !== runtimeState.lastDocumentCode,
        );
      },
      stop() {
        runtimeRef.current.stop();
      },
      clearError() {
        runtimeRef.current.clearError();
      },
    },
    meta: {
      rootRef,
      stageRef,
      editorApiRef,
    },
  };

  return (
    <StrudelEditorContext value={contextValue}>{children}</StrudelEditorContext>
  );
}
