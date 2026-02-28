"use client";

import { FullscreenStrudelEditor } from "@/components/strudel-editor";

type StrudelEditorProps = {
  initialCode?: string;
  height?: string;
};

export default function StrudelEditor({
  initialCode,
  height: _height,
}: StrudelEditorProps) {
  return <FullscreenStrudelEditor initialCode={initialCode} />;
}
