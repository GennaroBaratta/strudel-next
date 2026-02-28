import type {
  ExecutionEvent,
  ExecutionTarget,
  HydraRuntimeConfig,
  PlaybackStatus,
} from "../types";

export type StrudelRuntimeState = {
  status: PlaybackStatus;
  isReady: boolean;
  isPlaying: boolean;
  isPending: boolean;
  error: string | null;
  lastDocumentCode: string;
};

export type RunRequest = {
  code: string;
  target: ExecutionTarget;
  sync: boolean;
};

export type RuntimeInitializeOptions = {
  stageEl: HTMLElement | null;
  samplesUrl: string;
  hydraConfig: Required<HydraRuntimeConfig>;
};

export type StrudelRuntime = {
  initialize: (options: RuntimeInitializeOptions) => Promise<void>;
  dispose: () => Promise<void>;
  run: (request: RunRequest) => Promise<ExecutionEvent>;
  stop: () => void;
  clearError: () => void;
  getState: () => StrudelRuntimeState;
  subscribe: (listener: (state: StrudelRuntimeState) => void) => () => void;
};
