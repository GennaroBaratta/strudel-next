'use client';

import { controls } from '@strudel/core';
import { useEffect, useRef, useState } from 'react';

type HydraInitOptions = import('@strudel/hydra').InitHydraOptions;

interface StrudelEditorProps {
  initialCode?: string;
  height?: string;
}

// Store Strudel functions globally
let strudelFunctions: {
  initStrudel: (options?: { prebake?: () => void }) => void;
  evaluate: (code: string) => Promise<unknown>;
  hush: () => void;
  samples: (url: string) => unknown;
} | null = null;

let hydraInstance: any = null;
let hydraInitOptions: HydraInitOptions | null = null;

const initHydraClient = async (options: HydraInitOptions = {}) => {
  if (typeof window === 'undefined') return null;

  const {
    feedStrudel = false,
    contextType = 'webgl',
    pixelRatio = window.devicePixelRatio ?? 1,
    pixelated = true,
    ...hydraConfig
  } = {
    detectAudio: false,
    makeGlobal: true,
    ...options,
  };

  const nextOptions: HydraInitOptions = {
    feedStrudel,
    contextType,
    pixelRatio,
    pixelated,
    ...hydraConfig,
  };

  if (hydraInitOptions && JSON.stringify(hydraInitOptions) !== JSON.stringify(nextOptions)) {
    clearHydraClient();
  }
  hydraInitOptions = nextOptions;

  const [{ getDrawContext }, { default: Hydra }] = await Promise.all([
    import('@strudel/draw'),
    import('hydra-synth'),
  ]);

  const { canvas } = getDrawContext('test-canvas', { contextType, pixelRatio, pixelated });

  if (!hydraInstance) {
    hydraInstance = new Hydra({
      canvas,
      ...hydraConfig,
    });
  }

  if (feedStrudel) {
    const strudelContext = getDrawContext('test-canvas', { contextType, pixelRatio, pixelated });
    if (strudelContext) {
      const { canvas: strudelCanvas } = strudelContext;
      // strudelCanvas.style.display = 'none';
      hydraInstance.synth?.s0?.init({ src: strudelCanvas });
    }
  }

  return hydraInstance;
};

const clearHydraClient = () => {
  hydraInstance?.hush?.();
  // globalThis.s0?.clear?.();
  document.getElementById('test-canvas')?.remove();
  // globalThis.speed = controls.speed;
  // globalThis.shape = controls.shape;
  hydraInstance = null;
  hydraInitOptions = null;
};


