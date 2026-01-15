import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema';

// For Remix, we want to make sure the client is only initialized once
let db: ReturnType<typeof createClient>;

function createClient() {
  const connectionString = process.env.DATABASE_URL!;

  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is not set');
  }

  // Production-optimized connection pool settings
  const poolConfig: Parameters<typeof postgres>[1] = {
    // Connection pool settings
    max: process.env.NODE_ENV === 'production' ? 20 : 10, // More connections in production
    idle_timeout: process.env.NODE_ENV === 'production' ? 30 : 60, // 30 seconds in production
    connect_timeout: process.env.NODE_ENV === 'production' ? 10 : 30,

    // SSL settings for production
    ssl: process.env.NODE_ENV === 'production' ? 'require' : false,
  };

  try {
    const client = postgres(connectionString, poolConfig);
    return drizzle(client, { schema });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Failed to connect to database:', errorMessage);
    throw new Error(`Database connection failed: ${errorMessage}`);
  }
}

// Use a singleton pattern for database connections
declare global {
  var __db__: ReturnType<typeof createClient>;
}

// In production, always create a new client. In development, reuse the client
if (process.env.NODE_ENV === 'production') {
  db = createClient();
} else {
  if (!global.__db__) {
    global.__db__ = createClient();
  }
  db = global.__db__;
}

export { db }; 