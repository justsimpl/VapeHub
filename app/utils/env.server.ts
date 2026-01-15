/**
 * Environment validation utility
 * Validates required environment variables on server startup
 */

interface RequiredEnvVars {
  name: string;
  optional?: boolean;
  description: string;
}

const REQUIRED_ENV_VARS: RequiredEnvVars[] = [
  { name: 'DATABASE_URL', description: 'PostgreSQL database connection string' },
  { name: 'STRIPE_SECRET_KEY', description: 'Stripe secret API key' },
  { name: 'STRIPE_PUBLISHABLE_KEY', description: 'Stripe publishable API key' },
  { name: 'STRIPE_WEBHOOK_SECRET', description: 'Stripe webhook signing secret' },
  { name: 'PREDEV_DEPLOYMENT_URL', description: 'Deployment URL for production' },
  { name: 'NODE_ENV', optional: true, description: 'Environment: development, staging, or production' },
  { name: 'CLOUDINARY_CLOUD_NAME', optional: true, description: 'Cloudinary cloud name for image uploads' },
  { name: 'CLOUDINARY_API_KEY', optional: true, description: 'Cloudinary API key' },
  { name: 'CLOUDINARY_API_SECRET', optional: true, description: 'Cloudinary API secret' },
  { name: 'SHIPENGINE_API_KEY', optional: true, description: 'ShipEngine API key for shipping' },
  { name: 'UBER_DIRECT_API_KEY', optional: true, description: 'Uber Direct API key for deliveries' },
  { name: 'LYFT_API_KEY', optional: true, description: 'Lyft API key for deliveries' },
  { name: 'DOORDASH_API_KEY', optional: true, description: 'DoorDash Drive API key for deliveries' },
  { name: 'AGECHECKER_API_KEY', optional: true, description: 'AgeChecker.net API key for age verification' },
  { name: 'KOMMUNICATE_APP_ID', optional: true, description: 'Kommunicate app ID for chat support' },
  { name: 'KOMMUNICATE_API_KEY', optional: true, description: 'Kommunicate API key' },
  { name: 'REDIS_URL', optional: true, description: 'Redis connection URL for caching' },
  { name: 'MAPBOX_ACCESS_TOKEN', optional: true, description: 'Mapbox access token for maps' },
  { name: 'CLERK_PUBLISHABLE_KEY', optional: true, description: 'Clerk publishable key (if using Clerk auth)' },
  { name: 'CLERK_SECRET_KEY', optional: true, description: 'Clerk secret key (if using Clerk auth)' },
];

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate that all required environment variables are set
 */
export function validateEnvironment(): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  for (const envVar of REQUIRED_ENV_VARS) {
    const value = process.env[envVar.name];

    if (!value || value.trim() === '') {
      if (!envVar.optional) {
        errors.push(
          `❌ Missing required environment variable: ${envVar.name}\n   ${envVar.description}`
        );
      } else {
        warnings.push(
          `⚠️  Optional environment variable not set: ${envVar.name}\n   ${envVar.description}`
        );
      }
    }
  }

  // Check for placeholder values in production
  if (process.env.NODE_ENV === 'production') {
    const placeholderVars = [
      'STRIPE_SECRET_KEY',
      'STRIPE_PUBLISHABLE_KEY',
      'STRIPE_WEBHOOK_SECRET',
      'DATABASE_URL'
    ];

    for (const varName of placeholderVars) {
      const value = process.env[varName];
      if (value && (value.includes('placeholder') || value.includes('test'))) {
        errors.push(
          `❌ Production credential appears to be a placeholder: ${varName}`
        );
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

/**
 * Validate environment on server startup
 * Throws error if validation fails
 */
export function assertValidEnvironment(): void {
  const result = validateEnvironment();

  if (result.warnings.length > 0) {
    console.warn('⚠️  Environment Validation Warnings:\n', result.warnings.join('\n\n'));
  }

  if (!result.isValid) {
    console.error(
      '❌ Environment Validation Failed:\n\n',
      result.errors.join('\n\n'),
      '\n\nPlease configure all required environment variables and restart the server.'
    );
    throw new Error('Environment validation failed. See logs above for details.');
  }

  console.log('✅ Environment validation passed');
}

/**
 * Get an environment variable with fallback
 */
export function getEnv(name: string, fallback?: string): string {
  const value = process.env[name] || fallback;
  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
}

/**
 * Get an optional environment variable
 */
export function getOptionalEnv(name: string, fallback?: string): string | undefined {
  return process.env[name] || fallback;
}

/**
 * Check if integration is enabled based on API key availability
 */
export function isIntegrationEnabled(apiKeyEnvName: string): boolean {
  const key = process.env[apiKeyEnvName];
  return !!key && key.trim() !== '' && !key.includes('placeholder');
}
