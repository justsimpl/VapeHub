import type { MetaFunction } from 'react-router';
import { useNavigate, Link } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/notifications';
import { callTrpc } from '~/utils/trpc.server';
import { redirect } from 'react-router';
import { useFetcher } from 'react-router';
import { Button } from '~/components/ui/button';
import { Card } from '~/components/ui/card';
import {
  Bell,
  Package,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  CheckCheck,
  Settings,
} from 'lucide-react';
import { Switch } from '~/components/ui/switch';
import { Label } from '~/components/ui/label';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '~/components/ui/pagination';

export const meta: MetaFunction = () => {
  return [
    { title: 'Notifications - VapeHub' },
    { name: 'description', content: 'View your order notifications and updates' },
  ];
};

export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  const url = new URL(request.url);
  const page = parseInt(url.searchParams.get('page') || '1');
  const unreadOnly = url.searchParams.get('unreadOnly') === 'true';
  const showSettings = url.searchParams.get('settings') === 'true';

  const result = await caller.notification.getNotifications({
    page,
    limit: 15,
    unreadOnly,
  });

  const unreadCount = await caller.notification.getUnreadCount();
  const preferences = await caller.notification.getPreferences();

  return {
    user,
    notifications: result.notifications,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
    unreadOnly,
    unreadCount: unreadCount.count,
    preferences,
    showSettings,
  };
}

export async function action({ request }: Route.ActionArgs) {
  const caller = await callTrpc(request);
  const { isSignedIn } = await caller.auth.me();

  if (!isSignedIn) {
    return redirect('/login');
  }

  const formData = await request.formData();
  const intent = formData.get('intent');

  if (intent === 'markAsRead') {
    const notificationId = formData.get('notificationId') as string;
    await caller.notification.markAsRead({ notificationId });
    return { success: true };
  }

  if (intent === 'markAllAsRead') {
    await caller.notification.markAllAsRead();
    return { success: true };
  }

  if (intent === 'updatePreferences') {
    const preferences = {
      orderPlacedEmail: formData.get('orderPlacedEmail') === 'true',
      orderConfirmedEmail: formData.get('orderConfirmedEmail') === 'true',
      orderShippedEmail: formData.get('orderShippedEmail') === 'true',
      deliveryEmail: formData.get('deliveryEmail') === 'true',
      orderPlacedPush: formData.get('orderPlacedPush') === 'true',
      orderConfirmedPush: formData.get('orderConfirmedPush') === 'true',
      orderShippedPush: formData.get('orderShippedPush') === 'true',
      deliveryPush: formData.get('deliveryPush') === 'true',
    };
    await caller.notification.updatePreferences(preferences);
    return { success: true };
  }

  return { error: 'Unknown intent' };
}

const NOTIFICATION_ICONS: Record<string, typeof Bell> = {
  order_placed: Package,
  order_confirmed: CheckCircle,
  order_shipped: Truck,
  out_for_delivery: Truck,
  delivered: CheckCircle,
  delivery_failed: XCircle,
};

const NOTIFICATION_COLORS: Record<string, string> = {
  order_placed: 'text-blue-400 bg-blue-500/20',
  order_confirmed: 'text-purple-400 bg-purple-500/20',
  order_shipped: 'text-cyan-400 bg-cyan-500/20',
  out_for_delivery: 'text-orange-400 bg-orange-500/20',
  delivered: 'text-green-400 bg-green-500/20',
  delivery_failed: 'text-red-400 bg-red-500/20',
};

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - new Date(date).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(date));
}

