'use client';

import { controls } from '@strudel/core';
import { useEffect, useRef, useState } from 'react';
import { scheduler } from '@strudel/webaudio'

type HydraInitOptions = import('@strudel/hydra').InitHydraOptions;

interface StrudelEditorProps {
  initialCode?: string;
  height?: string;
}

// Store Strudel functions globally
let strudelFunctions: {
  initStrudel: (options?: { prebake?: () => void }) => void;
  evaluate: (code: string, options?: { sync?: boolean }) => Promise<unknown>;
  hush: () => void;
  samples: (url: string) => unknown;
  scheduler?: any;
  getScheduler?: () => any;
} | null = null;

let hydraInstance: any = null;
let hydraInitOptions: HydraInitOptions | null = null;
let shouldForceContextLoss = false; // Only lose context on actual unmount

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

  // Clean up any existing canvas with the same ID to prevent duplicates
  const existingCanvas = document.getElementById('test-canvas');
  if (existingCanvas && !hydraInstance) {
    existingCanvas.remove();
  }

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
  try {
    // Stop all Hydra rendering
    hydraInstance?.hush?.();
    
    // Clear all sources
    if (hydraInstance?.synth) {
      ['s0', 's1', 's2', 's3'].forEach(src => {
        hydraInstance.synth[src]?.clear?.();
      });
    }
    
    // Clear global references that Hydra might have set
    if (typeof window !== 'undefined') {
      // @ts-ignore
      delete window.s0;
      // @ts-ignore
      delete window.s1;
      // @ts-ignore
      delete window.s2;
      // @ts-ignore
      delete window.s3;
    }
    
    // Remove canvas and optionally dispose WebGL context
    const canvas = document.getElementById('test-canvas') as HTMLCanvasElement;
    if (canvas) {
      // Only force context loss if we're actually unmounting (not just hot reloading)
      if (shouldForceContextLoss && hydraInstance) {
        const gl = (canvas as any).__webglContext || 
                   canvas.getContext('webgl', { preserveDrawingBuffer: false }) || 
                   canvas.getContext('webgl2', { preserveDrawingBuffer: false });
        
        if (gl) {
          try {
            // Clean up WebGL resources
            const numTextures = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS);
            for (let i = 0; i < numTextures; i++) {
              gl.activeTexture(gl.TEXTURE0 + i);
              gl.bindTexture(gl.TEXTURE_2D, null);
            }
            gl.bindBuffer(gl.ARRAY_BUFFER, null);
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
            gl.bindRenderbuffer(gl.RENDERBUFFER, null);
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            
            // Force context loss
            const ext = gl.getExtension('WEBGL_lose_context');
            if (ext) {
              ext.loseContext();
            }
          } catch (glErr) {
            console.warn('Error cleaning WebGL resources:', glErr);
          }
        }
        delete (canvas as any).__webglContext;
      }
      canvas.remove();
    }
  } catch (err) {
    console.warn('Error during Hydra cleanup:', err);
  } finally {
    hydraInstance = null;
    hydraInitOptions = null;
    shouldForceContextLoss = false; // Reset flag
  }
};


