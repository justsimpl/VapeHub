import { redirect, Form, data } from 'react-router';
import { AgeVerificationGate } from '~/components/auth/AgeVerificationGate';
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/age-verify';

export async function loader({ request }: Route.LoaderArgs) {
  // If not logged in, redirect to login
  const caller = await callTrpc(request);
  const session = await caller.auth.me();
  if (!session.isSignedIn) {
    return redirect('/login');
  }

  // If not email verified, redirect back to email verification
  const { emailVerified, ageVerified } = await caller.auth.getVerificationStatus();
  if (!emailVerified) {
    return redirect('/verify-email');
  }

  // If already age verified, redirect to dashboard
  if (ageVerified) {
    return redirect('/dashboard');
  }

  return {};
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return { error: 'Invalid request' };
  }

  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'verify') {
    try {
      const caller = await callTrpc(request);
      await caller.auth.verifyAge();

      // Redirect to dashboard after age verification
      return redirect('/dashboard');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Age verification failed';
      return data({ error: message }, { status: 400 });
    }
  }

  // Cancel - redirect to home
  return redirect('/');
}

export default function AgeVerifyPage() {
  const handleConfirm = () => {
    // Get the form and submit it
    const form = document.querySelector('form') as HTMLFormElement;
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'intent';
    input.value = 'verify';
    form.appendChild(input);
    form.submit();
  };

  const handleCancel = () => {
    // Redirect to home if user cancels
    window.location.href = '/';
  };

  return (
    <Form method="post">
      <AgeVerificationGate
        isOpen={true}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    </Form>
  );
}