export default function NotificationsPage({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();
  const fetcher = useFetcher();
  const [showSettings, setShowSettings] = useState(false);
  const [preferences, setPreferences] = useState(loaderData.preferences);
  const [isClient, setIsClient] = useState(false);

  // Ensure settings panel only renders on client
  if (typeof window !== 'undefined' && !isClient) {
    setIsClient(true);
    if (loaderData.showSettings) {
      setShowSettings(true);
    }
  }

  const handlePageChange = (page: number) => {
    const params = new URLSearchParams();
    params.set('page', page.toString());
    if (loaderData.unreadOnly) params.set('unreadOnly', 'true');
    if (showSettings) params.set('settings', 'true');
    navigate(`/notifications?${params.toString()}`);
  };

  const toggleUnreadFilter = () => {
    const params = new URLSearchParams();
    if (!loaderData.unreadOnly) params.set('unreadOnly', 'true');
    if (showSettings) params.set('settings', 'true');
    navigate(`/notifications?${params.toString()}`);
  };

  const handlePreferenceChange = (key: string, value: boolean) => {
    setPreferences((prev: typeof preferences) => ({ ...prev, [key]: value }));
  };

  const savePreferences = () => {
    const formData = new FormData();
    formData.set('intent', 'updatePreferences');
    Object.entries(preferences).forEach(([key, value]) => {
      if (typeof value === 'boolean' || typeof value === 'number') {
        formData.set(key, String(!!value));
      }
    });
    fetcher.submit(formData, { method: 'post' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Bell className="w-8 h-8 text-cyan-400" />
              Notifications
            </h1>
            {loaderData.unreadCount > 0 && (
              <p className="text-slate-400 mt-1">
                {loaderData.unreadCount} unread notification{loaderData.unreadCount !== 1 ? 's' : ''}
              </p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowSettings(!showSettings)}
              className={`text-slate-400 hover:text-white ${showSettings ? 'bg-slate-700' : ''}`}
            >
              <Settings className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Settings Panel - only render on client to avoid SSR issues with Switch */}
        {isClient && showSettings && (
          <Card className="bg-slate-800/50 border-slate-700/50 p-6 mb-6">
            <h2 className="text-xl font-semibold text-white mb-4">Notification Preferences</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-slate-400 mb-3">Email Notifications</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="orderPlacedEmail" className="text-slate-300">Order Placed</Label>
                    <Switch
                      id="orderPlacedEmail"
                      checked={!!preferences.orderPlacedEmail}
                      onCheckedChange={(v) => handlePreferenceChange('orderPlacedEmail', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="orderConfirmedEmail" className="text-slate-300">Order Confirmed</Label>
                    <Switch
                      id="orderConfirmedEmail"
                      checked={!!preferences.orderConfirmedEmail}
                      onCheckedChange={(v) => handlePreferenceChange('orderConfirmedEmail', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="orderShippedEmail" className="text-slate-300">Order Shipped</Label>
                    <Switch
                      id="orderShippedEmail"
                      checked={!!preferences.orderShippedEmail}
                      onCheckedChange={(v) => handlePreferenceChange('orderShippedEmail', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="deliveryEmail" className="text-slate-300">Delivery Updates</Label>
                    <Switch
                      id="deliveryEmail"
                      checked={!!preferences.deliveryEmail}
                      onCheckedChange={(v) => handlePreferenceChange('deliveryEmail', v)}
                    />
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-400 mb-3">Push Notifications</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="orderPlacedPush" className="text-slate-300">Order Placed</Label>
                    <Switch
                      id="orderPlacedPush"
                      checked={!!preferences.orderPlacedPush}
                      onCheckedChange={(v) => handlePreferenceChange('orderPlacedPush', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="orderConfirmedPush" className="text-slate-300">Order Confirmed</Label>
                    <Switch
                      id="orderConfirmedPush"
                      checked={!!preferences.orderConfirmedPush}
                      onCheckedChange={(v) => handlePreferenceChange('orderConfirmedPush', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="orderShippedPush" className="text-slate-300">Order Shipped</Label>
                    <Switch
                      id="orderShippedPush"
                      checked={!!preferences.orderShippedPush}
                      onCheckedChange={(v) => handlePreferenceChange('orderShippedPush', v)}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="deliveryPush" className="text-slate-300">Delivery Updates</Label>
                    <Switch
                      id="deliveryPush"
                      checked={!!preferences.deliveryPush}
                      onCheckedChange={(v) => handlePreferenceChange('deliveryPush', v)}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <Button
                onClick={savePreferences}
                className="bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500"
                disabled={fetcher.state !== 'idle'}
              >
                {fetcher.state !== 'idle' ? 'Saving...' : 'Save Preferences'}
              </Button>
            </div>
          </Card>
        )}

        {/* Filter Bar */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex gap-2">
            <Button
              variant={!loaderData.unreadOnly ? 'default' : 'ghost'}
              size="sm"
              onClick={() => navigate('/notifications')}
              className={!loaderData.unreadOnly ? 'bg-cyan-600' : 'text-slate-400'}
            >
              All
            </Button>
            <Button
              variant={loaderData.unreadOnly ? 'default' : 'ghost'}
              size="sm"
              onClick={toggleUnreadFilter}
              className={loaderData.unreadOnly ? 'bg-cyan-600' : 'text-slate-400'}
            >
              Unread
              {loaderData.unreadCount > 0 && (
                <span className="ml-2 px-2 py-0.5 rounded-full bg-red-500 text-white text-xs">
                  {loaderData.unreadCount}
                </span>
              )}
            </Button>
          </div>
          {loaderData.unreadCount > 0 && (
            <fetcher.Form method="post">
              <input type="hidden" name="intent" value="markAllAsRead" />
              <Button
                type="submit"
                variant="ghost"
                size="sm"
                className="text-slate-400 hover:text-white"
                disabled={fetcher.state !== 'idle'}
              >
                <CheckCheck className="w-4 h-4 mr-2" />
                Mark all as read
              </Button>
            </fetcher.Form>
          )}
        </div>

        {/* Notifications List */}
        {loaderData.notifications.length === 0 ? (
          <Card className="bg-slate-800/50 border-slate-700/50 p-8 text-center">
            <Bell className="w-16 h-16 mx-auto text-slate-500 mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">No Notifications</h2>
            <p className="text-slate-400">
              {loaderData.unreadOnly
                ? "You're all caught up! No unread notifications."
                : "You don't have any notifications yet."}
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {loaderData.notifications.map((notification) => {
              const Icon = NOTIFICATION_ICONS[notification.type] || Bell;
              const colorClass = NOTIFICATION_COLORS[notification.type] || 'text-slate-400 bg-slate-500/20';
              const isUnread = notification.read === 0;

              return (
                <Card
                  key={notification.id}
                  className={`border-slate-700/50 p-4 transition-colors ${
                    isUnread
                      ? 'bg-slate-800/80 border-l-4 border-l-cyan-500'
                      : 'bg-slate-800/30'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-2 rounded-lg ${colorClass}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className={`font-semibold ${isUnread ? 'text-white' : 'text-slate-300'}`}>
                            {notification.title}
                          </h3>
                          <p className="text-sm text-slate-400 mt-1">{notification.message}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="text-xs text-slate-500">
                            {formatRelativeTime(notification.createdAt)}
                          </span>
                          {isUnread && (
                            <fetcher.Form method="post">
                              <input type="hidden" name="intent" value="markAsRead" />
                              <input type="hidden" name="notificationId" value={notification.id} />
                              <Button
                                type="submit"
                                variant="ghost"
                                size="sm"
                                className="text-slate-500 hover:text-white h-auto p-1"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                            </fetcher.Form>
                          )}
                        </div>
                      </div>
                      {notification.orderId && (
                        <Link
                          to={`/orders/${notification.orderId}`}
                          className="inline-flex items-center gap-1 mt-2 text-sm text-cyan-400 hover:text-cyan-300"
                        >
                          View Order →
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {loaderData.totalPages > 1 && (
          <div className="mt-8 flex justify-center">
            <Pagination>
              <PaginationContent className="gap-1">
                {loaderData.page > 1 && (
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => handlePageChange(loaderData.page - 1)}
                      className="cursor-pointer"
                    />
                  </PaginationItem>
                )}

                {Array.from({ length: loaderData.totalPages }, (_, i) => i + 1).map((p) => (
                  <PaginationItem key={p}>
                    {p === loaderData.page ? (
                      <span className="px-3 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 text-sm">
                        {p}
                      </span>
                    ) : (
                      <PaginationLink onClick={() => handlePageChange(p)} className="cursor-pointer">
                        {p}
                      </PaginationLink>
                    )}
                  </PaginationItem>
                ))}

                {loaderData.page < loaderData.totalPages && (
                  <PaginationItem>
                    <PaginationNext
                      onClick={() => handlePageChange(loaderData.page + 1)}
                      className="cursor-pointer"
                    />
                  </PaginationItem>
                )}
              </PaginationContent>
            </Pagination>
          </div>
        )}
      </div>
    </div>
  );
}
