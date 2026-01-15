# React Router v7 + tRPC + Drizzle App

## Stack
- **Framework**: React Router v7 (formerly Remix) + Vite
- **API**: tRPC (type-safe RPCs)
- **Database**: PostgreSQL + Drizzle ORM
- **UI**: React 18, Tailwind CSS, shadcn/ui
- **Real-time**: WebSocket + tRPC subscriptions
- **Auth**: Custom (bcrypt + sessions + Arctic OAuth)

** BE AWARE THAT OUR STACK IS SSR AND MIGHT INTRODUCE ISSUES RELATED

## ⚠️ FIRST PRIORITY: Dev Server on Port 3000

**Before doing ANY work, ensure the dev server is running correctly on port 3000.**

### Startup Check (RUN THIS FIRST)
```bash
# Check what's running on common ports
fuser 3000/tcp 3001/tcp 3002/tcp 5173/tcp 2>/dev/null || echo "No servers running"

# If port 3000 is free, start the dev server
fuser 3000/tcp 2>/dev/null && echo "✅ Dev server running on port 3000" || (cd /workspace && bun run dev)
```

### If Server is on Wrong Port (3001, 5173, etc.)
```bash
# Kill ALL dev servers and restart on correct port (fuser multi-port: ~40ms vs 300ms+ for 12 lsof calls)
fuser -k 3000/tcp 3001/tcp 5173/tcp 2>/dev/null || true
cd /workspace && bun run dev
```

### Rules
1. **Port 3000 is the ONLY exposed port** - other ports won't be accessible to users
2. **Only ONE dev server** should run at a time - multiple servers cause port conflicts
3. **Always verify** before browser testing - if server is on wrong port, tests will fail
4. **Don't start a new server** if one is already running on 3000 - HMR handles reloads


## Structure
```
app/
├── routes.ts              # Route config (add routes here first)
├── routes/                # Route modules (loaders, actions, components)
│   └── auth/              # OAuth routes (github, google)
├── components/ui/         # shadcn/ui components
├── server/
│   ├── trpc/routers/      # tRPC procedures
│   └── oauth.server.ts    # OAuth helpers (Arctic)
├── db/schema/             # Drizzle schemas (incl. auth.ts)
└── utils/                 # trpc.ts, auth.tsx, emitter.server.ts
```

## IMPORTANT: PRESET TEMPLATE ROUTES (LOGIC/NAVIGATION MUST BE UPDATED TO USERS CONTEXT)
- routes/home.tsx (landing page), login.tsx, signup.tsx (auth and redirects to dashboard), routes/dashboard.tsx  (placeholder template dashboard, should have subroutes once user is logged in such as dashboard/settings or dashboard/users)

## RULES FOR TEMPLATE ROUTES
- If using `dashboard.tsx` you must make sure the user is redirected to the correct place after login and that dashboard has subroutes nested using either Outlet or direct sub routes
- For Auth pay attention to which routes need to be protected by auth and not. If you use the dashboard.tsx then it should be protected by default any subroute.
 - home.tsx should be the marketing landing page entry point, unless the app is a single page application that gets right into the action
 - in home.tsx make sure you don't include the design system link routed it should be exactly what's necessary for the user's context

## Key Patterns

**Routes**: Define in `routes.ts`, implement in `routes/*.tsx`. Use `Route.LoaderArgs` types from `./+types/routeName`.

**Loaders**: Fetch data server-side before rendering. Use `callTrpc(request)` for type-safe data access. Access data via `loaderData` prop (React Router v7 pattern, not `useLoaderData` hook).

```tsx
import { callTrpc } from '~/utils/trpc.server';
import type { Route } from './+types/myRoute';

// Server-side data fetching via tRPC (no HTTP overhead)
export async function loader({ request, params }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const todos = await caller.todo.getAll();
  return { todos, count: todos.length };
}

// Component receives loaderData as prop
export default function MyRoute({ loaderData }: Route.ComponentProps) {
  return <div>Loaded {loaderData.count} todos</div>;
}
```

