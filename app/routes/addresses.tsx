import { redirect, data, Form, useNavigation } from 'react-router';
import { AppSidebar } from '~/components/app-sidebar';
import { SiteHeader } from '~/components/site-header';
import { SidebarInset, SidebarProvider } from '~/components/ui/sidebar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '~/components/ui/card';
import { Button } from '~/components/ui/button';
import { Badge } from '~/components/ui/badge';
import { Alert, AlertDescription } from '~/components/ui/alert';
import { MapPin, Plus, Trash2, Star, AlertCircle, CheckCircle2 } from 'lucide-react';
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/addresses';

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

  // Fetch addresses
  const addresses = await caller.address.getAddresses();

  return { user, addresses };
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get('intent') as string;
  const addressId = formData.get('addressId') as string;

  try {
    const caller = await callTrpc(request);

    if (intent === 'delete') {
      await caller.address.deleteAddress({ id: addressId });
      return redirect('/addresses');
    } else if (intent === 'setDefault') {
      await caller.address.setDefaultAddress({ id: addressId });
      return redirect('/addresses');
    }

    return data({ error: 'Invalid action' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to perform action';
    return data({ error: message }, { status: 400 });
  }
}

export default function AddressesPage({ loaderData, actionData }: Route.ComponentProps) {
  const addresses = loaderData.addresses;
  const navigation = useNavigation();
  const isSubmitting = navigation.state === 'submitting';
  const error = (actionData && 'error' in actionData) ? actionData.error : null;

  return (
    <SidebarProvider
      style={{
        "--sidebar-width": "16rem",
        "--header-height": "3.5rem",
      } as React.CSSProperties}
    >
      <AppSidebar variant="inset" />
      <SidebarInset>
        <SiteHeader title="Addresses" />
        <div className="flex flex-1 flex-col gap-6 p-6">
          <div className="max-w-4xl">
            {error && (
              <Alert className="bg-destructive/10 border-destructive/20 mb-4">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <AlertDescription className="text-destructive">
                  {error}
                </AlertDescription>
              </Alert>
            )}

            <Card className="bg-card/50 border-border/50 mb-6">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <div>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MapPin className="h-5 w-5 text-purple-400" />
                    Saved Addresses
                  </CardTitle>
                  <CardDescription>Manage your delivery and billing addresses</CardDescription>
                </div>
                <Button
                  className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                  disabled={isSubmitting}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Address
                </Button>
              </CardHeader>
            </Card>

            {addresses.length === 0 ? (
              <Card className="bg-card/50 border-border/50">
                <CardContent className="pt-6">
                  <div className="text-center py-12">
                    <MapPin className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                    <p className="text-muted-foreground mb-4">
                      No addresses saved yet
                    </p>
                    <Button
                      className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                      disabled={isSubmitting}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Your First Address
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {addresses.map(address => (
                  <Card
                    key={address.id}
                    className="bg-card/50 border-border/50 overflow-hidden"
                  >
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-semibold text-lg">
                              {address.firstName} {address.lastName}
                            </h3>
                            {address.isDefault === 1 && (
                              <Badge className="bg-cyan-500/20 text-cyan-300 border-cyan-500/30">
                                <Star className="h-3 w-3 mr-1" />
                                Default
                              </Badge>
                            )}
                            <Badge variant="outline" className="border-border/50">
                              {address.type === 'both' ? 'Shipping & Billing' : address.type}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {address.street1}
                            {address.street2 && `, ${address.street2}`}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {address.city}, {address.state} {address.zipCode}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {address.phone}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {address.isDefault !== 1 && (
                            <Form method="post" style={{ display: 'contents' }}>
                              <input type="hidden" name="intent" value="setDefault" />
                              <input type="hidden" name="addressId" value={address.id} />
                              <Button
                                variant="outline"
                                size="sm"
                                type="submit"
                                disabled={isSubmitting}
                                className="border-border/50"
                              >
                                <Star className="h-4 w-4 mr-1" />
                                Set Default
                              </Button>
                            </Form>
                          )}
                          <Form method="post" style={{ display: 'contents' }}>
                            <input type="hidden" name="intent" value="delete" />
                            <input type="hidden" name="addressId" value={address.id} />
                            <Button
                              variant="ghost"
                              size="sm"
                              type="submit"
                              disabled={isSubmitting}
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={(e) => {
                                if (!confirm('Are you sure you want to delete this address?')) {
                                  e.preventDefault();
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </Form>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
