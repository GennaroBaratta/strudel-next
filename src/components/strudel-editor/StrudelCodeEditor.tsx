"use client";

import { useEffect, useRef, useState } from "react";

import { getLineTextAtOffset } from "./runtime/extractTargets";
import type { TextSelection } from "./types";
import { useStrudelEditor } from "./useStrudelEditor";

type EditorSelectionLike = {
  main: {
    from: number;
    to: number;
    head: number;
  };
};

type EditorStateLike = {
  doc: {
    toString: () => string;
    length: number;
  };
  selection: EditorSelectionLike;
};

type EditorUpdateLike = {
  docChanged: boolean;
  state: EditorStateLike;
};

type EditorViewLike = {
  state: EditorStateLike;
  dispatch: (spec: {
    changes?: {
      from: number;
      to: number;
      insert: string;
    };
  }) => void;
  focus: () => void;
  destroy: () => void;
};

function selectionFromState(
  selection: EditorSelectionLike,
): TextSelection | null {
  const { from, to } = selection.main;
  return from === to ? null : { start: from, end: to };
}

export function StrudelCodeEditor() {
  const { state, actions, meta } = useStrudelEditor();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorViewLike | null>(null);
  const stateRef = useRef(state);
  const actionsRef = useRef(actions);
  const textareaSelectionRef = useRef({
    start: 0,
    end: 0,
    head: 0,
  });
  const [fallback, setFallback] = useState(false);

  stateRef.current = state;
  actionsRef.current = actions;

  function syncTextareaSelection(target: HTMLTextAreaElement) {
    const start = target.selectionStart;
    const end = target.selectionEnd;

    textareaSelectionRef.current = {
      start,
      end,
      head: end,
    };

    actionsRef.current.setSelection(start === end ? null : { start, end });
  }

  useEffect(() => {
    meta.editorApiRef.current = {
      focus() {
        viewRef.current?.focus();
      },
      getSelection() {
        if (!viewRef.current) {
          return stateRef.current.selection;
        }

        return selectionFromState(viewRef.current.state.selection);
      },
      getCursorOffset() {
        return (
          viewRef.current?.state.selection.main.head ??
          textareaSelectionRef.current.head ??
          stateRef.current.selection?.end ??
          0
        );
      },
      getCurrentLine() {
        const offset =
          viewRef.current?.state.selection.main.head ??
          textareaSelectionRef.current.head ??
          stateRef.current.selection?.end ??
          0;
        return getLineTextAtOffset(stateRef.current.code, offset);
      },
    };

    return () => {
      meta.editorApiRef.current = null;
    };
  }, [meta.editorApiRef]);

  useEffect(() => {
    let cancelled = false;
    let removeKeydown: (() => void) | null = null;

    const mountEditor = async () => {
      if (!mountRef.current || viewRef.current) {
        return;
      }

      try {
        const { codemirrorSettings, initEditor } = await import(
          "@strudel/codemirror"
        );

        if (cancelled || !mountRef.current) {
          return;
        }

        codemirrorSettings.set({
          ...codemirrorSettings.get(),
          isAutoCompletionEnabled: true,
          isTooltipEnabled: true,
          isActiveLineHighlighted: true,
          isLineWrappingEnabled: true,
          fontSize: 16,
          fontFamily: '"IBM Plex Mono", monospace',
        });

        const view = initEditor({
          root: mountRef.current,
          initialCode: stateRef.current.code,
          onChange(update: EditorUpdateLike) {
            const nextCode = update.state.doc.toString();
            const nextSelection = selectionFromState(update.state.selection);

            if (update.docChanged && nextCode !== stateRef.current.code) {
              actionsRef.current.setCode(nextCode);
            }

            actionsRef.current.setSelection(nextSelection);
          },
          onEvaluate() {
            const currentSelection = selectionFromState(view.state.selection);

            if (currentSelection) {
              void actionsRef.current.runSelection();
              return;
            }

            void actionsRef.current.runLine();
          },
          onStop() {
            actionsRef.current.stop();
          },
        }) as EditorViewLike;

        viewRef.current = view;
        actionsRef.current.setSelection(
          selectionFromState(view.state.selection),
        );

        const onKeydown = (event: KeyboardEvent) => {
          if (
            (event.metaKey || event.ctrlKey) &&
            event.shiftKey &&
            event.key === "Enter"
          ) {
            event.preventDefault();
            event.stopPropagation();
            void actionsRef.current.runDocument({
              sync: stateRef.current.isPlaying,
            });
          }
        };

        mountRef.current.addEventListener("keydown", onKeydown);
        removeKeydown = () => {
          mountRef.current?.removeEventListener("keydown", onKeydown);
        };
      } catch (error) {
        console.warn("Falling back to textarea editor", error);
        setFallback(true);
      }
    };

    void mountEditor();

    return () => {
      cancelled = true;
      removeKeydown?.();
      viewRef.current?.destroy();
      viewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = viewRef.current;

    if (!view) {
      return;
    }

    const currentCode = view.state.doc.toString();

    if (currentCode === state.code) {
      return;
    }

    view.dispatch({
      changes: {
        from: 0,
        to: view.state.doc.length,
        insert: state.code,
      },
    });
  }, [state.code]);

  if (fallback) {
    return (
      <textarea
        value={state.code}
        onChange={(event) => {
          syncTextareaSelection(event.currentTarget);
          actionsRef.current.setCode(event.currentTarget.value);
        }}
        onSelect={(event) => {
          syncTextareaSelection(event.currentTarget);
        }}
        onClick={(event) => syncTextareaSelection(event.currentTarget)}
        onKeyUp={(event) => syncTextareaSelection(event.currentTarget)}
        onKeyDown={(event) => {
          if (
            (event.metaKey || event.ctrlKey) &&
            event.shiftKey &&
            event.key === "Enter"
          ) {
            event.preventDefault();
            event.stopPropagation();
            void actions.runDocument({ sync: state.isPlaying });
            return;
          }

          if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
            event.preventDefault();

            if (
              event.currentTarget.selectionStart !==
              event.currentTarget.selectionEnd
            ) {
              void actions.runSelection();
              return;
            }

            void actions.runLine();
          }
        }}
        spellCheck={false}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          padding: "28px 24px 96px",
          border: "none",
          outline: "none",
          resize: "none",
          background: "transparent",
          color: "#e2e8f0",
          fontFamily: '"IBM Plex Mono", monospace',
          fontSize: "16px",
          lineHeight: 1.5,
          zIndex: 1,
        }}
      />
    );
  }

  return (
    <div
      ref={mountRef}
      style={{
        position: "absolute",
        inset: 0,
        padding: "20px 16px 96px",
        zIndex: 1,
        color: "#e2e8f0",
        mixBlendMode: "difference",
      }}
    />
  );
}
