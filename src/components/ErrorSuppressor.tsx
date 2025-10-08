'use client';

import { useEffect } from 'react';

export default function ErrorSuppressor() {
  useEffect(() => {
    // Store original console methods
    const originalError = console.error;
    const originalWarn = console.warn;

    // Override console.error to filter out known Strudel sample loading errors
    console.error = (...args: any[]) => {
      const errorStr = args.join(' ');
      
      // List of patterns to suppress
      const suppressPatterns = [
        'raw.githubusercontent.com',
        'dough-samples',
        'error loading',
        'uzu-drumkit',
        'Failed to fetch',
        'CORS',
      ];

      // Check if this error should be suppressed
      const shouldSuppress = suppressPatterns.some(pattern => 
        errorStr.toLowerCase().includes(pattern.toLowerCase())
      );

      if (!shouldSuppress) {
        originalError.apply(console, args);
      }
    };

    // Override console.warn similarly
    console.warn = (...args: any[]) => {
      const warnStr = args.join(' ');
      
      const suppressPatterns = [
        'raw.githubusercontent.com',
        'dough-samples',
      ];

      const shouldSuppress = suppressPatterns.some(pattern => 
        warnStr.toLowerCase().includes(pattern.toLowerCase())
      );

      if (!shouldSuppress) {
        originalWarn.apply(console, args);
      }
    };

    // Cleanup: restore original methods on unmount
    return () => {
      console.error = originalError;
      console.warn = originalWarn;
    };
  }, []);

  return null; // This component doesn't render anything
}
