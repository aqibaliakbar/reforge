'use client';

import { Toaster } from 'sonner';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#111214',
            border: '1px solid #1F2125',
            color: '#FFFFFF',
          },
        }}
      />
    </>
  );
}
