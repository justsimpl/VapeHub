import { redirect, data, Form, useNavigation, Link } from 'react-router';
import { Zap, Shield, CheckCircle } from 'lucide-react';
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
import type { Route } from './+types/reset-password.$token';

export async function action({ request, params }: Route.ActionArgs) {
  const formData = await request.formData();
  const newPassword = formData.get('password') as string;
  const confirmPassword = formData.get('confirm-password') as string;

  if (!newPassword || !confirmPassword) {
    return data({ error: 'Password and confirmation are required' }, { status: 400 });
  }

  if (newPassword.length < 8) {
    return data({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  if (newPassword !== confirmPassword) {
    return data({ error: 'Passwords do not match' }, { status: 400 });
  }

  try {
    const caller = await callTrpc(request);
    await caller.auth.resetPassword({
      token: params.token,
      newPassword,
      confirmPassword,
    });

    return data({
      success: true,
      message: 'Password reset successful! Redirecting to login...',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to reset password';
    return data({ error: message }, { status: 400 });
  }
}

export default function ResetPasswordPage({ actionData, params }: Route.ComponentProps) {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';
  const error = (actionData && 'error' in actionData) ? actionData.error : null;
  const success = (actionData && 'success' in actionData) ? actionData.success : false;

  // Redirect on success after 2 seconds
  if (success) {
    setTimeout(() => {
      window.location.href = '/login';
    }, 2000);
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30 items-center justify-center p-12">
        <div className="max-w-md text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center mx-auto mb-8">
            <CheckCircle className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Create a New Password
          </h2>
          <p className="text-slate-300">
            Choose a strong password with at least 8 characters. Make sure to use a combination of uppercase, lowercase, numbers, and symbols.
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
                Password Reset
              </Badge>
              <h1 className="text-2xl font-bold tracking-tight mb-2">Create a new password</h1>
              <p className="text-muted-foreground text-sm">
                Enter a strong password to secure your account
              </p>
            </div>

            {success ? (
              <div className="space-y-6">
                <div className="bg-emerald-500/10 text-emerald-400 text-sm p-4 rounded-lg text-center border border-emerald-500/20">
                  <p className="font-medium mb-2">Password reset successful!</p>
                  <p className="text-xs text-emerald-300">Redirecting you to login...</p>
                </div>
                <Link to="/login">
                  <Button className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500">
                    Go to Login
                  </Button>
                </Link>
              </div>
            ) : (
              <Form method="post" className="space-y-6">
                <FieldGroup>
                  {error && (
                    <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg text-center border border-destructive/20">
                      {error}
                    </div>
                  )}

                  <Field>
                    <FieldLabel htmlFor="password">New Password</FieldLabel>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      required
                      autoComplete="new-password"
                      className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                      disabled={isSubmitting}
                    />
                    <FieldDescription>
                      Must be at least 8 characters long.
                    </FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="confirm-password">Confirm Password</FieldLabel>
                    <Input
                      id="confirm-password"
                      name="confirm-password"
                      type="password"
                      required
                      autoComplete="new-password"
                      className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                      disabled={isSubmitting}
                    />
                  </Field>

                  <Field>
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                    >
                      {isSubmitting ? 'Resetting password...' : 'Reset Password'}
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
