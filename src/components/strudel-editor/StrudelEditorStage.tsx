"use client";

import type { CSSProperties, HTMLAttributes } from "react";

import { useStrudelEditor } from "./useStrudelEditor";

const baseStyle: CSSProperties = {
  position: "absolute",
  inset: 0,
  overflow: "hidden",
  zIndex: 0,
};

export function StrudelEditorStage(props: HTMLAttributes<HTMLDivElement>) {
  const { meta } = useStrudelEditor();

  return (
    <div
      ref={meta.stageRef}
      style={{ ...baseStyle, ...props.style }}
      {...props}
    />
  );
}
