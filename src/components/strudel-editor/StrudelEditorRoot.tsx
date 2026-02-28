"use client";

import type { CSSProperties } from "react";

import type { StrudelEditorRootProps } from "./types";
import { useStrudelEditor } from "./useStrudelEditor";

const baseStyle: CSSProperties = {
  position: "relative",
  width: "100vw",
  minHeight: "100vh",
  overflow: "hidden",
  background:
    "radial-gradient(circle at top left, rgba(34, 211, 238, 0.12), transparent 35%), radial-gradient(circle at bottom right, rgba(249, 115, 22, 0.14), transparent 32%), #020617",
};

export function StrudelEditorRoot({
  children,
  style,
  ...props
}: StrudelEditorRootProps) {
  const { meta } = useStrudelEditor();

  return (
    <div ref={meta.rootRef} style={{ ...baseStyle, ...style }} {...props}>
      {children}
    </div>
  );
}
