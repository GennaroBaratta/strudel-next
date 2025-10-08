# Strudel NPM Package API Guide

## Package Overview

Your project uses the following Strudel npm packages:
- `@strudel/core` - Core pattern library
- `@strudel/web` - Web bundle with audio support
- `@strudel/webaudio` - Web Audio API integration
- `@strudel/repl` - REPL and evaluation utilities

## Using @strudel/web (Recommended)

The `@strudel/web` package provides the easiest way to use Strudel in a web application.

### Basic Setup

```typescript
import { initStrudel, evaluate, hush, samples } from '@strudel/web';

// Initialize Strudel (do this once on app load)
initStrudel({
  prebake: () => samples('github:tidalcycles/dirt-samples'),
});

// Evaluate and play a pattern
await evaluate('sound("bd sd hh cp")');

// Stop all patterns
hush();
```

### Key Functions

#### `initStrudel(options?)`
Initializes the Strudel environment. Must be called before using other functions.

**Options:**
- `prebake`: Function to load samples before playing patterns

**Example:**
```typescript
initStrudel({
  prebake: () => samples('github:tidalcycles/dirt-samples'),
});
```

#### `evaluate(code: string)`
Evaluates a Strudel pattern string and starts playing it.

**Example:**
```typescript
// Simple drum pattern
await evaluate('sound("bd sd hh cp")');

// Melodic pattern
await evaluate('note("c a f e").s("piano")');

// Complex pattern
await evaluate(`
  sound("bd sd, hh*4")
    .fast(2)
    .room(0.5)
`);
```

#### `hush()`
Stops all currently playing patterns.

**Example:**
```typescript
hush(); // Immediately stops all audio
```

#### `samples(url: string)`
Loads sample banks from a URL or GitHub repository.

**Examples:**
```typescript
// Load from GitHub
samples('github:tidalcycles/dirt-samples');

// Load custom samples
samples('https://example.com/my-samples');
```

### Pattern Methods

Once you've called `initStrudel()`, you can also create patterns directly in JavaScript:

```typescript
import { note, sound, s } from '@strudel/web';

// Create patterns programmatically
note('<c a f e>(3,8)').jux(rev).play();
sound('bd sd').fast(2).play();
s('bd sd hh cp').play();
```

## Important Notes

### Autoplay Policy
Due to browser autoplay policies, you can only play audio after a user interaction (like a button click).

```typescript
// ✅ Good - triggered by user action
button.addEventListener('click', () => {
  evaluate('sound("bd sd")');
});

// ❌ Bad - will be blocked by browser
// evaluate('sound("bd sd")'); // Called on page load
```

### Quote Usage
In `@strudel/web`, both single and double quotes work the same way, unlike the Strudel REPL where:
- Single quotes `'...'` = regular JavaScript strings
- Double quotes `"..."` = mini notation patterns

If you need mini notation parsing, use the `evaluate()` function.

## React/Next.js Usage

See `src/components/StrudelEditor.tsx` for a complete React component example.

### Key Points:
1. **Use dynamic imports** - `@strudel/web` requires browser APIs, so import it dynamically:
   ```typescript
   useEffect(() => {
     const loadStrudel = async () => {
       const strudel = await import('@strudel/web');
       // Use strudel here...
     };
     loadStrudel();
   }, []);
   ```
2. Call `initStrudel()` only once (use a ref to track initialization)
3. Always clean up with `hush()` on component unmount
4. Wrap pattern execution in user interaction handlers
5. Handle async evaluation with try/catch for error display

### Why Dynamic Imports?

Next.js performs server-side rendering (SSR), but `@strudel/web` uses browser-only APIs like `window` and `AudioContext`. Dynamic imports ensure the package is only loaded on the client side, avoiding "window is not defined" errors.

## Resources

- [Official Docs](https://strudel.cc/)
- [Learn Strudel](https://strudel.cc/learn/code/)
- [Strudel in Your Project](https://strudel.cc/technical-manual/project-start/)
- [Package Documentation](https://strudel.cc/technical-manual/packages/)
- [@strudel/web README](node_modules/@strudel/web/README.md)
