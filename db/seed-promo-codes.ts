import { db } from '../app/server/db';
import { promoCodes } from '../app/db/schema';

async function seedPromoCodes() {
  try {
    console.log('🌱 Seeding promo codes...');

    // Clear existing promo codes
    // await db.delete(promoCodes);

    // Insert sample promo codes
    await db.insert(promoCodes).values([
      {
        code: 'SAVE10',
        description: '10% off any purchase',
        discountType: 'percentage',
        discountValue: '10',
        minPurchase: null,
        maxUses: null,
        usedCount: 0,
        eligibleProducts: null,
        eligibleCategories: null,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
        isActive: true,
      },
      {
        code: 'FLAT5',
        description: '$5 off purchases over $25',
        discountType: 'fixed',
        discountValue: '5',
        minPurchase: '25',
        maxUses: null,
        usedCount: 0,
        eligibleProducts: null,
        eligibleCategories: null,
        expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        isActive: true,
      },
      {
        code: 'WELCOME',
        description: '15% off first order',
        discountType: 'percentage',
        discountValue: '15',
        minPurchase: null,
        maxUses: 1,
        usedCount: 0,
        eligibleProducts: null,
        eligibleCategories: null,
        expiresAt: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000), // 180 days
        isActive: true,
      },
      {
        code: 'VAPE20',
        description: '20% off on weekends',
        discountType: 'percentage',
        discountValue: '20',
        minPurchase: null,
        maxUses: null,
        usedCount: 0,
        eligibleProducts: null,
        eligibleCategories: null,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        isActive: true,
      },
      {
        code: 'SUMMER2024',
        description: '25% off summer sale',
        discountType: 'percentage',
        discountValue: '25',
        minPurchase: '50',
        maxUses: 100,
        usedCount: 0,
        eligibleProducts: null,
        eligibleCategories: null,
        expiresAt: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000), // 60 days
        isActive: true,
      },
    ]);

    console.log('✅ Promo codes seeded successfully!');
  } catch (error) {
    console.error('❌ Error seeding promo codes:', error);
    process.exit(1);
  }
}

seedPromoCodes().then(() => {
  console.log('🎉 Seeding complete!');
  process.exit(0);
});
