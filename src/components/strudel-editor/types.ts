"use client";

import type { HTMLAttributes, ReactNode, RefObject } from "react";

export type ExecutionTarget = "document" | "selection" | "line";

export type PlaybackStatus =
  | "booting"
  | "ready"
  | "running"
  | "updating"
  | "stopped"
  | "error";

export type TextSelection = {
  start: number;
  end: number;
};

export type ExecutionEvent = {
  target: ExecutionTarget;
  code: string;
  sync: boolean;
  ok: boolean;
  error?: string;
};

export type HydraRuntimeConfig = {
  enabled?: boolean;
  makeGlobal?: boolean;
  feedStrudel?: boolean;
  detectAudio?: boolean;
  pixelRatio?: number;
  pixelated?: boolean;
  contextType?: "webgl" | "webgl2" | "2d";
};

export type StrudelCodeEditorApi = {
  focus: () => void;
  getSelection: () => TextSelection | null;
  getCursorOffset: () => number;
  getCurrentLine: () => string;
};

export type StrudelEditorState = {
  code: string;
  status: PlaybackStatus;
  isReady: boolean;
  isPlaying: boolean;
  isPending: boolean;
  error: string | null;
  lastDocumentCode: string;
  activeTarget: ExecutionTarget | null;
  selection: TextSelection | null;
};

export type StrudelEditorActions = {
  setCode: (code: string) => void;
  setSelection: (selection: TextSelection | null) => void;
  runDocument: (options?: { sync?: boolean }) => Promise<void>;
  runSelection: () => Promise<void>;
  runLine: () => Promise<void>;
  togglePlayback: () => Promise<void>;
  stop: () => void;
  clearError: () => void;
};

export type StrudelEditorMeta = {
  rootRef: RefObject<HTMLDivElement | null>;
  stageRef: RefObject<HTMLDivElement | null>;
  editorApiRef: RefObject<StrudelCodeEditorApi | null>;
};

export type StrudelEditorContextValue = {
  state: StrudelEditorState;
  actions: StrudelEditorActions;
  meta: StrudelEditorMeta;
};

export type StrudelEditorProviderProps = {
  initialCode?: string;
  samplesUrl?: string;
  hydra?: HydraRuntimeConfig;
  onStateChange?: (state: StrudelEditorState) => void;
  onExecution?: (event: ExecutionEvent) => void;
  children: ReactNode;
};

export type StrudelEditorRootProps = HTMLAttributes<HTMLDivElement>;
