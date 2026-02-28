"use client";

import { useStrudelEditor } from "./useStrudelEditor";

export function StrudelEditorStatus() {
  const { state } = useStrudelEditor();

  const detail = state.activeTarget ? ` ${state.activeTarget}` : "";

  return (
    <div
      style={{
        position: "fixed",
        top: "18px",
        left: "18px",
        padding: "10px 14px",
        borderRadius: "999px",
        backgroundColor: "rgba(15, 23, 42, 0.72)",
        border: "1px solid rgba(148, 163, 184, 0.2)",
        color: "#cbd5e1",
        fontFamily: '"IBM Plex Sans", sans-serif',
        fontSize: "12px",
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        backdropFilter: "blur(12px)",
        zIndex: 25,
      }}
    >
      {state.status}
      {detail}
    </div>
  );
}
