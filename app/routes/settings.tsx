import { redirect, data, Form, useNavigation, useFetcher } from 'react-router';
import { AppSidebar } from '~/components/app-sidebar';
import { SiteHeader } from '~/components/site-header';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '~/components/ui/field';
import { Input } from '~/components/ui/input';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { User, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/settings';

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { isSignedIn, user } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  // Check verification status
  const { emailVerified, ageVerified } = await caller.auth.getVerificationStatus();

  if (!emailVerified) {
    return redirect('/verify-email');
  }

  if (!ageVerified) {
    return redirect('/age-verify');
  }

  return { user };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent') as string;

  if (intent === 'updateProfile') {
    const firstName = formData.get('firstName') as string;
    const lastName = formData.get('lastName') as string;

    if (!firstName || !lastName) {
      return data({ error: 'First and last name are required' }, { status: 400 });
    }

    try {
      const caller = await callTrpc(request);
      const updated = await caller.auth.updateProfile({ firstName, lastName });
      return data({ success: true, message: 'Profile updated successfully', user: updated });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      return data({ error: message }, { status: 400 });
    }
  }

  if (intent === 'changePassword') {
    const currentPassword = formData.get('currentPassword') as string;
    const newPassword = formData.get('newPassword') as string;
    const confirmPassword = formData.get('confirmPassword') as string;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return data({ error: 'All password fields are required' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return data({ error: 'New password must be at least 8 characters' }, { status: 400 });
    }

    if (newPassword !== confirmPassword) {
      return data({ error: 'New passwords do not match' }, { status: 400 });
    }

    try {
      const caller = await callTrpc(request);
      await caller.auth.changePassword({ currentPassword, newPassword, confirmPassword });
      return data({
        success: true,
        message: 'Password changed successfully',
        action: 'changePassword',
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to change password';
      return data({ error: message }, { status: 400 });
    }
  }

  return data({ error: 'Invalid action' }, { status: 400 });
}

export default function SettingsPage({ loaderData, actionData }: Route.ComponentProps) {
  const user = loaderData.user;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';

  const isProfileSubmitting =
    navigation.formData?.get('intent') === 'updateProfile' && isSubmitting;
  const isPasswordSubmitting =
    navigation.formData?.get('intent') === 'changePassword' && isSubmitting;

  // Type guard helpers
  const hasError = actionData && 'error' in actionData;
  const hasSuccess = actionData && 'success' in actionData;
  const hasAction = actionData && 'action' in actionData;

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "16rem",
        "--header-height": "3.5rem",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title="Settings" />
        <div className="flex flex-1 flex-col gap-6 p-6">
          <div className="max-w-2xl">
            {/* Profile Section */}
            <Card className="bg-card/50 border-border/50 mb-6">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <User className="h-5 w-5 text-purple-400" />
                  <div>
                    <CardTitle>Profile Information</CardTitle>
                    <CardDescription>Update your name and personal details</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {hasSuccess && !hasAction && (
                  <Alert className="mb-4 bg-emerald-500/10 border-emerald-500/20">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <AlertDescription className="text-emerald-400">
                      {actionData && 'message' in actionData && actionData.message}
                    </AlertDescription>
                  </Alert>
                )}
                {hasError && !hasAction && (
                  <Alert className="mb-4 bg-destructive/10 border-destructive/20">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    <AlertDescription className="text-destructive">
                      {actionData && 'error' in actionData && actionData.error}
                    </AlertDescription>
                  </Alert>
                )}

                <Form method="post" className="space-y-6">
                  <input type="hidden" name="intent" value="updateProfile" />

                  <div className="grid grid-cols-2 gap-4">
                    <Field>
                      <FieldLabel htmlFor="firstName">First Name</FieldLabel>
                      <Input
                        id="firstName"
                        name="firstName"
                        type="text"
                        defaultValue={user?.firstName || ''}
                        required
                        disabled={isProfileSubmitting}
                        className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="lastName">Last Name</FieldLabel>
                      <Input
                        id="lastName"
                        name="lastName"
                        type="text"
                        defaultValue={user?.lastName || ''}
                        required
                        disabled={isProfileSubmitting}
                        className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                      />
                    </Field>
                  </div>

                  <Field>
                    <FieldLabel htmlFor="email">Email Address</FieldLabel>
                    <Input
                      id="email"
                      type="email"
                      value={user?.email || ''}
                      disabled
                      className="bg-card/50 border-border/50 text-muted-foreground"
                    />
                    <FieldDescription>
                      Email cannot be changed. Contact support if you need assistance.
                    </FieldDescription>
                  </Field>

                  <Field>
                    <Button
                      type="submit"
                      disabled={isProfileSubmitting}
                      className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                    >
                      {isProfileSubmitting ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </Field>
                </Form>
              </CardContent>
            </Card>

            {/* Password Section */}
            <Card className="bg-card/50 border-border/50">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Lock className="h-5 w-5 text-cyan-400" />
                  <div>
                    <CardTitle>Change Password</CardTitle>
                    <CardDescription>Update your password to keep your account secure</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {hasSuccess && hasAction && (
                  <Alert className="mb-4 bg-emerald-500/10 border-emerald-500/20">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <AlertDescription className="text-emerald-400">
                      {actionData && 'message' in actionData && actionData.message}
                    </AlertDescription>
                  </Alert>
                )}
                {hasError && hasAction && (
                  <Alert className="mb-4 bg-destructive/10 border-destructive/20">
                    <AlertCircle className="h-4 w-4 text-destructive" />
                    <AlertDescription className="text-destructive">
                      {actionData && 'error' in actionData && actionData.error}
                    </AlertDescription>
                  </Alert>
                )}

                <Form method="post" className="space-y-6">
                  <input type="hidden" name="intent" value="changePassword" />

                  <Field>
                    <FieldLabel htmlFor="currentPassword">Current Password</FieldLabel>
                    <Input
                      id="currentPassword"
                      name="currentPassword"
                      type="password"
                      required
                      disabled={isPasswordSubmitting}
                      className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="newPassword">New Password</FieldLabel>
                    <Input
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      required
                      disabled={isPasswordSubmitting}
                      className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                    />
                    <FieldDescription>
                      Must be at least 8 characters long.
                    </FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="confirmPassword">Confirm New Password</FieldLabel>
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      required
                      disabled={isPasswordSubmitting}
                      className="bg-card border-border focus:border-cyan-500 focus:ring-cyan-500/20"
                    />
                  </Field>

                  <Field>
                    <Button
                      type="submit"
                      disabled={isPasswordSubmitting}
                      className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                    >
                      {isPasswordSubmitting ? 'Changing...' : 'Change Password'}
                    </Button>
                  </Field>
                </Form>
              </CardContent>
            </Card>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