export default function StrudelEditor({ 
  initialCode = 'sound("bd sd hh cp")',  
}: StrudelEditorProps) {
  const containerHeight = '100vh';
  const [code, setCode] = useState(initialCode);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hydraModuleRef = useRef<{ clearHydra?: () => void } | null>(null);
  const isInitializedRef = useRef(false);

  useEffect(() => {
    // Initialize Strudel and Hydra only once on client side
    const initialize = async () => {
      try {
        if (typeof window === 'undefined' || isInitializedRef.current) {
          return;
        }

        isInitializedRef.current = true;

        const strudelWeb = await import('@strudel/web');
        const strudelHydra = await import('@strudel/hydra');
        const patchedHydraModule = {
          ...strudelHydra,
          initHydra: initHydraClient,
          clearHydra: clearHydraClient,
        };
        hydraModuleRef.current = patchedHydraModule;

        strudelFunctions = {
          initStrudel: strudelWeb.initStrudel,
          evaluate: strudelWeb.evaluate,
          hush: strudelWeb.hush,
          samples: strudelWeb.samples,
        };

        await initHydraClient({
          feedStrudel: true,
          makeGlobal: true,
          detectAudio: false,
          pixelRatio: window.devicePixelRatio ?? 1,
        });

        const hydraCanvas = document.getElementById('test-canvas') as HTMLCanvasElement | null;
        if (hydraCanvas) {
          hydraCanvas.style.position = 'absolute';
          hydraCanvas.style.top = '0';
          hydraCanvas.style.left = '0';
          hydraCanvas.style.width = '100%';
          hydraCanvas.style.height = '100%';
          hydraCanvas.style.zIndex = '0';
          hydraCanvas.style.pointerEvents = 'none';
          hydraCanvas.style.backgroundColor = '#000';

          if (containerRef.current && hydraCanvas.parentElement !== containerRef.current) {
            containerRef.current.prepend(hydraCanvas);
          }

          console.log('✓ Hydra canvas initialized');
        } else {
          console.warn('⚠ Hydra canvas not found after initHydra');
        }

        const evalScope = (strudelWeb as any).evalScope;
        if (typeof evalScope === 'function') {
          await evalScope(patchedHydraModule);
          console.log('✓ Hydra added to Strudel evalScope');
        } else {
          console.warn('⚠ evalScope not found, Hydra may not work in Strudel eval context');
        }

        strudelFunctions.initStrudel({
          prebake: () => {
            strudelFunctions!.samples('github:tidalcycles/dirt-samples');
          },
        });
        if (editorRef.current) {
          editorRef.current.style.backgroundColor = 'transparent';
        }
        setIsReady(true);
        setError(null);
        console.log('✓ Strudel and Hydra initialized');
      } catch (err) {
        console.error('Failed to load Strudel/Hydra:', err);
        setError('Failed to load Strudel/Hydra');
        isInitializedRef.current = false;
      }
    };

    initialize();

    // Cleanup on unmount
    return () => {
      if (strudelFunctions) {
        strudelFunctions.hush();
      }
      hydraModuleRef.current?.clearHydra?.();
      clearHydraClient();
      hydraModuleRef.current = null;
      strudelFunctions = null;
      isInitializedRef.current = false;
    };
  }, []);

  const runPattern = async () => {
    if (!isReady || !strudelFunctions) {
      setError('Strudel not loaded yet');
      return;
    }

    try {
      setError(null);
      
      // Stop previous pattern
      strudelFunctions.hush();

      // Evaluate and play the new pattern
      await strudelFunctions.evaluate(code);
      setIsPlaying(true);
      
      console.log('✓ Pattern running');
    } catch (err) {
      console.error('Error running pattern:', err);
      const message = err instanceof Error ? err.message : 'Error running pattern';
      setError(message);
      setIsPlaying(false);
    }
  };

  const stopPattern = () => {
    if (!isReady || !strudelFunctions) return;
    
    strudelFunctions.hush();
    setIsPlaying(false);
    console.log('✓ Pattern stopped');
  };

  const evaluateLine = async () => {
    if (!isReady || !strudelFunctions || !editorRef.current) {
      setError('Strudel not loaded yet');
      return;
    }

    try {
      setError(null);
      
      const textarea = editorRef.current;
      const cursorPos = textarea.selectionStart;
      const lines = code.split('\n');
      
      // Find which line the cursor is on
      let charCount = 0;
      let currentLineIndex = 0;
      for (let i = 0; i < lines.length; i++) {
        charCount += lines[i].length + 1; // +1 for newline
        if (charCount > cursorPos) {
          currentLineIndex = i;
          break;
        }
      }
      
      const lineToEvaluate = lines[currentLineIndex].trim();
      
      if (lineToEvaluate) {
        try {
          // Try to evaluate as Strudel pattern first
          const result = await strudelFunctions.evaluate(lineToEvaluate);
          setIsPlaying(true);
          console.log('✓ Line evaluated:', lineToEvaluate);
        } catch (err) {
          // If it fails (e.g., Hydra code), evaluate it as plain JavaScript
          const errorMsg = err instanceof Error ? err.message : String(err);
          if (errorMsg.includes('undefined') && errorMsg.includes('pattern')) {
            // Execute as plain JavaScript in global scope (for Hydra)
            (0, eval)(lineToEvaluate);
            console.log('✓ Line executed (Hydra):', lineToEvaluate);
          } else {
            throw err;
          }
        }
      }
    } catch (err) {
      console.error('Error evaluating line:', err);
      const message = err instanceof Error ? err.message : 'Error evaluating line';
      setError(message);
    }
  };

  const evaluateAll = async () => {
    if (!isReady || !strudelFunctions) {
      setError('Strudel not loaded yet');
      return;
    }

    try {
      setError(null);
      
      try {
        // Try to evaluate as Strudel pattern first
        await strudelFunctions.evaluate(code);
        setIsPlaying(true);
        console.log('✓ All code evaluated');
      } catch (err) {
        // If it fails (e.g., Hydra code), evaluate it as plain JavaScript
        const errorMsg = err instanceof Error ? err.message : String(err);
        if (errorMsg.includes('undefined') && errorMsg.includes('pattern')) {
          // Execute as plain JavaScript in global scope (for Hydra)
          (0, eval)(code);
          console.log('✓ All code executed (Hydra)');
        } else {
          throw err;
        }
      }
    } catch (err) {
      console.error('Error evaluating all code:', err);
      const message = err instanceof Error ? err.message : 'Error evaluating all code';
      setError(message);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Shift + Enter to evaluate all code
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') {
      e.preventDefault();
      evaluateAll();
    }
    // Ctrl/Cmd + Enter to evaluate current line
    else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      evaluateLine();
    }
  };

  return (
      <textarea
        ref={editorRef}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        onKeyDown={handleKeyDown}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100vw',
          height: containerHeight,
          margin: 0,
          padding: '20px',
          fontFamily: 'monospace',
          fontSize: '16px',
          backgroundColor: 'black',
          color: '#d4d4d4',
          border: 'none',
          outline: 'none',
          resize: 'none',
          boxSizing: 'border-box',
          zIndex: 1,
          mixBlendMode:'difference',        /* inverts vs Hydra behind */
          textShadow: '0 0 2px rgba(110,110,110,0.8)' /* subtle glow for legibility */
        }}
        spellCheck={false}
      />
  );
}
