import { redirect } from 'react-router';
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/verify-email.$token';

export async function loader({ request, params }: Route.LoaderArgs) {
  const token = params.token;

  if (!token) {
    return redirect('/verify-email?error=missing_token');
  }

  try {
    const caller = await callTrpc(request);
    // Verify the email with the provided token
    await caller.auth.verifyEmail({ token });

    // Redirect to age verification after successful email verification
    return redirect('/age-verify');
  } catch (error) {
    // If verification fails, redirect to manual verification page with error
    const errorMessage = error instanceof Error ? encodeURIComponent(error.message) : 'Verification failed';
    return redirect(`/verify-email?error=${errorMessage}`);
  }
}
