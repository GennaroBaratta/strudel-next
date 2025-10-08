'use client';

import { useEffect, useRef, useState } from 'react';

interface StrudelEditorProps {
  initialCode?: string;
  height?: string;
}

// Store Strudel functions globally
let strudelFunctions: {
  initStrudel: (options?: any) => void;
  evaluate: (code: string) => Promise<any>;
  hush: () => void;
  samples: (url: string) => any;
} | null = null;

let hydraInstance: any = null;
let hydraRenderLoop: number | null = null;

export default function StrudelEditor({ 
  initialCode = 'sound("bd sd hh cp")', 
  height = '400px' 
}: StrudelEditorProps) {
  const [code, setCode] = useState(initialCode);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 1920, height: 1080 });
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isInitializedRef = useRef(false);

  // Set canvas size based on window size
  useEffect(() => {
    const updateCanvasSize = () => {
      setCanvasSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    
    updateCanvasSize();
    window.addEventListener('resize', updateCanvasSize);
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, []);

  useEffect(() => {
    // Initialize Strudel and Hydra only once on client side
    const initialize = async () => {
      try {
        // Dynamically import only on client side
        if (typeof window === 'undefined') return;
        
        // Load Hydra directly
        const Hydra = (await import('hydra-synth')).default;
        
        // Load Strudel modules - import @strudel/web which already includes @strudel/core
        // to avoid loading core twice
        const strudelWeb = await import('@strudel/web');
        const strudelHydra = await import('@strudel/hydra');
        
        // Store functions globally
        strudelFunctions = {
          initStrudel: strudelWeb.initStrudel,
          evaluate: strudelWeb.evaluate,
          hush: strudelWeb.hush,
          samples: strudelWeb.samples,
        };
        
        // Initialize only once
        if (!isInitializedRef.current && canvasRef.current) {
          console.log('Canvas element:', canvasRef.current);
          console.log('Canvas dimensions:', canvasRef.current.width, canvasRef.current.height);
          
          // Initialize Hydra directly with the canvas
          hydraInstance = new Hydra({
            canvas: canvasRef.current,
            detectAudio: false,
            enableStreamCapture: false,
            makeGlobal: true, // This exposes all Hydra functions globally
            autoLoop: true, // Enable automatic rendering
            width: window.innerWidth,
            height: window.innerHeight,
          });
          
          console.log('✓ Hydra instance created:', hydraInstance);
          console.log('Hydra synth:', hydraInstance.synth);
          console.log('Hydra render function:', hydraInstance.render);
          console.log('Hydra tick function:', hydraInstance.tick);
          
          // Manually start the render loop since autoLoop doesn't seem to work
          let lastTime = performance.now();
          const renderLoop = () => {
            const currentTime = performance.now();
            const dt = currentTime - lastTime;
            lastTime = currentTime;
            
            // Call tick to update time and render
            if (hydraInstance && hydraInstance.tick) {
              hydraInstance.tick(dt);
            }
            
            hydraRenderLoop = requestAnimationFrame(renderLoop);
          };
          
          // Start the loop
          renderLoop();
          console.log('✓ Manual render loop started');
          
          // Wait for Hydra to be ready
          await new Promise(resolve => setTimeout(resolve, 500));
          
          // Verify that Hydra functions are available
          if (typeof (window as any).osc !== 'undefined') {
            console.log('✓ Hydra functions available globally');
            
            // Start a test visual to verify rendering
            try {
              console.log('Starting animated visual...');
              (window as any).osc(10, 0.01, 1.4)
                .rotate(0.5, 0.1)
                .color(0.9, 0.7, 0.8)
                .out();
              
              // Check if autoLoop is actually running
              console.log('Hydra autoLoop:', hydraInstance.synth?.tick);
              console.log('Hydra canvas context:', canvasRef.current?.getContext('webgl2') || canvasRef.current?.getContext('webgl'));
              
              // Manually trigger a render to see if it works
              if (hydraInstance.render) {
                hydraInstance.render();
                console.log('✓ Manual render called');
              }
              
              // Try to verify that the render loop is running
              setTimeout(() => {
                console.log('Hydra time after 2 seconds:', hydraInstance.synth?.time);
              }, 2000);
              
              console.log('✓ Hydra visual commands executed');
            } catch (e) {
              console.error('Error executing Hydra commands:', e);
            }
          } else {
            console.warn('⚠ Hydra functions not available globally');
          }
          
          // Add Hydra to Strudel's evalScope
          // Get evalScope from strudelWeb (which re-exports from core)
          const evalScope = (strudelWeb as any).evalScope;
          if (evalScope) {
            await evalScope(strudelHydra);
            console.log('✓ Hydra added to Strudel evalScope');
          } else {
            console.warn('⚠ evalScope not found, Hydra may not work in Strudel eval context');
          }
          
          // Initialize Strudel
          strudelFunctions.initStrudel({
            prebake: () => {
              strudelFunctions!.samples('github:tidalcycles/dirt-samples');
            },
          });
          
          isInitializedRef.current = true;
          setIsReady(true);
          console.log('✓ Strudel and Hydra initialized');
        }
      } catch (err) {
        console.error('Failed to load Strudel/Hydra:', err);
        setError('Failed to load Strudel/Hydra');
      }
    };

    initialize();

    // Cleanup on unmount
    return () => {
      if (strudelFunctions) {
        strudelFunctions.hush();
      }
      if (hydraInstance && hydraInstance.hush) {
        hydraInstance.hush();
      }
      if (hydraRenderLoop !== null) {
        cancelAnimationFrame(hydraRenderLoop);
        hydraRenderLoop = null;
      }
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
    } catch (err: any) {
      console.error('Error running pattern:', err);
      setError(err.message || 'Error running pattern');
      setIsPlaying(false);
    }
  };

  const stopPattern = () => {
    if (!isReady || !strudelFunctions) return;
    
    strudelFunctions.hush();
    setIsPlaying(false);
    console.log('✓ Pattern stopped');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ctrl/Cmd + Enter to run
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (!isPlaying) {
        runPattern();
      } else {
        stopPattern();
      }
    }
  };

  return (
    <div style={{ 
      position: 'relative', 
      width: '100vw', 
      height: '100vh',
      margin: 0,
      padding: 0,
      overflow: 'hidden'
    }}>
      {/* Hydra canvas background */}
      <canvas
        ref={canvasRef}
        width={canvasSize.width}
        height={canvasSize.height}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 0,
          display: 'block',
          backgroundColor: '#000', // Add black background to see if canvas is visible
        }}
      />
      
      {/* Strudel code editor */}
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
          height: '100vh',
          margin: 0,
          padding: '20px',
          fontFamily: 'monospace',
          fontSize: '16px',
          backgroundColor: 'rgba(30, 30, 30, 0.7)',
          color: '#d4d4d4',
          border: 'none',
          outline: 'none',
          resize: 'none',
          boxSizing: 'border-box',
          zIndex: 1,
        }}
        spellCheck={false}
      />
    </div>
  );
}
