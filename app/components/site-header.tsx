import { Link } from "react-router"
import { Bell } from "lucide-react"
import { SidebarTrigger } from "~/components/ui/sidebar"
import { Separator } from "~/components/ui/separator"
import { Button } from "~/components/ui/button"
import { trpc } from "~/utils/trpc"
import { useAuth } from "~/utils/auth"

export function SiteHeader({ title = "Dashboard" }: { title?: string }) {
  const { isSignedIn } = useAuth();

  // Only fetch unread count if user is signed in
  const { data: unreadData } = trpc.notification.getUnreadCount.useQuery(undefined, {
    enabled: isSignedIn && typeof window !== 'undefined',
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const unreadCount = unreadData?.count ?? 0;

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mr-2 h-4" />
      <h1 className="text-sm font-medium">{title}</h1>
      <div className="ml-auto flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          asChild
          className="relative"
        >
          <Link to="/notifications">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-red-500 text-[10px] font-bold text-white flex items-center justify-center">
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </Link>
        </Button>
      </div>
    </header>
  )
}