Key loader patterns:
- Always use `callTrpc(request)` for data access (type-safe, no HTTP overhead)
- Throw `Response` or use `redirect()` for error/auth handling
- Return plain objects (automatically serialized)

**tRPC**: Define procedures in `server/trpc/routers/`, register in `root.ts`. Use `trpc.router.procedure.useQuery()` client-side.

**Database**: Schemas in `db/schema/`, queries via `db.select().from(table)`.

**SSR Safety**: Always use `enabled: isClient` for client-only queries/subscriptions, AVOID window and document in SSR routes

**Server-side tRPC**: Use `callTrpc(request)` for direct RPC in loaders (no HTTP overhead).

**Actions & Forms**: Use React Router's `action` function for form submissions. Define `export async function action({ request }: Route.ActionArgs)` in route files. Use `<Form method="post">` for progressive enhancement or `useFetcher()` for non-navigation submissions.

```tsx
// Route action
export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const intent = formData.get("intent");
  // Handle mutation, return data or redirect
  return { success: true };
}

// Component - navigating form
<Form method="post"><button name="intent" value="delete">Delete</button></Form>

// Component - non-navigating (fetcher)
const fetcher = useFetcher();
<fetcher.Form method="post">...</fetcher.Form>
```

**Navigation**: Use `useNavigate()` for programmatic navigation, `<Link to="/path">` for links, `redirect()` from loaders/actions.

**Auth**: Custom session-based auth (bcrypt + cookies) with Arctic OAuth.

**Routes**: `/login`, `/signup`, `/dashboard` (protected), `/auth/github`, `/auth/google`

**Flow**: Auth → `/dashboard`. Protected routes redirect to `/login` if not signed in.

## Test User (IMPORTANT)

A test user is seeded into the database for development and testing. **Use these credentials whenever you need to log in:**

```
Email:    test@test.com
Password: test123
```

The test user is created during `bun run db:seed` or `bun run db:reset`. If the database was reset, run one of these commands to recreate the test user.

```tsx
// Client-side (any component)
const { isSignedIn, user, signOut } = useAuth();

// Server-side (loaders) - use for protected routes
export async function loader({ request }: Route.LoaderArgs) {
  const caller = await callTrpc(request);
  const { user, isSignedIn } = await caller.auth.me();
  if (!isSignedIn) return redirect('/login');
  return { user };
}
```

**Files**:
- `db/schema/auth.ts` - users, sessions, oauth_accounts tables
- `server/oauth.server.ts` - Arctic OAuth + `handleOAuthCallback()`
- `routes/auth/` - OAuth routes (github, google)
- `utils/auth.tsx` - AuthProvider + useAuth hook

**OAuth env vars** (optional, OAuth buttons hidden if not set):
```
GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET
GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI
```

**Add new OAuth provider**:
1. Add provider to `server/oauth.server.ts`
2. Create `routes/auth/[provider].tsx` + `[provider].callback.tsx`
3. Call `handleOAuthCallback(provider, id, { email, name, avatarUrl })`


## Commands
```bash
bun run dev        # Clean restart + start dev server (port 3000)
bun run dev:quick  # Quick start without cleanup
bun run clean      # Kill processes and clear caches only
bun run typecheck  # Fast tsgo only (use this one)
bun run typecheck:full  # Regenerate route types + tsgo (after route changes)
bun run typegen    # Just regenerate route types
bun run dev        # Start dev server (port 3000) - USE HMR, DON'T RESTART
bun run typecheck  # Type check (~2-3s first, ~1s after with cache)
bun run db:push    # Push schema to database
bun run db:reset   # Reset database (wipe + push + seed)
```

**Typecheck is expensive** — only run as a final step before testing, not after every edit. The dev server auto-regenerates route types, so `typecheck` (tsc only) is usually sufficient.

## Important Notes
- `home.tsx` is a placeholder - replace with actual entry point, dashboard.tsx and signup.tsx / login.tsx are all placeholders and need to be updated with the users app context.
- Bind servers to `0.0.0.0` and port `3000` only (not localhost) for Kubernetes access

