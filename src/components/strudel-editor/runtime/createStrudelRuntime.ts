import { createHydraBridge } from "./createHydraBridge";
import type {
  RunRequest,
  RuntimeInitializeOptions,
  StrudelRuntime,
  StrudelRuntimeState,
} from "./types";

type StrudelWebModule = {
  initStrudel: (options?: {
    prebake?: () => void;
  }) => Promise<unknown> | unknown;
  evaluate: (code: string, autoplay?: boolean) => Promise<unknown>;
  hush: () => void;
  samples: (url: string, options?: unknown) => unknown;
  evalScope?: (...modules: unknown[]) => Promise<unknown>;
};

const defaultState: StrudelRuntimeState = {
  status: "stopped",
  isReady: false,
  isPlaying: false,
  isPending: false,
  error: null,
  lastDocumentCode: "",
};

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unexpected Strudel runtime error";
}

export function createStrudelRuntime(): StrudelRuntime {
  const hydraBridge = createHydraBridge();
  const listeners = new Set<(state: StrudelRuntimeState) => void>();

  let state = defaultState;
  let initializing: Promise<void> | null = null;
  let initialized = false;
  let currentOptions: RuntimeInitializeOptions | null = null;
  let strudelWeb: StrudelWebModule | null = null;

  function publish(nextState: StrudelRuntimeState) {
    state = nextState;
    for (const listener of listeners) {
      listener(state);
    }
  }

  function setState(partial: Partial<StrudelRuntimeState>) {
    publish({ ...state, ...partial });
  }

  async function syncHydraScope(
    hydraModule: Record<string, unknown>,
    options: RuntimeInitializeOptions,
  ) {
    if (!strudelWeb?.evalScope) {
      return;
    }

    const initHydra = (
      initOptions?: Partial<RuntimeInitializeOptions["hydraConfig"]>,
    ) => {
      const mergedOptions = {
        ...options.hydraConfig,
        ...initOptions,
      };

      return hydraBridge
        .init(options.stageEl, mergedOptions)
        .then(async (instance) => {
          await syncHydraScope(hydraModule, {
            ...options,
            hydraConfig: mergedOptions,
          });
          return instance;
        });
    };

    const clearHydra = () => hydraBridge.clear();

    await strudelWeb.evalScope({
      ...hydraModule,
      ...hydraBridge.getScopeModule(),
      initHydra,
      clearHydra,
    });
  }

  async function initialize(options: RuntimeInitializeOptions) {
    if (initialized && currentOptions === options) {
      return;
    }

    if (initializing) {
      return initializing;
    }

    currentOptions = options;
    setState({
      status: "booting",
      isReady: false,
      isPending: false,
      error: null,
    });

    initializing = (async () => {
      try {
        const [webModule, hydraModule] = await Promise.all([
          import("@strudel/web"),
          import("@strudel/hydra"),
        ]);

        strudelWeb = webModule as StrudelWebModule;

        if (options.hydraConfig.enabled && options.stageEl) {
          await hydraBridge.init(options.stageEl, options.hydraConfig);
        }

        await strudelWeb.initStrudel({
          prebake: () => strudelWeb?.samples(options.samplesUrl),
        });

        await syncHydraScope(hydraModule as Record<string, unknown>, options);

        initialized = true;
        setState({
          status: "ready",
          isReady: true,
          isPlaying: false,
          isPending: false,
          error: null,
        });
      } catch (error) {
        initialized = false;
        setState({
          status: "error",
          isReady: false,
          isPlaying: false,
          isPending: false,
          error: getErrorMessage(error),
        });
        throw error;
      } finally {
        initializing = null;
      }
    })();

    return initializing;
  }

  async function run(request: RunRequest) {
    if (!strudelWeb || !initialized) {
      const error = "Strudel not loaded yet";
      setState({
        status: "error",
        error,
      });
      return {
        target: request.target,
        code: request.code,
        sync: request.sync,
        ok: false,
        error,
      };
    }

    const wasPlaying = state.isPlaying;
    const isSyncUpdate =
      request.target === "document" && request.sync && wasPlaying;

    setState({
      status: isSyncUpdate ? "updating" : "running",
      isPending: isSyncUpdate,
      error: null,
    });

    try {
      if (request.target === "document" && !isSyncUpdate) {
        strudelWeb?.hush();
      }

      await strudelWeb?.evaluate(request.code, true);

      setState({
        status: "running",
        isReady: true,
        isPlaying: true,
        isPending: false,
        error: null,
        lastDocumentCode:
          request.target === "document" ? request.code : state.lastDocumentCode,
      });

      return {
        target: request.target,
        code: request.code,
        sync: request.sync,
        ok: true,
      };
    } catch (error) {
      const message = getErrorMessage(error);
      setState({
        status: "error",
        isReady: true,
        isPlaying: wasPlaying,
        isPending: false,
        error: message,
      });

      return {
        target: request.target,
        code: request.code,
        sync: request.sync,
        ok: false,
        error: message,
      };
    }
  }

  function stop() {
    strudelWeb?.hush();
    setState({
      status: "stopped",
      isPlaying: false,
      isPending: false,
    });
  }

  function clearError() {
    setState({
      error: null,
      status: state.isPlaying ? "running" : state.isReady ? "ready" : "stopped",
    });
  }

  async function dispose() {
    strudelWeb?.hush();
    hydraBridge.clear();
    strudelWeb = null;
    initialized = false;
    currentOptions = null;
    publish(defaultState);
  }

  return {
    initialize,
    dispose,
    run,
    stop,
    clearError,
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      listener(state);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
