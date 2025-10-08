'use client';

import StrudelEditor from '@/components/StrudelEditor';

export default function Home() {
  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      <StrudelEditor 
        initialCode={`sound("bd sd, hh*4").fast(2)`}
        height="500px"
      />
    </div>
  );
}
