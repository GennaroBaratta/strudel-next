"use client";

import { useStrudelEditor } from "./useStrudelEditor";

export function StrudelEditorControls() {
  const { state, actions } = useStrudelEditor();

  const label = state.isPending
    ? "Updating"
    : !state.isPlaying
      ? "Play"
      : state.code !== state.lastDocumentCode
        ? "Update"
        : "Stop";

  const backgroundColor = state.isPending
    ? "#0f766e"
    : !state.isPlaying
      ? "#10b981"
      : state.code !== state.lastDocumentCode
        ? "#f59e0b"
        : "#ef4444";

  return (
    <button
      type="button"
      onClick={() => void actions.togglePlayback()}
      disabled={!state.isReady || state.isPending}
      style={{
        position: "fixed",
        right: "20px",
        bottom: "20px",
        minWidth: "88px",
        height: "56px",
        padding: "0 18px",
        border: "none",
        borderRadius: "999px",
        backgroundColor,
        color: "#f8fafc",
        fontFamily: '"IBM Plex Sans", sans-serif',
        fontSize: "14px",
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        cursor: state.isReady && !state.isPending ? "pointer" : "not-allowed",
        boxShadow: "0 18px 36px rgba(2, 6, 23, 0.35)",
        opacity: state.isReady ? 1 : 0.65,
        zIndex: 30,
      }}
    >
      {label}
    </button>
  );
}
