import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("signup", "routes/signup.tsx"),
  route("forgot-password", "routes/forgot-password.tsx"),
  route("reset-password/:token", "routes/reset-password.$token.tsx"),
  route("verify-email", "routes/verify-email.tsx"),
  route("verify-email/:token", "routes/verify-email.$token.tsx"),
  route("age-verify", "routes/age-verify.tsx"),
  route("dashboard", "routes/dashboard.tsx"),
  route("settings", "routes/settings.tsx"),
  route("addresses", "routes/addresses.tsx"),
  route("payments", "routes/payments.tsx"),
  route("design-system", "routes/design-system.tsx"),
  route("products", "routes/products.tsx"),
  route("products/:productId", "routes/products.$productId.tsx"),
  route("cart", "routes/cart.tsx"),
  route("wishlist", "routes/wishlist.tsx"),
  route("wishlist/shared/:token", "routes/wishlist.shared.$token.tsx"),
  route("checkout", "routes/checkout.tsx"),
  route("checkout/confirmation/:orderId", "routes/checkout.confirmation.$orderId.tsx"),
  // Order tracking
  route("orders", "routes/orders.tsx"),
  route("orders/:orderId", "routes/orders.$orderId.tsx"),
  // Notifications
  route("notifications", "routes/notifications.tsx"),
  // Delivery Partner Dashboard
  route("delivery", "routes/delivery.tsx", [
    index("routes/delivery._index.tsx"),
    route("active", "routes/delivery.active.tsx"),
    route("active/:deliveryId", "routes/delivery.active.$deliveryId.tsx"),
    route("history", "routes/delivery.history.tsx"),
    route("earnings", "routes/delivery.earnings.tsx"),
    route("route/:deliveryId", "routes/delivery.route.$deliveryId.tsx"),
  ]),
  // Admin
  route("admin", "routes/admin.tsx", [
    index("routes/admin._index.tsx"),
    route("orders", "routes/admin.orders.tsx"),
    route("orders/:orderId", "routes/admin.orders.$orderId.tsx"),
    route("shipments", "routes/admin.shipments.tsx"),
    route("deliveries", "routes/admin.deliveries.tsx"),
    route("products", "routes/admin.products.tsx"),
    route("products/:productId", "routes/admin.products.$productId.tsx"),
    route("integrations", "routes/admin.integrations.tsx", [
      index("routes/admin.integrations._index.tsx"),
      route("payments", "routes/admin.integrations.payments.tsx"),
      route("shipping", "routes/admin.integrations.shipping.tsx"),
      route("delivery", "routes/admin.integrations.delivery.tsx"),
      route("messaging", "routes/admin.integrations.messaging.tsx"),
      route("import", "routes/admin.integrations.import.tsx"),
    ]),
    route("analytics", "routes/admin.analytics.tsx", [
      index("routes/admin.analytics._index.tsx"),
      route("activity", "routes/admin.analytics.activity.tsx"),
      route("sales", "routes/admin.analytics.sales.tsx"),
      route("products", "routes/admin.analytics.products.tsx"),
      route("history", "routes/admin.analytics.history.tsx"),
      route("reports", "routes/admin.analytics.reports.tsx"),
    ]),
  ]),
  // OAuth routes
  route("auth/github", "routes/auth/github.tsx"),
  route("auth/github/callback", "routes/auth/github.callback.tsx"),
  route("auth/google", "routes/auth/google.tsx"),
  route("auth/google/callback", "routes/auth/google.callback.tsx"),
  // tRPC API
  route("api/trpc/*", "routes/api.trpc.$.tsx"),
  route("api/health", "routes/api.health.tsx"),
  route("api/stripe/webhook", "routes/api.stripe.webhook.tsx"),
  route("api/shipengine/webhook", "routes/api.shipengine.webhook.tsx"),
  route("api/delivery/webhook", "routes/api.delivery.webhook.tsx"),
  route("api/cloudinary-signature", "routes/api.cloudinary-signature.tsx"),
  // Admin routes - System Health
  route("admin/system-health", "routes/admin.system-health.tsx"),
  // Catch-all 404
  route("*", "routes/$.tsx"),
] satisfies RouteConfig;
