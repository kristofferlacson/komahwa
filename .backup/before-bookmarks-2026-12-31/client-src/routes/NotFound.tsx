import { Link } from 'react-router';
import { PageMessage } from '@/app/AppShell.tsx';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { buttonClass } from '@/components/Button.tsx';

export function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <PageMessage
      title="This page does not exist"
      actions={
        <>
          <Link to="/" className={buttonClass({ variant: 'primary', size: 'lg' })}>
            Go to Home
          </Link>
          <Link to="/browse" className={buttonClass({ size: 'lg' })}>
            Browse titles
          </Link>
        </>
      }
    >
      <p>The address may be mistyped, or the title it pointed to was removed.</p>
    </PageMessage>
  );
}