# for Client only modules/functionality that dont work well with our SSR app - such as pigeon-map for rendering maps or certain analytics tracking frameworks for example use the following pattern:

You may have a file or dependency that uses module side effects in the browser. You can use *.client.ts on file names or nest files within .client directories to force them out of server bundles.

when using this pattern always lazy load the client side module such as this:

const MemorialMap = lazy(() =>
  import('~/components/MemorialMap.client').then(m => ({
    default: m.MemorialMap
  }))
);

then use in parent component with Suspense like this example:
export default function MemorialsPage({ loaderData }: Route.ComponentProps) {
  return (
    <div className="h-screen w-full overflow-hidden bg-background dark:bg-background">
      <Suspense fallback={<div className="h-full w-full flex items-center justify-center bg-background dark:bg-background"><div className="text-center"><p className="text-neutral-400 mb-2">Loading memorial map...</p></div></div>}>
        <MemorialMap />
      </Suspense>
    </div>
  );
}

---

## Design System & Aesthetic Guidelines

### Brand Identity: VapeHub
Premium vape e-commerce with a dark, modern aesthetic. Target audience: 21+ adults seeking quality vape products.

### Color Palette
- **Primary**: Deep Purple (#6B21A8 / purple-700) - Trust, premium quality
- **Secondary**: Cyan (#06B6D4 / cyan-500) - Modern, tech-forward
- **Accent**: Neon Pink (#EC4899 / pink-500) - Energy, call-to-action highlights
- **Background**: Dark Slate (#0F172A / slate-900) - Sophisticated base
- **Surface**: Slate (#1E293B / slate-800) - Cards, elevated surfaces
- **Success**: Emerald (#10B981) | **Warning**: Amber (#F59E0B) | **Error**: Red (#EF4444)

### Design Principles
1. **Dark-first design**: All pages default to dark theme for premium feel
2. **Glass-morphism**: Use `bg-white/5 backdrop-blur-xl border border-white/10` for cards
3. **Neon accents**: Subtle glow effects on CTAs using `shadow-[0_0_20px_rgba(6,182,212,0.3)]`
4. **Gradient heroes**: Use `bg-gradient-to-br from-purple-900/50 via-slate-900 to-cyan-900/30`
5. **Age-gate awareness**: Prominent 21+ notices, compliance messaging in footers

### Typography
- **Headings**: font-bold, tracking-tight
- **Body**: text-slate-300 for readable contrast on dark
- **Small/Muted**: text-slate-400 or text-slate-500

### Component Patterns
- **Buttons Primary**: `bg-gradient-to-r from-purple-600 to-cyan-600 hover:from-purple-500 hover:to-cyan-500`
- **Buttons Secondary**: `bg-white/10 hover:bg-white/20 border border-white/20`
- **Cards**: `bg-slate-800/50 backdrop-blur border border-slate-700/50 rounded-xl`
- **Inputs**: `bg-slate-800 border-slate-700 focus:border-cyan-500 focus:ring-cyan-500/20`

### CSS Variable Naming
All theme colors use HSL format in CSS variables for flexibility:
```css
--vape-primary: 271 81% 40%;      /* Purple */
--vape-secondary: 187 94% 43%;    /* Cyan */
--vape-accent: 330 81% 60%;       /* Pink */
```

---

## 🔧 Bug Investigation Protocol

**When asked to "debug", "investigate", or "fix" an issue:**

1. **Diagnose** the root cause thoroughly
2. **Immediately implement the fix** - NEVER stop at just diagnosis
3. **Verify** the fix works via browser/tests
4. Only report back **after the fix is confirmed working**

⚠️ **Do NOT produce debug summaries and stop** - always follow through with the actual fix.

```
❌ WRONG: Diagnose issue → Write "DEBUG FINDINGS" summary → Stop
✅ RIGHT: Diagnose issue → Make code changes to fix it → Verify fix → Report success
```
