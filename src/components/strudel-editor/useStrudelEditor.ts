"use client";

import { useContext } from "react";

import { StrudelEditorContext } from "./context";

export function useStrudelEditor() {
  const context = useContext(StrudelEditorContext);

  if (!context) {
    throw new Error(
      "Strudel editor components must be wrapped in StrudelEditorProvider",
    );
  }

  return context;
}