export default function StrudelEditor({ 
  initialCode = 'sound("bd sd hh cp")',  
}: StrudelEditorProps) {
  const containerHeight = '100vh';
  const [code, setCode] = useState(initialCode);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastPlayedCode, setLastPlayedCode] = useState<string>('');
  const [isPendingUpdate, setIsPendingUpdate] = useState(false);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hydraModuleRef = useRef<{ clearHydra?: () => void } | null>(null);
  const isInitializedRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const cleanupFunctionsRef = useRef<Array<() => void>>([]);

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
          scheduler: (strudelWeb as any).scheduler,
          getScheduler: (strudelWeb as any).getScheduler,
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
      // Set flag to indicate we're truly unmounting, not just hot reloading
      shouldForceContextLoss = true;
      
      // Execute all registered cleanup functions
      cleanupFunctionsRef.current.forEach(cleanup => {
        try {
          cleanup();
        } catch (err) {
          console.warn('Error during cleanup:', err);
        }
      });
      cleanupFunctionsRef.current = [];
      
      // Stop audio playback and scheduler
      if (strudelFunctions) {
        strudelFunctions.hush();
        
        // Stop the scheduler if it exists
        const sched = strudelFunctions.scheduler || strudelFunctions.getScheduler?.();
        if (sched?.stop) {
          sched.stop();
        }
      }
      
      // Close audio context to prevent memory leak
      if (audioContextRef.current) {
        audioContextRef.current.close().catch(err => 
          console.warn('Error closing AudioContext:', err)
        );
        audioContextRef.current = null;
      }
      
      // Clear Hydra (will force context loss since shouldForceContextLoss is true)
      hydraModuleRef.current?.clearHydra?.();
      clearHydraClient();
      
      // Clear references
      hydraModuleRef.current = null;
      strudelFunctions = null;
      isInitializedRef.current = false;
    };
  }, []);

  const runPattern = async (scheduleSync = false) => {
    if (!isReady || !strudelFunctions) {
      setError('Strudel not loaded yet');
      return;
    }

    try {
      setError(null);
      
      if (scheduleSync && isPlaying) {
        // Schedule update on next cycle for smooth transition
        // Strudel's scheduler automatically swaps patterns on the next query tick
        // No need to call hush() - just evaluate the new pattern
        setIsPendingUpdate(true);
        
        await strudelFunctions.evaluate(code);
        setLastPlayedCode(code);
        setIsPendingUpdate(false);
        console.log('✓ Pattern updated (scheduled sync)');
      } else {
        // Initial play - stop previous pattern first
        strudelFunctions.hush();
        
        // Evaluate and play the new pattern
        await strudelFunctions.evaluate(code);
        setIsPlaying(true);
        setLastPlayedCode(code);
        setIsPendingUpdate(false);
        
        console.log('✓ Pattern running');
      }
    } catch (err) {
      console.error('Error running pattern:', err);
      const message = err instanceof Error ? err.message : 'Error running pattern';
      setError(message);
      setIsPlaying(false);
      setIsPendingUpdate(false);
    }
  };

  const stopPattern = () => {
    if (!isReady || !strudelFunctions) return;
    
    // Just hush the pattern - don't stop the scheduler
    // The scheduler should keep running for smooth transitions
    strudelFunctions.hush();
    setIsPlaying(false);
    setLastPlayedCode('');
    setIsPendingUpdate(false);
    console.log('✓ Pattern stopped');
  };

  const handlePlayButtonClick = () => {
    if (isPlaying && code === lastPlayedCode) {
      // If playing and code hasn't changed, stop
      stopPattern();
    } else if (isPlaying && code !== lastPlayedCode) {
      // If playing and code changed, schedule update on next cycle
      runPattern(true);
    } else {
      // If stopped, play immediately
      runPattern(false);
    }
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
        // If already playing, use synchronized update
        if (isPlaying) {
          await runPattern(true);
        } else {
          // Try to evaluate as Strudel pattern first
          await strudelFunctions.evaluate(code);
          setIsPlaying(true);
          setLastPlayedCode(code);
          console.log('✓ All code evaluated');
        }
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
    <div ref={containerRef} style={{ position: 'relative', width: '100vw', height: containerHeight }}>
      <style>{`
        @keyframes pulse {
          0%, 100% {
            transform: scale(1);
            opacity: 1;
          }
          50% {
            transform: scale(1.05);
            opacity: 0.8;
          }
        }
      `}</style>
      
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
          paddingBottom: '80px', // Add space for the mobile play button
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
      
      {/* Mobile Play/Stop/Update Button */}
      <button
        onClick={handlePlayButtonClick}
        disabled={!isReady || isPendingUpdate}
        style={{
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          backgroundColor: 
            isPendingUpdate ? '#9333ea' : // Purple when update pending
            !isPlaying ? '#10b981' : // Green when stopped
            code !== lastPlayedCode ? '#f59e0b' : // Orange when code changed
            '#ef4444', // Red when playing unchanged code
          color: 'white',
          border: isPendingUpdate ? '3px solid rgba(255, 255, 255, 0.5)' : 'none',
          fontSize: '24px',
          fontWeight: 'bold',
          cursor: isReady && !isPendingUpdate ? 'pointer' : 'not-allowed',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: isReady && !isPendingUpdate ? 1 : 0.7,
          transition: 'all 0.2s ease',
          touchAction: 'manipulation',
          animation: isPendingUpdate ? 'pulse 1s ease-in-out infinite' : 'none',
        }}
        aria-label={
          isPendingUpdate ? 'Updating...' :
          !isPlaying ? 'Play' :
          code !== lastPlayedCode ? 'Update' :
          'Stop'
        }
      >
        {isPendingUpdate ? '⏳' : !isPlaying ? '▶' : code !== lastPlayedCode ? '↻' : '■'}
      </button>

      {/* Error Display */}
      {error && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: 'rgba(239, 68, 68, 0.9)',
            color: 'white',
            padding: '12px 20px',
            borderRadius: '8px',
            zIndex: 1001,
            maxWidth: '90%',
            fontSize: '14px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)',
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}
