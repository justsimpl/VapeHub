import { redirect, data, Form, useNavigation, Link, useSearchParams } from 'react-router';
import { useState, useEffect } from 'react';
import { Zap, Shield, CheckCircle2, AlertCircle } from 'lucide-react';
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
import type { Route } from './+types/verify-email';

export async function loader({ request }: Route.LoaderArgs) {
  // If not logged in, redirect to login
  const caller = await callTrpc(request);
  const session = await caller.auth.me();
  if (!session.isSignedIn) {
    return redirect('/login');
  }

  // If already email verified, redirect to age verification
  const { emailVerified } = await caller.auth.getVerificationStatus();
  if (emailVerified) {
    return redirect('/age-verify');
  }

  return {};
}

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== 'POST') {
    return { error: 'Invalid request' };
  }

  const formData = await request.formData();
  const token = formData.get('token') as string;

  if (!token) {
    return data({ error: 'Verification code is required' }, { status: 400 });
  }

  try {
    const caller = await callTrpc(request);
    await caller.auth.verifyEmail({ token });

    // Redirect to age verification after successful email verification
    return redirect('/age-verify');
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Email verification failed';
    return data({ error: message }, { status: 400 });
  }
}

export default function VerifyEmailPage({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const isSubmitting = navigation.state === 'submitting';
  const error = actionData?.error;
  const [code, setCode] = useState('');
  const [timeLeft, setTimeLeft] = useState(24 * 60); // 24 hours in minutes
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (error?.includes('expired')) {
      setSuccess(false);
    }
  }, [error]);

  // Handle countdown timer
  useEffect(() => {
    if (timeLeft <= 0) return;

    const interval = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTimeLeft = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30 items-center justify-center p-12">
        <div className="max-w-md">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center mb-8">
            <Zap className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Verify Your Email
          </h2>
          <p className="text-slate-300">
            We've sent a verification code to your email address. Enter it below to verify your account and continue.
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
            {!success ? (
              <>
                <div className="mb-8 text-center">
                  <Badge className="bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-0 mb-4">
                    <Shield className="w-3 h-3 mr-1" />
                    Email Verification
                  </Badge>
                  <h1 className="text-2xl font-bold tracking-tight mb-2">Verify your email</h1>
                  <p className="text-muted-foreground text-sm">
                    Enter the verification code we sent to your email
                  </p>
                </div>

                <Form method="post" className="space-y-6">
                  <FieldGroup>
                    {error && (
                      <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg border border-destructive/20 flex items-start gap-2">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                        <div>{error}</div>
                      </div>
                    )}

                    <Field>
                      <FieldLabel htmlFor="token">Verification Code</FieldLabel>
                      <Input
                        id="token"
                        name="token"
                        type="text"
                        placeholder="Enter your 32-character code"
                        value={code}
                        onChange={(e) => setCode(e.target.value.toUpperCase())}
                        required
                        maxLength={64}
                        className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20 font-mono text-sm"
                      />
                      <FieldDescription className="text-xs">
                        The code expires in {formatTimeLeft(timeLeft)}
                      </FieldDescription>
                    </Field>

                    <Field>
                      <Button
                        type="submit"
                        disabled={isSubmitting || !code}
                        className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                      >
                        {isSubmitting ? 'Verifying...' : 'Verify Email'}
                      </Button>
                    </Field>

                    <Field>
                      <FieldDescription className="text-center">
                        Didn&apos;t receive a code?{' '}
                        <button
                          type="button"
                          className="text-cyan-400 hover:text-cyan-300 transition-colors"
                          disabled={isSubmitting}
                        >
                          Resend
                        </button>
                      </FieldDescription>
                    </Field>
                  </FieldGroup>
                </Form>

                <p className="mt-8 text-xs text-center text-muted-foreground">
                  Check your spam folder if you don&apos;t see the email.
                </p>
              </>
            ) : (
              <div className="text-center space-y-6">
                <div className="flex justify-center">
                  <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                  </div>
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-tight mb-2">Email Verified!</h2>
                  <p className="text-muted-foreground">
                    Your email has been successfully verified.
                  </p>
                </div>
                <Button
                  onClick={() => window.location.href = '/age-verify'}
                  className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                >
                  Continue to Age Verification
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
