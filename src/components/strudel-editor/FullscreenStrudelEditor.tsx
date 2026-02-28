"use client";

import { StrudelCodeEditor } from "./StrudelCodeEditor";
import { StrudelEditorControls } from "./StrudelEditorControls";
import { StrudelEditorError } from "./StrudelEditorError";
import { StrudelEditorProvider } from "./StrudelEditorProvider";
import { StrudelEditorRoot } from "./StrudelEditorRoot";
import { StrudelEditorShortcutScope } from "./StrudelEditorShortcutScope";
import { StrudelEditorStage } from "./StrudelEditorStage";
import { StrudelEditorStatus } from "./StrudelEditorStatus";
import type { StrudelEditorProviderProps } from "./types";

type FullscreenStrudelEditorProps = Omit<
  StrudelEditorProviderProps,
  "children"
>;

export function FullscreenStrudelEditor(props: FullscreenStrudelEditorProps) {
  return (
    <StrudelEditorProvider {...props}>
      <StrudelEditorRoot>
        <style>{`
          .strudel-fullscreen .cm-editor {
            min-height: 100%;
            background: transparent;
            color: #e2e8f0;
          }

          .strudel-fullscreen .cm-scroller,
          .strudel-fullscreen .cm-content,
          .strudel-fullscreen .cm-gutters {
            background: transparent;
          }

          .strudel-fullscreen .cm-gutters {
            border-right: 1px solid rgba(148, 163, 184, 0.16);
            color: rgba(148, 163, 184, 0.7);
          }

          .strudel-fullscreen .cm-activeLine,
          .strudel-fullscreen .cm-activeLineGutter {
            background: rgba(148, 163, 184, 0.08);
          }

          .strudel-fullscreen .cm-tooltip,
          .strudel-fullscreen .cm-tooltip-autocomplete ul {
            background: rgba(15, 23, 42, 0.94);
            border: 1px solid rgba(148, 163, 184, 0.18);
            color: #e2e8f0;
          }
        `}</style>
        <div
          className="strudel-fullscreen"
          style={{
            position: "absolute",
            inset: 0,
          }}
        >
          <StrudelEditorStage />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(2, 6, 23, 0.32), rgba(2, 6, 23, 0.08) 30%, rgba(2, 6, 23, 0.52))",
              pointerEvents: "none",
              zIndex: 0,
            }}
          />
          <StrudelCodeEditor />
          <StrudelEditorStatus />
          <StrudelEditorError />
          <StrudelEditorControls />
          <StrudelEditorShortcutScope />
        </div>
      </StrudelEditorRoot>
    </StrudelEditorProvider>
  );
}
