"use client";

import { useEffect } from "react";

import { useStrudelEditor } from "./useStrudelEditor";

export function StrudelEditorShortcutScope() {
  const { actions, meta, state } = useStrudelEditor();

  useEffect(() => {
    const onKeydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) {
        return;
      }

      const root = meta.rootRef.current;
      const target = event.target;

      if (!(target instanceof Node) || !root?.contains(target)) {
        return;
      }

      if (
        (event.metaKey || event.ctrlKey) &&
        event.shiftKey &&
        event.key === "Enter"
      ) {
        event.preventDefault();
        void actions.runDocument({ sync: state.isPlaying });
        return;
      }

      if ((event.metaKey || event.ctrlKey) && event.key === ".") {
        event.preventDefault();
        actions.stop();
      }
    };

    window.addEventListener("keydown", onKeydown);
    return () => {
      window.removeEventListener("keydown", onKeydown);
    };
  }, [actions, meta.rootRef, state.isPlaying]);

  return null;
}
