import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router';
import { Toaster } from 'sonner';
import { queryClient } from './lib/queries.ts';
import { router } from './app/router.tsx';
import './styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Komahwa could not start: the page is missing its #root element.');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        theme="dark"
        position="bottom-right"
        // On phones the toast sits above the bottom navigation instead of over it.
        mobileOffset={{ bottom: '5.75rem' }}
        toastOptions={{
          style: {
            background: 'var(--color-raised)',
            border: '1px solid var(--color-line)',
            color: 'var(--color-ink)',
            borderRadius: 'var(--radius-control)',
            fontFamily: 'var(--font-sans)',
            fontSize: 'var(--text-base)',
          },
        }}
      />
    </QueryClientProvider>
  </StrictMode>,
);
