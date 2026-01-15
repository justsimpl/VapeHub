import { redirect, data, Form, useNavigation, Link } from 'react-router';
import { Zap, Shield } from 'lucide-react';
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
import type { Route } from './+types/login';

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

  if (!email || !password) {
    return data({ error: 'Email and password are required' }, { status: 400 });
  }

  try {
    const caller = await callTrpc(request);
    const result = await caller.auth.login({ email, password });

    // Check verification status
    const { emailVerified, ageVerified } = await caller.auth.getVerificationStatus();

    // Determine redirect based on verification status
    let redirectPath = '/dashboard';
    if (!emailVerified) {
      redirectPath = '/verify-email';
    } else if (!ageVerified) {
      redirectPath = '/age-verify';
    }

    return redirect(redirectPath, {
      headers: {
        'Set-Cookie': result.sessionCookie,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Login failed';
    return data({ error: message }, { status: 401 });
  }
}

export default function LoginPage({ actionData }: Route.ComponentProps) {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';
  const error = actionData?.error;

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left Panel - Form */}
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
              <h1 className="text-2xl font-bold tracking-tight mb-2">Welcome back</h1>
              <p className="text-muted-foreground text-sm">
                Sign in to your account to continue shopping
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

                <Field>
                  <div className="flex items-center justify-between">
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <Link
                      to="/forgot-password"
                      className="text-sm text-cyan-400 hover:text-cyan-300 transition-colors"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    autoComplete="current-password"
                    className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                  />
                </Field>

                <Field>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                  >
                    {isSubmitting ? 'Signing in...' : 'Sign in'}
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
                    Don&apos;t have an account?{' '}
                    <Link to="/signup" className="text-cyan-400 hover:text-cyan-300 transition-colors">
                      Sign up
                    </Link>
                  </FieldDescription>
                </Field>
              </FieldGroup>
            </Form>

            {/* Age Notice */}
            <p className="mt-8 text-xs text-center text-muted-foreground">
              You must be 21 or older to purchase vape products.
              Age verification required at checkout.
            </p>
          </div>
        </div>
      </div>

      {/* Right Panel - Decorative */}
      <div className="hidden lg:flex lg:flex-1 bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30 items-center justify-center p-12">
        <div className="max-w-md text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center mx-auto mb-8">
            <Zap className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Premium Vape Products
          </h2>
          <p className="text-slate-300">
            Shop the finest selection with fast shipping, free store pickup,
            and same-day delivery in Dallas.
          </p>
        </div>
      </div>
    </div>
  );
}
