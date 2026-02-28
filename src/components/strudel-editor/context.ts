"use client";

import { createContext } from "react";

import type { StrudelEditorContextValue } from "./types";

export const StrudelEditorContext =
  createContext<StrudelEditorContextValue | null>(null);
