# VapeHub Production Deployment Guide

## Overview

This guide covers deploying the VapeHub e-commerce platform to production using Railway, with comprehensive CI/CD pipelines, secure infrastructure, and monitoring.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Railway Deployment](#railway-deployment)
4. [SSL/TLS Configuration](#ssltls-configuration)
5. [CI/CD Pipeline](#cicd-pipeline)
6. [Secrets Management](#secrets-management)
7. [Database Migrations](#database-migrations)
8. [Monitoring & Alerting](#monitoring--alerting)
9. [Troubleshooting](#troubleshooting)
10. [Rollback Procedures](#rollback-procedures)

## Prerequisites

- Node.js 18+ installed locally
- Railway account with active team
- PostgreSQL database provisioned
- Git repository connected to Railway
- All third-party API credentials obtained:
  - Stripe API keys
  - ShipEngine API key
  - Cloudinary credentials
  - Uber Direct API key
  - Kommunicate credentials
  - AgeChecker API key

## Environment Setup

### 1. Configure Environment Variables

Create a `.env.production` file in the root directory with all required credentials:

```bash
# Copy the template
cp .env.example .env.production

# Edit with production values
nano .env.production
```

**Critical Variables for Production:**
- `DATABASE_URL` - PostgreSQL connection string with SSL
- `STRIPE_SECRET_KEY` - Production Stripe secret key
- `STRIPE_PUBLISHABLE_KEY` - Production public key
- `STRIPE_WEBHOOK_SECRET` - Webhook signing secret
- `NODE_ENV=production` - Must be set to production
- `PREDEV_DEPLOYMENT_URL` - Your deployment domain

### 2. Environment Validation

The application validates all required environment variables on startup:

```bash
# Validation runs automatically when the server starts
# Check logs for validation results:
npm run start:prod  # in development
```

If validation fails, you'll see clear error messages indicating missing variables.

## Railway Deployment

### 1. Initial Setup

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login to Railway
railway login

# Initialize project (if not already done)
railway init
```

### 2. Deploy to Railway

The `railway.json` file defines deployment configuration:

```bash
# Deploy current branch
railway up

# Deploy from GitHub
# (Railway will automatically trigger builds on commits)
```

### 3. Railway Configuration

Railway uses the `railway.json` file which specifies:

```json
{
  "build": {
    "builder": "nixpacks",
    "buildCommand": "npm run build"
  },
  "deploy": {
    "startCommand": "npm run start:prod",
    "healthchecks": {
      "endpoint": "/api/health"
    }
  }
}
```

**Key Settings:**
- **Builder**: Nixpacks automatically detects Node.js
- **Build Command**: Compiles React Router app
- **Start Command**: Runs production server
- **Health Check**: Endpoint `/api/health` (30s interval, 3 failure threshold)

### 4. Set Production Secrets in Railway

In Railway dashboard:

1. Go to your project
2. Variables tab
3. Add each variable from `.env.production`:

```
DATABASE_URL=postgresql://...
STRIPE_SECRET_KEY=sk_live_...
NODE_ENV=production
(etc)
```

**Important:** Never commit `.env.production` to git. Use Railway's secrets manager.

### 5. Domain Configuration

```bash
# In Railway dashboard:
1. Go to Settings > Domains
2. Add custom domain (e.g., vapehub.example.com)
3. Configure DNS CNAME record pointing to Railway
4. SSL certificate auto-issued within minutes
```

## SSL/TLS Configuration

### Railway Auto-SSL

Railway automatically provisions and renews SSL certificates:

- **Certificate**: Free Let's Encrypt certificate
- **Renewal**: Automatic before expiration
- **Duration**: Configured for 90-day certificates

### Verification

```bash
# Check SSL status
curl -I https://vapehub.example.com
# Should show: HTTP/1.1 200 OK

# Verify certificate
openssl s_client -connect vapehub.example.com:443
```

### Database SSL

The application connects to PostgreSQL with SSL:

```env
# DATABASE_URL includes sslmode=require in production
DATABASE_URL=postgresql://user:pass@host:5432/db?sslmode=require
```

## CI/CD Pipeline

### GitHub Actions (Recommended)

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run typecheck
      - run: npm run test:run

  deploy:
    needs: test
    if: github.ref == 'refs/heads/main' && github.event_name == 'push'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: railway-app/deploy-action@v1
        with:
          token: ${{ secrets.RAILWAY_TOKEN }}
```

### Railway Native CI/CD

1. Connect GitHub repository to Railway
2. Enable "Deploy on push" in Railway dashboard
3. Pipeline runs automatically on commits:
   - Build stage: `npm run build`
   - Deploy stage: `npm run start:prod`
   - Health check: Validates `/api/health` endpoint

## Secrets Management

### Storage

**Never commit secrets to git.** Use Railway's built-in secrets manager:

1. Railway Dashboard → Project → Variables
2. Mark sensitive variables as secrets
3. Values encrypted at rest and in transit

### Rotation

For rotating credentials:

1. Generate new credentials in third-party service
2. Update in Railway Variables
3. Restart deployment
4. Verify health checks pass
5. Deactivate old credentials

### Audit

Railway logs all secret access:

```bash
# View Railway activity logs
railway logs --service api
```

## Database Migrations

### Production Migrations

```bash
# Run migrations against production database
npm run db:migrate:prod
```

**Before migrations:**
1. Backup production database
2. Test on staging environment
3. Plan downtime window

### Backup Strategy

```bash
# Automated daily backups via Railway
# Configure in Railway dashboard:
# Settings → Database → Backups → Enable automated backups

# Manual backup
pg_dump $DATABASE_URL > backup.sql

# Restore from backup
psql $DATABASE_URL < backup.sql
```

## Monitoring & Alerting

### Health Check Endpoint

The `/api/health` endpoint monitors system status:

```bash
# Check endpoint
curl https://vapehub.example.com/api/health

# Response example
{
  "status": "healthy",
  "timestamp": "2024-01-15T12:00:00Z",
  "services": {
    "database": {
      "status": "healthy",
      "name": "PostgreSQL Database"
    },
    "stripe": {
      "status": "healthy",
      "name": "Stripe"
    },
    "shipengine": {
      "status": "healthy",
      "name": "ShipEngine"
    }
  },
  "uptime": 86400,
  "environment": "production"
}
```

### System Health Dashboard

Access at: `https://vapehub.example.com/admin/system-health`

Displays:
- Database connectivity
- Stripe payment status
- ShipEngine shipping status
- Integration health
- Server metrics

### Monitoring Setup

```bash
# Using Uptime Robot or similar:
1. Health check URL: https://vapehub.example.com/api/health
2. Interval: Every 5 minutes
3. Alerts: Notify team on failure
4. Timeout: 30 seconds

# Webhook integration for alerts
POST https://your-slack-webhook.com
{
  "text": "VapeHub health check failed",
  "status": "offline"
}
```

### Logs

```bash
# View application logs
railway logs --service api --tail

# View build logs
railway logs --service api --build

# Filter logs
railway logs --service api --tail | grep ERROR
```

## Troubleshooting

### Build Failures

**Issue:** `npm run build` fails in Railway

```bash
# Check Node version
railway logs --service api --build | grep "node:"

# Solution: Update Node version in railway.json or package.json
```

### Deployment Won't Start

**Issue:** Application starts but health check fails

```bash
# Check environment variables
railway logs --service api | grep "Environment validation"

# Verify all required variables are set in Railway dashboard
```

### Database Connection Issues

**Issue:** `Error: connect ECONNREFUSED 127.0.0.1:5432`

```bash
# Verify DATABASE_URL is correctly set
railway logs --service api | grep DATABASE_URL

# Check database is running in Railway
railway logs --service postgres

# Restart database
railway logs --service postgres --restart
```

### Performance Issues

**Issue:** Slow response times or timeouts

```bash
# Check database connection pool
app/db/index.server.ts - verify max: 20 in production

# Monitor logs for slow queries
railway logs --service api --tail | grep "slow"

# Check memory usage
railway logs --service api | grep memory
```

## Rollback Procedures

### Rollback to Previous Deployment

```bash
# In Railway dashboard:
1. Go to Deployments tab
2. Find previous successful deployment
3. Click "Redeploy"
4. Confirm rollback

# System will restart with previous code version
```

### Database Rollback

```bash
# If migration caused issues:
1. Restore database from backup
2. Revert code to previous commit
3. Redeploy application

# Automated recovery:
# Railway keeps 7 days of automatic backups
# Use Railway UI to restore snapshot
```

### Health Check During Rollback

```bash
# Monitor health during rollback
while true; do
  curl -s https://vapehub.example.com/api/health | jq '.status'
  sleep 5
done

# Should see: healthy
```

## Performance Tuning

### Database Connection Pool

Configured in `app/db/index.server.ts`:

```typescript
// Production settings
max: 20               // Maximum connections
idle_timeout: 30     // 30 seconds
connect_timeout: 10  // 10 second timeout
ssl: 'require'       // Force SSL
```

### Server Resources

In Railway:
1. Dashboard → Project → Settings
2. Configure instance type and memory
3. Recommended minimum: 512MB RAM

### Caching

Optional Redis for production:

```env
REDIS_URL=redis://redis-host:6379
```

## Security Checklist

- [ ] All environment variables secured in Railway
- [ ] DATABASE_URL uses SSL (sslmode=require)
- [ ] Stripe production keys (sk_live_)
- [ ] Webhook secrets configured
- [ ] Firewall rules limiting database access
- [ ] Rate limiting configured
- [ ] CORS properly configured
- [ ] Security headers enabled
- [ ] Monitoring and alerting active
- [ ] Backup strategy in place
- [ ] Incident response plan defined
- [ ] Regular security audits scheduled

## Support & Resources

- [Railway Documentation](https://docs.railway.app)
- [React Router Deployment](https://reactrouter.com/start/deployment)
- [PostgreSQL in Railway](https://docs.railway.app/reference/guides/databases)
- [Stripe Production Documentation](https://stripe.com/docs/production)
- [VapeHub README](../README.md)
