import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { authClient, authErrorMessage } from '@/lib/auth.ts';
import { useDocumentTitle } from '@/lib/hooks.ts';
import { Button } from '@/components/Button.tsx';
import { TextField } from '@/components/Field.tsx';
import { InlineError, Wordmark } from '@/components/States.tsx';

interface FrameProps {
  heading: string;
  lead: string;
  children: ReactNode;
  footer: ReactNode;
}

function AuthFrame({ heading, lead, children, footer }: FrameProps) {
  return (
    <div className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-[25rem]">
        <Link to="/" aria-label="PANEL home" className="inline-block rounded-md">
          <Wordmark className="text-2xl" />
        </Link>
        <h1 className="mt-10 text-2xl font-extrabold tracking-tight">{heading}</h1>
        <p className="mt-2 text-md leading-relaxed text-ink-2">{lead}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-8 text-base text-ink-2">{footer}</p>
        {/* An account is optional: the way back to browsing is always here. */}
        <p className="mt-3 text-base text-ink-2">
          Just looking?{' '}
          <Link to="/" className={linkClass}>
            Keep browsing without an account
          </Link>
        </p>
      </div>
    </div>
  );
}

const linkClass = 'font-bold text-ink underline decoration-ink-off decoration-2 underline-offset-4 transition-colors duration-150 hover:decoration-ink';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Errors = Record<string, string>;

/**
 * Reads the fields from the form itself on submit. Password managers fill inputs without
 * firing change events, so values held in React state can be stale; the DOM never is.
 */
function readForm(event: FormEvent<HTMLFormElement>): Record<string, string> {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  return Object.fromEntries(Array.from(data.entries(), ([key, value]) => [key, typeof value === 'string' ? value : '']));
}

export function SignIn() {
  useDocumentTitle('Sign in');
  const location = useLocation();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    const { email = '', password = '' } = readForm(event);
    if (busy) return;
    const next: Errors = {};
    if (!EMAIL.test(email.trim())) next.email = 'Enter the email you signed up with, like name@example.com.';
    if (password === '') next.password = 'Enter your password.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    const result = await authClient.signIn.email({ email: email.trim(), password });
    // On success the session updates and the route guard moves on; only failure needs handling here.
    if (result.error) {
      setFormError(authErrorMessage(result.error));
      setBusy(false);
    }
  };

  return (
    <AuthFrame
      heading="Sign in"
      lead="Your library, your imported files, and your place in every chapter are kept under your account."
      footer={
        <>
          New to PANEL?{' '}
          <Link to="/sign-up" state={location.state} className={linkClass}>
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        {formError && <InlineError>{formError}</InlineError>}
        <TextField label="Email" type="email" name="email" autoComplete="email" inputMode="email" autoFocus error={errors.email} />
        <TextField label="Password" type="password" name="password" autoComplete="current-password" error={errors.password} />
        <Button type="submit" variant="primary" size="lg" block loading={busy}>
          Sign in
        </Button>
      </form>
    </AuthFrame>
  );
}

export function SignUp() {
  useDocumentTitle('Create account');
  const location = useLocation();
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    const { name = '', email = '', password = '' } = readForm(event);
    if (busy) return;
    const next: Errors = {};
    if (name.trim() === '') next.name = 'Enter the name you want shown in the app.';
    if (!EMAIL.test(email.trim())) next.email = 'Enter a valid email address, like name@example.com.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;

    setBusy(true);
    const result = await authClient.signUp.email({ name: name.trim(), email: email.trim(), password });
    if (result.error) {
      setFormError(authErrorMessage(result.error));
      setBusy(false);
    }
  };

  return (
    <AuthFrame
      heading="Create your account"
      lead="An account is free. It gives you a private library for the titles you follow and the files you import."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/sign-in" state={location.state} className={linkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        {formError && <InlineError>{formError}</InlineError>}
        <TextField label="Name" name="name" autoComplete="name" autoFocus hint="Shown in the app. You can change it later." error={errors.name} />
        <TextField label="Email" type="email" name="email" autoComplete="email" inputMode="email" error={errors.email} />
        <TextField label="Password" type="password" name="password" autoComplete="new-password" hint="At least 8 characters." error={errors.password} />
        <Button type="submit" variant="primary" size="lg" block loading={busy}>
          Create account
        </Button>
      </form>
    </AuthFrame>
  );
}
