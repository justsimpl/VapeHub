import { redirect, data, Form, useNavigation, Link } from 'react-router';
import { Zap, Shield, Check } from 'lucide-react';
import { Button } from '~/components/ui/button';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from '~/components/ui/field';
import { Input } from '~/components/ui/input';
import { Badge } from '~/components/ui/badge';
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/signup';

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
  const password = formData.get('password') as string;
  const confirmPassword = formData.get('confirm-password') as string;
  const ageVerified = formData.get('age-verified') === 'on';
  const termsAccepted = formData.get('terms-accepted') === 'on';

  if (!email || !password) {
    return data({ error: 'Email and password are required' }, { status: 400 });
  }

  if (password !== confirmPassword) {
    return data({ error: 'Passwords do not match' }, { status: 400 });
  }

  if (password.length < 8) {
    return data({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  if (!ageVerified) {
    return data({ error: 'You must confirm you are 21 or older to create an account' }, { status: 400 });
  }

  if (!termsAccepted) {
    return data({ error: 'You must accept the terms of service' }, { status: 400 });
  }

  try {
    const caller = await callTrpc(request);
    const result = await caller.auth.signup({ email, password });

    // Redirect to email verification with session cookie
    return redirect('/verify-email', {
      headers: {
        'Set-Cookie': result.sessionCookie,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Signup failed';
    return data({ error: message }, { status: 400 });
  }
}

export default function SignupPage({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';
  const error = actionData?.error;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Decorative */}
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30 items-center justify-center p-12">
        <div className="max-w-md">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center mb-8">
            <Zap className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Join VapeHub Today
          </h2>
          <p className="text-slate-300 mb-8">
            Create an account to access exclusive deals, track orders, and enjoy personalized recommendations.
          </p>
          <ul className="space-y-3">
            {[
              'Free shipping on orders over $75',
              'Same-day delivery in Dallas',
              'Exclusive member discounts',
              'Order tracking & history'
            ].map((feature) => (
              <li key={feature} className="flex items-center gap-3 text-slate-300">
                <div className="w-5 h-5 rounded-full bg-cyan-500/20 flex items-center justify-center">
                  <Check className="w-3 h-3 text-cyan-400" />
                </div>
                {feature}
              </li>
            ))}
          </ul>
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
                21+ Only
              </Badge>
              <h1 className="text-2xl font-bold tracking-tight mb-2">Create your account</h1>
              <p className="text-muted-foreground text-sm">
                Enter your details to get started
              </p>
            </div>

            <Form method="post" className="space-y-6">
              <FieldGroup>
                {error && (
                  <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg text-center border border-destructive/20">
                    {error}
                  </div>
                )}

                <Field>
                  <FieldLabel htmlFor="email">Email</FieldLabel>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    required
                    autoComplete="email"
                    className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                  />
                </Field>

                <div className="grid grid-cols-2 gap-4">
                  <Field>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <Input
                      id="password"
                      name="password"
                      type="password"
                      required
                      autoComplete="new-password"
                      className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="confirm-password">Confirm</FieldLabel>
                    <Input
                      id="confirm-password"
                      name="confirm-password"
                      type="password"
                      required
                      autoComplete="new-password"
                      className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                    />
                  </Field>
                </div>
                <FieldDescription className="text-xs">
                  Must be at least 8 characters long.
                </FieldDescription>

                {/* Age Verification Checkbox */}
                <div className="space-y-4 pt-2">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                    <input
                      type="checkbox"
                      id="age-verified"
                      name="age-verified"
                      className="mt-1 h-4 w-4 rounded border-purple-500/50 bg-transparent text-purple-600 focus:ring-purple-500 focus:ring-offset-0"
                    />
                    <label
                      htmlFor="age-verified"
                      className="text-sm cursor-pointer"
                    >
                      <span className="font-medium text-purple-300">Age Verification</span>
                      <p className="text-muted-foreground text-xs mt-0.5">
                        I confirm that I am 21 years of age or older. Age verification will be required at checkout.
                      </p>
                    </label>
                  </div>

                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      id="terms-accepted"
                      name="terms-accepted"
                      className="mt-1 h-4 w-4 rounded border-border bg-transparent text-cyan-600 focus:ring-cyan-500 focus:ring-offset-0"
                    />
                    <label
                      htmlFor="terms-accepted"
                      className="text-sm text-muted-foreground cursor-pointer"
                    >
                      I agree to the{' '}
                      <a href="#" className="text-cyan-400 hover:text-cyan-300">Terms of Service</a>
                      {' '}and{' '}
                      <a href="#" className="text-cyan-400 hover:text-cyan-300">Privacy Policy</a>
                    </label>
                  </div>
                </div>

                <Field>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                  >
                    {isSubmitting ? 'Creating account...' : 'Create account'}
                  </Button>
                </Field>

                <FieldSeparator>Or continue with</FieldSeparator>

                <Field className="grid grid-cols-2 gap-4">
                  <a href="/auth/github">
                    <Button variant="outline" type="button" className="h-10 w-full border-border hover:bg-card hover:border-cyan-500/50">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4 mr-2">
                        <path
                          d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
                          fill="currentColor"
                        />
                      </svg>
                      GitHub
                    </Button>
                  </a>
                  <a href="/auth/google">
                    <Button variant="outline" type="button" className="h-10 w-full border-border hover:bg-card hover:border-cyan-500/50">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4 mr-2">
                        <path
                          d="M12.48 10.92v3.28h7.84c-.24 1.84-.853 3.187-1.787 4.133-1.147 1.147-2.933 2.4-6.053 2.4-4.827 0-8.6-3.893-8.6-8.72s3.773-8.72 8.6-8.72c2.6 0 4.507 1.027 5.907 2.347l2.307-2.307C18.747 1.44 16.133 0 12.48 0 5.867 0 .307 5.387.307 12s5.56 12 12.173 12c3.573 0 6.267-1.173 8.373-3.36 2.16-2.16 2.84-5.213 2.84-7.667 0-.76-.053-1.467-.173-2.053H12.48z"
                          fill="currentColor"
                        />
                      </svg>
                      Google
                    </Button>
                  </a>
                </Field>

                <Field>
                  <FieldDescription className="text-center">
                    Already have an account?{' '}
                    <Link to="/login" className="text-cyan-400 hover:text-cyan-300 transition-colors">
                      Sign in
                    </Link>
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}
