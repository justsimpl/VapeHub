import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("signup", "routes/signup.tsx"),
  route("verify-email", "routes/verify-email.tsx"),
  route("verify-email/:token", "routes/verify-email.$token.tsx"),
  route("age-verify", "routes/age-verify.tsx"),
  route("dashboard", "routes/dashboard.tsx"),
  route("design-system", "routes/design-system.tsx"),
  route("products", "routes/products.tsx"),
  route("products/:productId", "routes/products.$productId.tsx"),
  // OAuth routes
  route("auth/github", "routes/auth/github.tsx"),
  route("auth/github/callback", "routes/auth/github.callback.tsx"),
  route("auth/google", "routes/auth/google.tsx"),
  route("auth/google/callback", "routes/auth/google.callback.tsx"),
  // tRPC API
  route("api/trpc/*", "routes/api.trpc.$.tsx"),
  // Catch-all 404
  route("*", "routes/$.tsx"),
] satisfies RouteConfig;
