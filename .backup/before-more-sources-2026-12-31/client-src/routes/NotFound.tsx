import { Link } from 'react-router';
import { Page } from '@/app/AppShell.tsx';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { buttonClass } from '@/components/Button.tsx';
import { EmptyState } from '@/components/States.tsx';

export function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <Page>
      <EmptyState
        pageHeading
        title="This page does not exist"
        actions={
          <>
            <Link to="/" className={buttonClass({ variant: 'primary' })}>
              Go to Home
            </Link>
            <Link to="/browse" className={buttonClass()}>
              Browse titles
            </Link>
          </>
        }
      >
        <p>The address may be mistyped, or the title it pointed to was removed.</p>
      </EmptyState>
    </Page>
  );
}
