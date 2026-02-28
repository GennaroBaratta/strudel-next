"use client";

import { useStrudelEditor } from "./useStrudelEditor";

export function StrudelEditorError() {
  const { state, actions } = useStrudelEditor();

  if (!state.error) {
    return null;
  }

  return (
    <div
      style={{
        position: "fixed",
        top: "18px",
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        maxWidth: "min(720px, calc(100vw - 32px))",
        padding: "14px 16px",
        borderRadius: "16px",
        backgroundColor: "rgba(127, 29, 29, 0.92)",
        color: "#fef2f2",
        boxShadow: "0 18px 48px rgba(127, 29, 29, 0.24)",
        zIndex: 40,
      }}
    >
      <span
        style={{
          flex: 1,
          fontFamily: '"IBM Plex Sans", sans-serif',
          fontSize: "14px",
        }}
      >
        {state.error}
      </span>
      <button
        type="button"
        onClick={actions.clearError}
        style={{
          border: "none",
          borderRadius: "999px",
          padding: "8px 12px",
          backgroundColor: "rgba(255, 255, 255, 0.16)",
          color: "inherit",
          cursor: "pointer",
        }}
      >
        Dismiss
      </button>
    </div>
  );
}
