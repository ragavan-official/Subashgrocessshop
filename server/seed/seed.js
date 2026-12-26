const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Order = require('../models/Order');
const generateImages = require('./generateImages');

const CATEGORIES = [
  { name: 'Vegetables', image: '/uploads/cat-vegetables.svg' },
  { name: 'Fruits', image: '/uploads/cat-fruits.svg' },
  { name: 'Dairy', image: '/uploads/cat-dairy.svg' },
  { name: 'Bakery', image: '/uploads/cat-bakery.svg' },
  { name: 'Snacks', image: '/uploads/cat-snacks.svg' },
  { name: 'Beverages', image: '/uploads/cat-beverages.svg' },
  { name: 'Household', image: '/uploads/cat-household.svg' },
];

const PRODUCTS = [
  // Vegetables (4)
  {
    name: 'Fresh Red Tomatoes',
    category: 'Vegetables',
    price: 55,
    discountPrice: 42,
    unit: '1 kg',
    stock: 48,
    image: '/uploads/prod-tomatoes.svg',
    description: 'Farm-fresh ripe red tomatoes rich in lycopene, perfect for curries, salads, and daily cooking.',
  },
  {
    name: 'Organic Potatoes',
    category: 'Vegetables',
    price: 45,
    discountPrice: 36,
    unit: '1 kg',
    stock: 60,
    image: '/uploads/prod-potatoes.svg',
    description: 'Clean, chemical-free potatoes with firm golden flesh for fries, curries, and parathas.',
  },
  {
    name: 'Nasik Red Onions',
    category: 'Vegetables',
    price: 50,
    discountPrice: 38,
    unit: '1 kg',
    stock: 52,
    image: '/uploads/prod-onions.svg',
    description: 'Crisp and flavorful red onions hand-picked for kitchens across India.',
  },
  {
    name: 'Fresh Baby Spinach',
    category: 'Vegetables',
    price: 35,
    discountPrice: 28,
    unit: '250g',
    stock: 4,
    image: '/uploads/prod-spinach.svg',
    description: 'Tender, triple-washed spinach leaves packed with iron and vitamins.',
  },

  // Fruits (3)
  {
    name: 'Robusta Bananas',
    category: 'Fruits',
    price: 48,
    discountPrice: 39,
    unit: '6 pcs',
    stock: 40,
    image: '/uploads/prod-bananas.svg',
    description: 'Naturally sweet, energy-rich yellow bananas delivered ripe and ready to enjoy.',
  },
  {
    name: 'Shimla Royal Apples',
    category: 'Fruits',
    price: 185,
    discountPrice: 155,
    unit: '1 kg',
    stock: 30,
    image: '/uploads/prod-apples.svg',
    description: 'Juicy, crunchy red apples sourced directly from Himalayan orchards.',
  },
  {
    name: 'Alphonso Mangoes',
    category: 'Fruits',
    price: 320,
    discountPrice: 279,
    unit: '1 kg',
    stock: 0,
    image: '/uploads/prod-mangoes.svg',
    description: 'Seasonal GI-tagged Ratnagiri Alphonso mangoes with rich aroma and honey-sweet pulp.',
  },

  // Dairy (3)
  {
    name: 'Full Cream Fresh Milk',
    category: 'Dairy',
    price: 68,
    discountPrice: 64,
    unit: '1 L',
    stock: 65,
    image: '/uploads/prod-milk.svg',
    description: 'Pasteurized full cream farm milk ideal for tea, coffee, desserts, and thick curd.',
  },
  {
    name: 'Thick Homestyle Curd',
    category: 'Dairy',
    price: 48,
    discountPrice: 42,
    unit: '500g',
    stock: 34,
    image: '/uploads/prod-curd.svg',
    description: 'Creamy probiotic curd set slowly for a rich traditional homemade taste.',
  },
  {
    name: 'Soft Malai Paneer',
    category: 'Dairy',
    price: 110,
    discountPrice: 95,
    unit: '200g',
    stock: 22,
    image: '/uploads/prod-paneer.svg',
    description: 'Fresh, melt-in-the-mouth cottage cheese cubes made from pure cow milk.',
  },

  // Bakery (3)
  {
    name: 'Whole Wheat Brown Bread',
    category: 'Bakery',
    price: 52,
    discountPrice: 45,
    unit: '400g',
    stock: 28,
    image: '/uploads/prod-bread.svg',
    description: 'Soft baked whole wheat bread with zero added preservatives and high fiber.',
  },
  {
    name: 'Butter Croissants',
    category: 'Bakery',
    price: 140,
    discountPrice: 119,
    unit: '4 pcs',
    stock: 16,
    image: '/uploads/prod-croissant.svg',
    description: 'Flaky, golden French-style croissants layered with real cultured butter.',
  },
  {
    name: 'Soft Pav Burger Buns',
    category: 'Bakery',
    price: 45,
    discountPrice: null,
    unit: '6 pcs',
    stock: 25,
    image: '/uploads/prod-buns.svg',
    description: 'Freshly baked sesame-topped soft buns perfect for burgers and pav bhaji.',
  },

  // Snacks (3)
  {
    name: 'Crispy Masala Potato Chips',
    category: 'Snacks',
    price: 60,
    discountPrice: 49,
    unit: '150g',
    stock: 55,
    image: '/uploads/prod-chips.svg',
    description: 'Kettle-cooked spicy masala potato crisps made with real spices.',
  },
  {
    name: 'California Roasted Almonds',
    category: 'Snacks',
    price: 295,
    discountPrice: 249,
    unit: '250g',
    stock: 18,
    image: '/uploads/prod-almonds.svg',
    description: 'Lightly salted premium crunchy almonds packed with protein and healthy fats.',
  },
  {
    name: 'Choco Chip Cookies',
    category: 'Snacks',
    price: 95,
    discountPrice: 79,
    unit: '200g',
    stock: 38,
    image: '/uploads/prod-cookies.svg',
    description: 'Loaded dark chocolate chip butter cookies baked crisp to perfection.',
  },

  // Beverages (3)
  {
    name: '100% Cold-Pressed Orange Juice',
    category: 'Beverages',
    price: 145,
    discountPrice: 120,
    unit: '1 L',
    stock: 26,
    image: '/uploads/prod-juice.svg',
    description: 'No added sugar orange juice bursting with Vitamin C and citrus freshness.',
  },
  {
    name: 'Assam Gold Leaf Tea',
    category: 'Beverages',
    price: 165,
    discountPrice: 139,
    unit: '250g',
    stock: 30,
    image: '/uploads/prod-tea.svg',
    description: 'Strong aromatic Assam CTC leaves for an energizing morning cup of chai.',
  },
  {
    name: 'Tender Coconut Water',
    category: 'Beverages',
    price: 55,
    discountPrice: 45,
    unit: '350ml',
    stock: 3,
    image: '/uploads/prod-coconut.svg',
    description: 'Naturally hydrating tender coconut water packed with essential electrolytes.',
  },

  // Household (2? Wait: 4+3+3+3+3+3+2 = 21 -> let's keep 20 exact!)
  {
    name: 'Lemon Dishwash Gel',
    category: 'Household',
    price: 125,
    discountPrice: 105,
    unit: '500ml',
    stock: 42,
    image: '/uploads/prod-dishwash.svg',
    description: 'Concentrated grease-cutting lemon dishwash liquid gentle on hands.',
  },
];

