# Strudel Live Coding Playground

An interactive Strudel + Hydra environment built with Next.js 15. The project turns the browser into a real-time audiovisual instrument, showcasing my ability to combine creative coding tooling, modern React patterns, and careful resource management.

## Overview

The playground boots a live Strudel editor inside a Next.js app and pairs it with Hydra's WebGL visuals. Musicians and visualists can improvise rhythmic patterns, update them in sync, and see the visuals react immediately. The implementation focuses on dependable startup/teardown, performance on mobile devices, and a frictionless experience for both keyboard-driven and touch-based performers.

## Highlights

- Tight integration of `@strudel/web` audio patterns with Hydra visuals through a shared evaluation scope.
- Seamless hot-swapping of patterns using Strudel's scheduler, including scheduled updates while playback continues.
- Mobile-friendly control surface with animated state feedback (play, update, stop, pending).
- Robust cleanup logic for WebGL and Web Audio resources to prevent leaks during hot reloads or navigation.
- Console noise filtering via an optional error suppressor to keep focus on actionable issues while loading remote samples.

## Technical Stack

- Framework: Next.js 15 (App Router, React 19, TypeScript).
- Audio: `@strudel/web`, `@strudel/core`, GitHub-hosted Dirt samples, Web Audio API scheduler.
- Visuals: Hydra via `hydra-synth`, patched to share Strudel's canvas and support pixel-perfect scaling.
- Tooling: Biome for linting/formatting, Tailwind 4/PostCSS pipeline ready for styling extensions.

## Architecture & Notable Decisions

- `StrudelEditor` is a client component that performs progressive initialization of Strudel, Hydra, and shared evaluation scope, delaying heavy imports until the browser context is ready.
- Hydra setup pins the canvas to the layout root and reuses it across hot reloads while still guaranteeing WebGL context loss on true unmounts.
- Audio playback and scheduler state are encapsulated in React state to coordinate UI feedback with Strudel's asynchronous evaluation results.
- A dedicated cleanup routine drains textures, canvases, schedulers, and audio contexts to keep repeated sessions stable—crucial for live performances.

## Getting Started

1. Ensure you are running Node.js 18.18+ (Next.js 15 requirement).
2. Install dependencies with `npm install`.
3. Launch the development server with `npm run dev` and open http://localhost:3000.
4. For a production preview run `npm run build` followed by `npm start`.

Hydra relies on WebGL; confirm your browser has WebGL enabled. The first playback triggers remote sample downloads, so allow microphone/audio access when the browser prompts.

## Using the Playground

- `Ctrl/Cmd + Enter`: evaluate the current line (ideal for Hydra snippets).
- `Ctrl/Cmd + Shift + Enter`: evaluate the entire buffer, scheduling the update on the next cycle while playback is active.
- Floating button states: green (ready to play), red (currently playing), orange (code changed and ready to resync), purple (update queued for the next beat).
- Update the default pattern in `src/app/page.tsx`; pass a different `initialCode` prop to `StrudelEditor` to tailor the session for workshops or demos.

## Project Structure

- `src/app/page.tsx`: boots the editor with a combined Strudel + Hydra starter script.
- `src/components/StrudelEditor.tsx`: core logic for initialization, evaluation, scheduler control, and UI feedback.
- `src/components/ErrorSuppressor.tsx`: optional console filter to silence known third-party sample loading warnings.
- `src/app/layout.tsx`: minimal shell that locks the viewport for fullscreen experiences.

## Future Enhancements

- Add preset management and shareable links for curated audiovisual performances.
- Introduce collaborative mode via WebRTC or WebSockets for remote jam sessions.
- Layer in visual preset controls (e.g., toggling Hydra pipelines) without touching code.
- Package the editor as an embeddable widget for documentation or course material.

## About the Developer

I enjoy building expressive tools that bridge engineering rigor with artistic workflows. If your team is exploring creative coding, real-time audio/visual systems, or pushing React beyond dashboards, I would love to chat. Reach me via the contact details in my application or portfolio.
