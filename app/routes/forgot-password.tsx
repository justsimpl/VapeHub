import { redirect, data, Form, useNavigation, Link } from 'react-router';
import { Zap, Shield, Mail } from 'lucide-react';
import { Button } from '~/components/ui/button';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '~/components/ui/field';
import { Input } from '~/components/ui/input';
import { Badge } from '~/components/ui/badge';
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/forgot-password';

export async function loader({ request }: Route.LoaderArgs) {
  // If already logged in, redirect to dashboard
  const caller = await callTrpc(request);
  const session = await caller.auth.me();
  if (session.isSignedIn) {
    return redirect('/dashboard');
  }
  return {};
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const email = formData.get('email') as string;

  if (!email) {
    return data({ error: 'Email is required' }, { status: 400 });
  }

  try {
    const caller = await callTrpc(request);
    await caller.auth.requestPasswordReset({ email });

    return data({
      success: true,
      message: 'If an account exists with this email, you will receive password reset instructions.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to request password reset';
    return data({ error: message }, { status: 400 });
  }
}

export default function ForgotPasswordPage({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';
  const error = (actionData && 'error' in actionData) ? actionData.error : null;
  const success = (actionData && 'success' in actionData) ? actionData.success : false;
  const message = (actionData && 'message' in actionData) ? actionData.message : null;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30 items-center justify-center p-12">
        <div className="max-w-md text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center mx-auto mb-8">
            <Mail className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Reset Your Password
          </h2>
          <p className="text-slate-300">
            We'll send you a link to reset your password. Just enter your email address and check your inbox.
          </p>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex flex-col p-6 md:p-10">
        {/* Header */}
        <div className="flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold">VapeHub</span>
          </Link>
        </div>

        {/* Form Container */}
        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-sm">
            <div className="mb-8 text-center">
              <Badge className="bg-gradient-to-r from-purple-600 to-cyan-600 text-white border-0 mb-4">
                <Shield className="w-3 h-3 mr-1" />
                Password Recovery
              </Badge>
              <h1 className="text-2xl font-bold tracking-tight mb-2">Forgot your password?</h1>
              <p className="text-muted-foreground text-sm">
                Enter the email address associated with your account and we'll send you a link to reset your password.
              </p>
            </div>

            {success && (
              <div className="bg-emerald-500/10 text-emerald-400 text-sm p-4 rounded-lg text-center border border-emerald-500/20 mb-6">
                <p className="font-medium mb-2">Check your email</p>
                <p className="text-xs text-emerald-300">{message}</p>
              </div>
            )}

            <Form method="post" className="space-y-6">
              <FieldGroup>
                {error && (
                  <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg text-center border border-destructive/20">
                    {error}
                  </div>
                )}

                <Field>
                  <FieldLabel htmlFor="email">Email Address</FieldLabel>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                    className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                    disabled={success}
                  />
                  <FieldDescription>
                    We'll send a password reset link to this email address.
                  </FieldDescription>
                </Field>

                <Field>
                  <Button
                    type="submit"
                    disabled={isSubmitting || success}
                    className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                  >
                    {isSubmitting ? 'Sending...' : success ? 'Email Sent' : 'Send Reset Link'}
                  </Button>
                </Field>

                <Field>
                  <FieldDescription className="text-center">
                    Remember your password?{' '}
                    <Link to="/login" className="text-cyan-400 hover:text-cyan-300 transition-colors">
                      Sign in
                    </Link>
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </Form>

            {/* Help Text */}
            <p className="mt-8 text-xs text-center text-muted-foreground">
              Having trouble? <a href="#" className="text-cyan-400 hover:text-cyan-300">Contact support</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