// Trim/adjust so exact count is 20 products covering all 7 categories (Wait: let's replace 1 vegetable? Let's count!)
// Vegetables: 4, Fruits: 3, Dairy: 3, Bakery: 3, Snacks: 3, Beverages: 3, Household: 1 = 20 products!
// Better: give Household 2 items and Vegetables 3 items so every category feels nicely populated!
const BALANCED_PRODUCTS = PRODUCTS.filter((p) => p.name !== 'Fresh Baby Spinach').concat([
  {
    name: 'Herbal Liquid Detergent',
    category: 'Household',
    price: 245,
    discountPrice: 199,
    unit: '1 L',
    stock: 20,
    image: '/uploads/prod-detergent.svg',
    description: 'Plant-powered liquid laundry detergent that removes tough stains and leaves clothes soft.',
  },
]);

async function seed() {
  try {
    generateImages();

    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for seeding...');

    // Ensure admin user
    let admin = await User.findOne({ email: 'admin@subash.com' });
    if (!admin) {
      admin = await User.create({
        name: 'Subash Admin',
        email: 'admin@subash.com',
        phone: '9876543210',
        password: 'admin123',
        role: 'admin',
        address: { street: '12 Market Road', city: 'Chennai', pincode: '600001' },
      });
      console.log('Seeded admin: admin@subash.com / admin123');
    } else {
      console.log('Admin user already exists.');
    }

    // Ensure demo customer
    let customer = await User.findOne({ email: 'priya@subash.com' });
    if (!customer) {
      customer = await User.create({
        name: 'Priya Sharma',
        email: 'priya@subash.com',
        phone: '9840012345',
        password: 'customer123',
        role: 'user',
        address: { street: '45 Anna Nagar East', city: 'Chennai', pincode: '600102' },
      });
      console.log('Seeded demo user: priya@subash.com / customer123');
    }

    // Upsert categories
    const categoryMap = new Map();
    for (const cat of CATEGORIES) {
      const doc = await Category.findOneAndUpdate(
        { name: cat.name },
        { $set: cat },
        { upsert: true, new: true }
      );
      categoryMap.set(cat.name, doc._id);
    }
    console.log(`Seeded ${categoryMap.size} categories.`);

    // Upsert products
    const seededProducts = [];
    for (const prod of BALANCED_PRODUCTS) {
      const catId = categoryMap.get(prod.category);
      const doc = await Product.findOneAndUpdate(
        { name: prod.name },
        {
          $set: {
            ...prod,
            category: catId,
            isAvailable: prod.stock > 0,
          },
        },
        { upsert: true, new: true }
      );
      seededProducts.push(doc);
    }
    console.log(`Seeded ${seededProducts.length} products.`);

    // Seed sample orders only when empty so dashboard feels alive immediately
    const orderCount = await Order.countDocuments();
    if (orderCount === 0 && seededProducts.length >= 18) {
      const makeOrder = (entries, paymentMethod, orderStatus, createdAt) => {
        const items = entries.map(([idx, quantity]) => {
          const p = seededProducts[idx];
          const unitPrice = p.discountPrice && p.discountPrice < p.price ? p.discountPrice : p.price;
          return {
            product: p._id,
            name: p.name,
            price: unitPrice,
            quantity,
            unit: p.unit,
            image: p.image,
          };
        });
        const subtotal = items.reduce((acc, it) => acc + it.price * it.quantity, 0);
        const deliveryCharge = subtotal > 499 ? 0 : 40;
        return {
          user: customer._id,
          items,
          totalAmount: subtotal + deliveryCharge,
          deliveryCharge,
          address: {
            name: 'Priya Sharma',
            phone: '9840012345',
            street: '45 Anna Nagar East',
            city: 'Chennai',
            pincode: '600102',
          },
          paymentMethod,
          orderStatus,
          ...(createdAt ? { createdAt } : {}),
        };
      };

      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
      await Order.insertMany([
        { ...makeOrder([[0, 2], [6, 2], [14, 1]], 'UPI', 'Delivered', yesterday), trackingId: 'SG1001' },
        { ...makeOrder([[4, 2], [13, 1]], 'Cash on Delivery', 'Out for Delivery'), trackingId: 'SG1002' },
        { ...makeOrder([[9, 2], [16, 1]], 'UPI', 'Pending'), trackingId: 'SG1003' },
      ]);
      const { Counter } = require('../models/Order');
      await Counter.findByIdAndUpdate('orderTrackingId', { $set: { seq: 1003 } }, { upsert: true });
      console.log('Seeded 3 sample orders (SG1001, SG1002, SG1003).');
    }

    console.log('Seeding completed successfully!');
  } catch (error) {
    console.error('Seeding error:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
