import type { NewProduct, NewTodo, NewUser, NewCategory } from './schema';
import { db } from './index.server';
import * as schema from './schema';
import bcrypt from 'bcryptjs';

// Test user credentials - use these for testing/login
// Email: test@test.com
// Password: test123
const TEST_USER_PASSWORD = 'test123';

// Vape product categories
export const seedCategories: NewCategory[] = [
  {
    name: "Disposables",
    slug: "disposables",
    description: "Ready-to-use disposable vape devices in every flavor",
    imageUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"
  },
  {
    name: "Vape Mods",
    slug: "vape-mods",
    description: "Advanced and powerful devices for enthusiasts",
    imageUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"
  },
  {
    name: "E-Liquids",
    slug: "e-liquids",
    description: "Premium flavors with various nicotine levels",
    imageUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"
  },
  {
    name: "Accessories",
    slug: "accessories",
    description: "Coils, batteries, tanks, and other accessories",
    imageUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"
  }
];

// Seed data with vape products
export const seedProducts: NewProduct[] = [
  {
    name: "BluFusion Pro Disposable - Blueberry Ice",
    price: "14.99",
    salePrice: "11.99",
    brand: "BluFusion",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Smooth blueberry with cool menthol finish. 5000 puffs, 50mg nicotine.",
    category: "disposables",
    inventory: 150,
    isFeatured: true,
    isOnSale: true,
    isNewArrival: false,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "VortexMax 3000 Vape Mod",
    price: "79.99",
    brand: "VortexMax",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Advanced 200W mod with dual battery support and temperature control.",
    category: "vape-mods",
    inventory: 45,
    isFeatured: true,
    isOnSale: false,
    isNewArrival: true,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "Cloudwalker Disposable - Tropical Mango",
    price: "16.99",
    salePrice: "12.99",
    brand: "Cloudwalker",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Exotic mango blend with peach undertones. 6000 puffs, 50mg nicotine.",
    category: "disposables",
    inventory: 200,
    isFeatured: true,
    isOnSale: true,
    isNewArrival: false,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "Premium E-Liquid - Vanilla Custard",
    price: "9.99",
    brand: "VaporCraft",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Rich vanilla custard flavor. 30ml bottle. Available in 0mg, 3mg, 6mg nicotine.",
    category: "e-liquids",
    inventory: 500,
    isFeatured: false,
    isOnSale: false,
    isNewArrival: true,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "Replacement Coil Pack - Mesh 0.6 ohm",
    price: "4.99",
    salePrice: "3.99",
    brand: "GenericCoils",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Mesh coils for extended flavor. Pack of 5. Fits most tanks.",
    category: "accessories",
    inventory: 300,
    isFeatured: false,
    isOnSale: true,
    isNewArrival: false,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "SmokeVoid Disposable - Iced Coffee",
    price: "15.99",
    brand: "SmokeVoid",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Smooth cold brew coffee flavor. 5500 puffs, 50mg nicotine.",
    category: "disposables",
    inventory: 120,
    isFeatured: false,
    isOnSale: false,
    isNewArrival: false,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "PulseX Pro 150W Mod",
    price: "89.99",
    salePrice: "74.99",
    brand: "PulseX",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Compact yet powerful 150W mod with advanced features. Single battery.",
    category: "vape-mods",
    inventory: 30,
    isFeatured: true,
    isOnSale: true,
    isNewArrival: false,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "Premium E-Liquid - Strawberry Lemonade",
    price: "9.99",
    brand: "VaporCraft",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Refreshing strawberry and lemonade blend. 30ml bottle. 0mg, 3mg, 6mg options.",
    category: "e-liquids",
    inventory: 450,
    isFeatured: true,
    isOnSale: false,
    isNewArrival: false,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "RapidCharge Battery 18650",
    price: "7.99",
    brand: "RapidCharge",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "High-quality 3000mAh 18650 battery for mods. Single unit.",
    category: "accessories",
    inventory: 250,
    isFeatured: false,
    isOnSale: false,
    isNewArrival: true,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  },
  {
    name: "ZenPuff Disposable - Mint Chill",
    price: "14.99",
    salePrice: "10.99",
    brand: "ZenPuff",
    thumbnailUrl: "https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop",
    description: "Cool peppermint with slight menthol kick. 5000 puffs, 50mg nicotine.",
    category: "disposables",
    inventory: 180,
    isFeatured: false,
    isOnSale: true,
    isNewArrival: false,
    imageUrls: ["https://images.unsplash.com/photo-1608270861620-7476ffd45593?w=400&h=300&fit=crop"]
  }
];

// Sample todos for testing
export const seedTodos: NewTodo[] = [
  {
    title: "Set up AR product viewer",
    description: "Configure 3D model rendering for products",
    completed: false,
  },
  {
    title: "Test product database",
    description: "Ensure all products are properly seeded",
    completed: true,
  },
  {
    title: "Deploy to Kubernetes",
    description: "Set up K8s deployment for production",
    completed: false,
  }
];

// Test user for development/testing
// Login with: test@test.com / test123
export const seedUsers: Omit<NewUser, 'passwordHash'>[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440100",
    email: "test@test.com",
    firstName: "Test",
    lastName: "User",
    emailVerified: new Date(), // Pre-verify for testing
    ageVerified: new Date(), // Pre-verify for testing
  }
];

// Generic seed data structure - add new tables here
export const seedData = {
  categories: seedCategories,
  products: seedProducts,
  todos: seedTodos,
};

// Generic function to seed the database with all defined tables
export async function seedDatabase() {
  try {
    console.log('Seeding database...');
    
    // Seed test user first (needs password hashing)
    console.log('Seeding test user...');
    const passwordHash = await bcrypt.hash(TEST_USER_PASSWORD, 10);
    const usersWithHash: NewUser[] = seedUsers.map(user => ({
      ...user,
      passwordHash,
    }));
    await db.insert(schema.users).values(usersWithHash).onConflictDoNothing();
    console.log('✓ Test user seeded (test@test.com / test123)');
    
    // Generic seeding - automatically handles any tables defined in seedData
    const seedPromises = Object.entries(seedData).map(async ([tableName, data]) => {
      const table = schema[tableName as keyof typeof schema];
      if (table && Array.isArray(data)) {
        console.log(`Seeding ${tableName} with ${data.length} records...`);
        await db.insert(table).values(data).onConflictDoNothing();
        console.log(`✓ ${tableName} seeded successfully`);
      }
    });
    
    // Wait for all seeding operations to complete
    await Promise.all(seedPromises);
    
    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  (async () => {
    try {
      await seedDatabase();
      console.log('Seeding completed');
      process.exit(0);
    } catch (error) {
      console.error('Seeding failed:', error);
      process.exit(1);
    }
  })();
} 