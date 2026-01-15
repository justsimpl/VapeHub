import { router } from './trpc';
import { todoRouter } from './routers/todo.router';
import { productRouter } from './routers/product.router';
import { chatRouter } from './routers/chat.router';
import { authRouter } from './routers/auth.router';
import { cartRouter } from './routers/cart.router';
import { checkoutRouter } from './routers/checkout.router';
import { dashboardRouter } from './routers/dashboard.router';
import { wishlistRouter } from './routers/wishlist.router';
import { orderRouter } from './routers/order.router';
import { notificationRouter } from './routers/notification.router';
import { adminRouter } from './routers/admin.router';
import { addressRouter } from './routers/address.router';
import { paymentRouter } from './routers/payment.router';
import { integrationsRouter } from './routers/integrations.router';
import { deliveryPartnerRouter } from './routers/delivery-partner.router';

// Define the root router that combines all your sub-routers
export const appRouter = router({
  todo: todoRouter,
  product: productRouter,
  chat: chatRouter,
  auth: authRouter,
  cart: cartRouter,
  checkout: checkoutRouter,
  dashboard: dashboardRouter,
  wishlist: wishlistRouter,
  order: orderRouter,
  notification: notificationRouter,
  admin: adminRouter,
  address: addressRouter,
  payment: paymentRouter,
  integrations: integrationsRouter,
  deliveryPartner: deliveryPartnerRouter,
});

// Export type definition of the API
export type AppRouter = typeof appRouter; 