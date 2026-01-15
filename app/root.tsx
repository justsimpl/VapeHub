import {
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
  } from "react-router";
  import type { LinksFunction } from "react-router";
  import { useState } from "react";

  import "./tailwind.css";
  import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
  import { trpc, createTRPCClient, createSSRClient } from "./utils/trpc";
  import { Watermark } from "./watermark";
  import { TooltipProvider } from "./components/ui/tooltip";
  import { AuthProvider } from "./utils/auth";
  import { CartProvider } from "./utils/cart";
  import { WishlistProvider } from "./utils/wishlist";
  import { ErrorBoundary } from "./components/ErrorBoundary";
  
  export const links: LinksFunction = () => [
    { rel: "preconnect", href: "https://fonts.googleapis.com" },
    {
      rel: "preconnect",
      href: "https://fonts.gstatic.com",
      crossOrigin: "anonymous",
    },
    {
      rel: "stylesheet",
      href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
    },
  ];
  
  export function Layout({ children }: { children: React.ReactNode }) {
    return (
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta
            name="viewport"
            content="width=device-width,initial-scale=1"
          />
          <Meta />
          <Links />
        </head>
        <body>
          {children}
          <ScrollRestoration />
          <Scripts />
          <Watermark />
        </body>
      </html>
    );
  }

  export default function App() {
    // Create clients in useState - stable across re-renders, fresh per SSR request
    const [queryClient] = useState(() => new QueryClient({
      defaultOptions: {
        queries: {
          refetchOnWindowFocus: false,
          staleTime: 1000 * 60,
        },
      },
    }));

    // Use WebSocket client on client, SSR client on server - no swapping
    const [trpcClient] = useState(() =>
      typeof window !== 'undefined' ? createTRPCClient() : createSSRClient()
    );

    // NOTE: Don't wrap in <Layout> here - React Router automatically uses the exported Layout
    return (
      <ErrorBoundary>
        <trpc.Provider client={trpcClient} queryClient={queryClient}>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <TooltipProvider>
                <CartProvider>
                  <WishlistProvider>
                    <Outlet />
                  </WishlistProvider>
                </CartProvider>
              </TooltipProvider>
            </AuthProvider>
          </QueryClientProvider>
        </trpc.Provider>
      </ErrorBoundary>
    );
  }
  