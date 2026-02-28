"use client";

import { FullscreenStrudelEditor } from "@/components/strudel-editor";

export default function Home() {
  return (
    <FullscreenStrudelEditor
      initialCode={`// Strudel + Hydra
// Press Ctrl+Enter to play
await initHydra()
// Hydra visuals
osc(10, 0.1, 0.8).kaleid(4).out()

// Strudel pattern
sound("bd sd, hh*4").fast(2)`}
    />
  );
}
