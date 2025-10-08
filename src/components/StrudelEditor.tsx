'use client';

import { useEffect, useRef, useState } from 'react';

interface StrudelEditorProps {
  initialCode?: string;
  height?: string;
}

// Strudel API types
type StrudelAPI = {
  initStrudel: (options?: { prebake?: () => void }) => void;
  evaluate: (code: string) => Promise<any>;
  hush: () => void;
  samples: (url: string) => any;
};

export default function StrudelEditor({ 
  initialCode = 'sound("bd sd hh cp")', 
  height = '400px' 
}: StrudelEditorProps) {
  const [code, setCode] = useState(initialCode);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const isInitializedRef = useRef(false);
  const strudelRef = useRef<StrudelAPI | null>(null);

  useEffect(() => {
    // Dynamically import Strudel only on client side
    const loadStrudel = async () => {
      try {
        const strudel = await import('@strudel/web');
        strudelRef.current = strudel as unknown as StrudelAPI;
        
        // Initialize Strudel only once
        if (!isInitializedRef.current) {
          strudel.initStrudel({
            prebake: () => strudel.samples('github:tidalcycles/dirt-samples'),
          });
          isInitializedRef.current = true;
          setIsReady(true);
          console.log('✓ Strudel initialized');
        }
      } catch (err) {
        console.error('Failed to load Strudel:', err);
        setError('Failed to load Strudel');
      }
    };

    loadStrudel();

    // Cleanup on unmount
    return () => {
      if (strudelRef.current) {
        strudelRef.current.hush();
      }
    };
  }, []);

  const runPattern = async () => {
    if (!strudelRef.current) {
      setError('Strudel not loaded yet');
      return;
    }

    try {
      setError(null);
      
      // Stop previous pattern
      strudelRef.current.hush();

      // Evaluate and play the new pattern
      await strudelRef.current.evaluate(code);
      setIsPlaying(true);
      
      console.log('✓ Pattern running');
    } catch (err: any) {
      console.error('Error running pattern:', err);
      setError(err.message || 'Error running pattern');
      setIsPlaying(false);
    }
  };

  const stopPattern = () => {
    if (!strudelRef.current) return;
    
    strudelRef.current.hush();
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
      border: '1px solid #ccc', 
      borderRadius: '8px', 
      padding: '16px',
      backgroundColor: '#1e1e1e',
      color: '#d4d4d4'
    }}>
      <div style={{ marginBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3 style={{ margin: 0, color: '#fff' }}>Strudel Editor</h3>
        <div style={{ color: isReady ? '#4CAF50' : '#ffa500', fontSize: '14px' }}>
          {isReady ? '✓ Ready' : '⏳ Initializing...'}
        </div>
      </div>

      <div style={{ 
        border: '1px solid #404040',
        borderRadius: '4px',
        overflow: 'hidden',
        backgroundColor: '#2d2d2d'
      }}>
        <textarea
          ref={editorRef}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{
            width: '100%',
            minHeight: height,
            padding: '12px',
            fontFamily: 'monospace',
            fontSize: '14px',
            backgroundColor: '#2d2d2d',
            color: '#d4d4d4',
            border: 'none',
            outline: 'none',
            resize: 'vertical'
          }}
          spellCheck={false}
        />
      </div>

      <div style={{ marginTop: '12px', display: 'flex', gap: '8px', alignItems: 'center' }}>
        <button
          onClick={isPlaying ? stopPattern : runPattern}
          disabled={!isReady}
          style={{
            padding: '8px 16px',
            backgroundColor: isPlaying ? '#f44336' : '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            cursor: isReady ? 'pointer' : 'not-allowed',
            fontSize: '14px',
            fontWeight: 'bold',
            opacity: isReady ? 1 : 0.5
          }}
        >
          {isPlaying ? '⏹ Stop' : '▶ Play'}
        </button>
        
        <span style={{ fontSize: '12px', color: '#999' }}>
          Ctrl/Cmd + Enter to {isPlaying ? 'stop' : 'play'}
        </span>
      </div>

      {error && (
        <div style={{ 
          marginTop: '12px',
          padding: '8px',
          backgroundColor: '#f44336',
          color: 'white',
          borderRadius: '4px',
          fontSize: '12px'
        }}>
          ⚠️ {error}
        </div>
      )}

      <div style={{ 
        marginTop: '12px',
        fontSize: '12px',
        color: '#999'
      }}>
        💡 Click Play or press Ctrl/Cmd + Enter to run your pattern
      </div>
    </div>
  );
}
