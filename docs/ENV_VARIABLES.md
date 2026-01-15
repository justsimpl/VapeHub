# Environment Variables Reference

Complete documentation of all environment variables used in the VapeHub e-commerce platform.

## Table of Contents

1. [Core Configuration](#core-configuration)
2. [Database](#database)
3. [Stripe Payment Processing](#stripe-payment-processing)
4. [Shipping Integration](#shipping-integration)
5. [Delivery Services](#delivery-services)
6. [Media & Images](#media--images)
7. [Age Verification](#age-verification)
8. [Chat & Support](#chat--support)
9. [Authentication](#authentication)
10. [Caching](#caching)
11. [Maps](#maps)

## Core Configuration

### NODE_ENV

**Status:** Required
**Default:** `development`
**Values:** `development` | `staging` | `production`
**Description:** Environment mode affecting database connections, logging, and error handling.

```env
NODE_ENV=production
```

**Impact:**
- Production: SSL required for database, enhanced error handling, optimized pool
- Development: Local testing, debug logging, smaller connection pool

### PREDEV_DEPLOYMENT_URL

**Status:** Required
**Default:** `vapehub-924c.pre.dev`
**Description:** Deployment domain used for:
- Vite allowed hosts configuration
- Stripe redirect URLs
- CORS allowed origins
- Email verification links

```env
PREDEV_DEPLOYMENT_URL=vapehub-924c.pre.dev
PREDEV_DEPLOYMENT_URL=https://vapehub.example.com  # With protocol in emails
```

**Security Note:** Used to prevent Vite "Blocked request" errors for deployment domain.

---

## Database

### DATABASE_URL

**Status:** Required
**Format:** `postgresql://user:password@host:port/database`
**Security:** Must use SSL in production
**Description:** PostgreSQL database connection string.

```env
# Development (local)
DATABASE_URL=postgresql://user:password@localhost:5432/vapehub_dev

# Production (Railway)
DATABASE_URL=postgresql://user:password@host.railway.app:5432/db?sslmode=require

# Heroku-style
DATABASE_URL=postgres://user:password@ec2-host.compute-1.amazonaws.com:5432/database_name?sslmode=require
```

**Connection Pool Settings:**
- Development: max 10 connections, 60s idle timeout
- Production: max 20 connections, 30s idle timeout

**Migration:**

```bash
# Validate connection
node -e "require('pg').Client.prototype._query = function(query) { console.log('Connection successful'); };"

# Run migrations
npm run db:push          # Development
npm run db:migrate:prod  # Production
```

---

## Stripe Payment Processing

### STRIPE_SECRET_KEY

**Status:** Required
**Format:** `sk_live_*` (production) or `sk_test_*` (development)
**Security:** CRITICAL - Keep secret, rotate if exposed
**Description:** Stripe API secret key for server-side operations.

```env
# Test key (use for development)
STRIPE_SECRET_KEY=sk_test_4eC39HqLyjWDarhtT1L29EGc

# Production key (never commit)
STRIPE_SECRET_KEY=sk_live_[production_secret_key]
```

**Where to find:**
1. Login to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to Developers → API Keys
3. Reveal Restricted API Keys or Standard Keys

**Restrictions:**
- Limit to production credentials in production environment
- Test keys work in development/staging only
- Rotate key if accidentally exposed

### STRIPE_PUBLISHABLE_KEY

**Status:** Required
**Format:** `pk_live_*` (production) or `pk_test_*` (development)
**Security:** Can be publicly exposed (used client-side)
**Description:** Stripe public key for client-side operations (forms, payment processing).

```env
# Test key
STRIPE_PUBLISHABLE_KEY=pk_test_51LsH2I...

# Production key
STRIPE_PUBLISHABLE_KEY=pk_live_51LsH2I...
```

### STRIPE_WEBHOOK_SECRET

**Status:** Required
**Format:** `whsec_*`
**Security:** Keep secret, rotate after rotation
**Description:** Webhook signing secret for verifying Stripe events.

```env
STRIPE_WEBHOOK_SECRET=whsec_test_secret...
```

**Getting the webhook secret:**
1. Stripe Dashboard → Developers → Webhooks
2. Click webhook endpoint
3. Reveal Signing Secret
4. Copy to environment

**Webhook endpoint:** `POST https://vapehub.example.com/api/stripe/webhook`

**Events monitored:**
- `charge.succeeded`
- `charge.failed`
- `payment_intent.succeeded`
- `charge.refunded`

---

## Shipping Integration

### SHIPENGINE_API_KEY

**Status:** Optional (required for shipping features)
**Format:** `se_*`
**Description:** ShipEngine API key for multi-carrier shipping rates, label creation, and tracking.

```env
SHIPENGINE_API_KEY=se_production_api_key...
```

**Getting the API key:**
1. Login to [ShipEngine Dashboard](https://app.shipengine.com)
2. Go to Settings → API Keys
3. Create or copy API key
4. Choose appropriate rate limit tier

**Supported carriers:**
- USPS
- UPS
- FedEx
- DHL
- Fedex Express
- Fedex Ground

**Features:**
- Real-time shipping rates
- Batch label creation
- Tracking integration
- Address validation

**Configuration example:**

```typescript
// Uses SHIPENGINE_API_KEY automatically
import { ShipEngineClient } from '~/server/integrations/shipengine.server';

const client = new ShipEngineClient({
  apiKey: process.env.SHIPENGINE_API_KEY
});

const rates = await client.getRates(shipmentData);
```

---

## Delivery Services

### UBER_DIRECT_API_KEY

**Status:** Optional (required for Uber deliveries)
**Description:** Uber Direct API key for on-demand local delivery integration in Dallas area.

```env
UBER_DIRECT_API_KEY=your_uber_direct_api_key...
```

**Getting the API key:**
1. Go to [Uber Developer Portal](https://developer.uber.com)
2. Create application for Direct delivery
3. Request production access
4. Generate API credentials

**Capabilities:**
- Real-time delivery quotes
- Order placement
- Live tracking
- Driver communication

### LYFT_API_KEY

**Status:** Optional (required for Lyft deliveries)
**Description:** Lyft API key for local delivery service integration.

```env
LYFT_API_KEY=your_lyft_api_key...
```

### DOORDASH_API_KEY

**Status:** Optional (required for DoorDash deliveries)
**Description:** DoorDash Drive API key for delivery service integration.

```env
DOORDASH_API_KEY=your_doordash_api_key...
```

---

## Media & Images

### CLOUDINARY_CLOUD_NAME

**Status:** Optional (required for image uploads)
**Description:** Cloudinary cloud name for image storage and transformation.

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
```

**Getting the cloud name:**
1. Login to [Cloudinary Dashboard](https://cloudinary.com/console)
2. Find Cloud name in top right or Settings → Account
3. Copy cloud name (format: `abc123xyz`)

### CLOUDINARY_API_KEY

**Status:** Optional (required for image uploads)
**Description:** Cloudinary API key for server-side image operations.

```env
CLOUDINARY_API_KEY=123456789012345
```

**Getting the API key:**
1. Cloudinary Dashboard → Settings → Account
2. Find API Key in API Credentials section
3. Copy key (numeric, long value)

### CLOUDINARY_API_SECRET

**Status:** Optional (required for image uploads)
**Security:** Keep secret
**Description:** Cloudinary API secret for signing requests.

```env
CLOUDINARY_API_SECRET=your_api_secret_here
```

**Getting the API secret:**
1. Same location as API Key
2. Reveal API Secret
3. Keep this completely secret

**Image operations:**
- Product image uploads
- Image optimization (resize, compress)
- Responsive delivery
- CDN distribution

---

## Age Verification

### AGECHECKER_API_KEY

**Status:** Optional (required for age verification)
**Description:** AgeChecker.net API key for age verification compliance.

```env
AGECHECKER_API_KEY=your_agechecker_api_key...
```

**Getting the API key:**
1. Login to [AgeChecker.net](https://agechecker.net)
2. Go to Dashboard → API Settings
3. Generate or copy API key
4. Configure webhook for verification results

**Compliance:**
- Validates customer age before purchase
- Records verification for audit trail
- Integrates with checkout flow
- Required for vape product sales

**Verification process:**
1. User initiates age verification
2. AgeChecker verifies identity
3. Webhook confirms result
4. Purchase allowed/denied based on result

---

## Chat & Support

### KOMMUNICATE_APP_ID

**Status:** Optional (required for chat support)
**Description:** Kommunicate app ID for embedding live chat widget.

```env
KOMMUNICATE_APP_ID=123456789
```

**Getting the app ID:**
1. Login to [Kommunicate Dashboard](https://dashboard.kommunicate.io)
2. Go to Apps → Select your app
3. Find App ID in Settings
4. Copy app ID (numeric value)

### KOMMUNICATE_API_KEY

**Status:** Optional (required for chat support)
**Description:** Kommunicate API key for server-side chat operations.

```env
KOMMUNICATE_API_KEY=your_komunicate_api_key...
```

**Getting the API key:**
1. Same dashboard as App ID
2. Go to Settings → API Keys
3. Generate or copy API key
4. Use for sending automated messages

**Features:**
- Live chat widget
- Bot integration
- Automated responses
- Agent management

**Widget configuration:**

```html
<script>
  (function(d, m){
    var kommunicateSettings = {"appId":"123456789","popupWidget":true};
    var s = document.createElement("script"); s.type = "text/javascript"; s.async = true;
    s.src = "https://widget.kommunicate.io/v2/kommunicate.app";
    var h = document.getElementsByTagName("head")[0]; h.appendChild(s);
  })(document, window);
</script>
```

---

## Authentication

### CLERK_PUBLISHABLE_KEY

**Status:** Optional (leave empty for mock auth)
**Description:** Clerk public key for user authentication.

```env
CLERK_PUBLISHABLE_KEY=pk_test_your_clerk_public_key
```

**Getting the key:**
1. Login to [Clerk Dashboard](https://dashboard.clerk.com)
2. Go to API Keys
3. Copy Publishable Key

**Note:** The app uses custom session-based auth by default. Set Clerk keys only if migrating to Clerk auth.

### CLERK_SECRET_KEY

**Status:** Optional (leave empty for mock auth)
**Security:** Keep secret
**Description:** Clerk secret key for server-side operations.

```env
CLERK_SECRET_KEY=sk_test_your_clerk_secret_key
```

---

## Caching

### REDIS_URL

**Status:** Optional (recommended for production)
**Format:** `redis://user:password@host:port/database`
**Description:** Redis connection URL for caching and session storage.

```env
# Development (local)
REDIS_URL=redis://localhost:6379

# Production (Railway)
REDIS_URL=redis://user:password@host.railway.app:6379

# With password
REDIS_URL=redis://:password@localhost:6379/0
```

**Use cases:**
- Session caching (faster lookups)
- API response caching
- Rate limiting
- Real-time data
- Job queue storage

**Benefits:**
- Reduced database load
- Faster page loads
- Lower latency
- Better scalability

---

## Maps

### MAPBOX_ACCESS_TOKEN

**Status:** Optional (required for map features)
**Description:** Mapbox API token for interactive maps and location services.

```env
MAPBOX_ACCESS_TOKEN=pk_eyJ1IjoieW91ciJ9...
```

**Getting the token:**
1. Login to [Mapbox Studio](https://studio.mapbox.com)
2. Go to Tokens
3. Create or copy Default public token
4. Starts with `pk_`

**Features:**
- Delivery area map visualization
- Store location map
- Route optimization
- Geocoding services

---

## Production Checklist

Before deploying to production, verify:

- [ ] `NODE_ENV=production`
- [ ] All `STRIPE_*` keys are production keys (sk_live_, pk_live_)
- [ ] `DATABASE_URL` includes `sslmode=require`
- [ ] `PREDEV_DEPLOYMENT_URL` is correct production domain
- [ ] All integration API keys are populated
- [ ] Webhook secrets configured
- [ ] No test/placeholder values remain
- [ ] All passwords/secrets hidden from git
- [ ] Environment variables set in deployment platform (Railway)

## Migration Path

When migrating from development to production:

```bash
# 1. Update all credentials to production values
# 2. Copy from .env.example
cp .env.example .env.production

# 3. Edit with production values
nano .env.production

# 4. Set in Railway dashboard (never commit .env.production)
railway environment add < .env.production

# 5. Test health endpoint
curl https://vapehub.example.com/api/health

# 6. Verify in admin dashboard
https://vapehub.example.com/admin/system-health
```

## Troubleshooting

### Missing variable error at startup

```
Environment validation failed:
❌ Missing required environment variable: DATABASE_URL
```

**Solution:** Add the missing variable in `.env` or deployment platform.

### Key format validation failure

```
Invalid STRIPE_SECRET_KEY format. Secret keys must start with sk_
```

**Solution:** Verify you're using the secret key, not the publishable key. Copy directly from Stripe dashboard.

### Integration health check fails

```
Stripe API error: Invalid API Key provided
```

**Solution:**
1. Verify key is correct (copy from dashboard)
2. Check for extra spaces or characters
3. Confirm production vs test key
4. Regenerate key if needed
