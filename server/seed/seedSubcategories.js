/**
 * Idempotent migration script: populates `subcategories` on each existing Category
 * and assigns matching `subcategory` labels on existing Products without altering
 * IDs, prices, stock, variants, images, or order history.
 *
 * Run: node seed/seedSubcategories.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('../models/Category');
const Product = require('../models/Product');

const CATEGORY_SUBCATEGORIES = {
  Bakery: [
    'Breads & Buns',
    'Cakes & Muffins',
    'Pastries & Croissants',
    'Rusk & Toasts',
    'Biscuits & Khari',
  ],
  Beverages: [
    'Juices & Nectars',
    'Tea & Coffee',
    'Milkshakes & Cold Coffee',
    'Soda & Water',
    'Health Drinks',
  ],
  Dairy: [
    'Milk & Cream',
    'Curd & Yogurt',
    'Paneer & Khoya',
    'Butter & Ghee',
    'Cheese',
    'Buttermilk & Lassi',
  ],
  Fruits: [
    'Daily Fruits',
    'Citrus & Berries',
    'Melons & Tropical',
    'Exotic Fruits',
  ],
  Household: [
    'Dishwash & Laundry',
    'Floor & Surface Cleaners',
    'Kitchen Wraps & Towels',
    'Personal Care & Fresh',
    'Cleaning Tools',
  ],
  Snacks: [
    'Chips & Nachos',
    'Namkeen & Traditional',
    'Biscuits & Chocolates',
    'Dry Fruits & Nuts',
    'Instant Noodles',
  ],
  Vegetables: [
    'Daily Essentials',
    'Leafy & Herbs',
    'Gourds & Pods',
    'Roots & Tubers',
    'Exotic & Salad',
  ],
};

const PRODUCT_SUBCATEGORY_MAP = {
  // Bakery
  'Whole Wheat Brown Bread': 'Breads & Buns',
  'Multigrain Healthy Bread': 'Breads & Buns',
  'Classic Milk Bread': 'Breads & Buns',
  'Garlic Herb Loaf': 'Breads & Buns',
  'Soft Pav Burger Buns': 'Breads & Buns',
  'Sweet Fruit Buns': 'Breads & Buns',
  'Whole Wheat Pizza Base': 'Breads & Buns',
  'Wheat Pita Bread': 'Breads & Buns',
  'Chocolate Muffins': 'Cakes & Muffins',
  'Vanilla Sponge Cake': 'Cakes & Muffins',
  'Brownie Fudge Bites': 'Cakes & Muffins',
  'Banana Walnut Cake': 'Cakes & Muffins',
  'Plum Fruit Cake': 'Cakes & Muffins',
  'plum cake': 'Cakes & Muffins',
  'Butter Croissants': 'Pastries & Croissants',
  'Masala Puff Pastry': 'Pastries & Croissants',
  'Cinnamon Rolls': 'Pastries & Croissants',
  'Crispy Elaichi Rusk': 'Rusk & Toasts',
  'Mini Garlic Toast': 'Rusk & Toasts',
  'Sesame Breadsticks': 'Biscuits & Khari',
  'Classic Khari Biscuits': 'Biscuits & Khari',

  // Beverages
  '100% Cold-Pressed Orange Juice': 'Juices & Nectars',
  'Alphonso Mango Juice': 'Juices & Nectars',
  'Classic Apple Juice': 'Juices & Nectars',
  'Mixed Fruit Juice': 'Juices & Nectars',
  'Guava Pink Nectar': 'Juices & Nectars',
  'Assam Gold Leaf Tea': 'Tea & Coffee',
  'Organic Green Tea Bags': 'Tea & Coffee',
  'Masala Chai Premix': 'Tea & Coffee',
  'Natural Honey Lemon Tea': 'Tea & Coffee',
  'Lemon Mint Iced Tea': 'Tea & Coffee',
  'Filter Coffee Decoction': 'Tea & Coffee',
  'Instant Classic Coffee': 'Tea & Coffee',
  'Rose Milk Shake': 'Milkshakes & Cold Coffee',
  'Belgian Chocolate Milk': 'Milkshakes & Cold Coffee',
  'Cold Coffee Bottle': 'Milkshakes & Cold Coffee',
  'Fresh Lime Soda': 'Soda & Water',
  'Sparkling Club Soda': 'Soda & Water',
  'Mineral Drinking Water': 'Soda & Water',
  'Tender Coconut Water': 'Health Drinks',
  'Ginger Turmeric Health Shot': 'Health Drinks',

  // Dairy
  'Full Cream Fresh Milk': 'Milk & Cream',
  'Toned Fresh Milk': 'Milk & Cream',
  'Fresh Whipping Cream': 'Milk & Cream',
  'Sweetened Condensed Milk': 'Milk & Cream',
  'Dairy Whitener Powder': 'Milk & Cream',
  'Thick Homestyle Curd': 'Curd & Yogurt',
  'Probiotic Curd Cup': 'Curd & Yogurt',
  'Greek Plain Yogurt': 'Curd & Yogurt',
  'Mango Flavored Yogurt': 'Curd & Yogurt',
  'Soft Malai Paneer': 'Paneer & Khoya',
  'Fresh Malai Khoya': 'Paneer & Khoya',
  'Cow Pure Ghee': 'Butter & Ghee',
  'Salted Table Butter': 'Butter & Ghee',
  'Unsalted Cooking Butter': 'Butter & Ghee',
  'Cheddar Cheese Cubes': 'Cheese',
  'Mozzarella Cheese Blend': 'Cheese',
  'Cheese Slices Pack': 'Cheese',
  'Classic Buttermilk Chaas': 'Buttermilk & Lassi',
  'Rose Sweet Lassi': 'Buttermilk & Lassi',
  'Badam Kesar Milk': 'Buttermilk & Lassi',

  // Fruits
  'Robusta Bananas': 'Daily Fruits',
  'Shimla Royal Apples': 'Daily Fruits',
  'Fresh Green Apples': 'Daily Fruits',
  'Fresh Guava': 'Daily Fruits',
  'Fresh Pear': 'Daily Fruits',
  'Sweet Chikoo Sapota': 'Daily Fruits',
  'Nagpur Oranges': 'Citrus & Berries',
  'Sweet Lime Mosambi': 'Citrus & Berries',
  'Seedless Green Grapes': 'Citrus & Berries',
  'Black Seedless Grapes': 'Citrus & Berries',
  'Sweet Strawberries': 'Citrus & Berries',
  'Alphonso Mangoes': 'Melons & Tropical',
  'Ripe Papaya': 'Melons & Tropical',
  'Fresh Watermelon': 'Melons & Tropical',
  'Juicy Pineapple': 'Melons & Tropical',
  'Honey Musk Melon': 'Melons & Tropical',
  'Kesar Pomegranate': 'Exotic Fruits',
  'Green Kiwi Pack': 'Exotic Fruits',
  'Dragon Fruit Pink': 'Exotic Fruits',
  'Custard Apple Sitaphal': 'Exotic Fruits',

  // Household
  'Lemon Dishwash Gel': 'Dishwash & Laundry',
  'Herbal Liquid Detergent': 'Dishwash & Laundry',
  'Fabric Softener Fresh': 'Dishwash & Laundry',
  'Detergent Powder Pack': 'Dishwash & Laundry',
  'Washing Bar Soap Pack': 'Dishwash & Laundry',
  'Herbal Floor Cleaner': 'Floor & Surface Cleaners',
  'Fresh Pine Surface Spray': 'Floor & Surface Cleaners',
  'Glass Cleaner Mist': 'Floor & Surface Cleaners',
  'Toilet Hygiene Cleaner': 'Floor & Surface Cleaners',
  'Kitchen Paper Towels': 'Kitchen Wraps & Towels',
  'Biodegradable Garbage Bags': 'Kitchen Wraps & Towels',
  'Aluminium Foil Roll': 'Kitchen Wraps & Towels',
  'Food Cling Wrap': 'Kitchen Wraps & Towels',
  'Mild Handwash Refill': 'Personal Care & Fresh',
  'Room Air Freshener': 'Personal Care & Fresh',
  'Sandalwood Incense Sticks': 'Personal Care & Fresh',
  'Mosquito Repellent Liquid': 'Personal Care & Fresh',
  'Dishwash Scrubber Pads': 'Cleaning Tools',
  'Steel Wool Scourers': 'Cleaning Tools',
  'Microfiber Cleaning Cloth': 'Cleaning Tools',

  // Snacks
  'Crispy Masala Potato Chips': 'Chips & Nachos',
  'Classic Salted Chips': 'Chips & Nachos',
  'Spicy Banana Chips': 'Chips & Nachos',
  'Crunchy Cheese Nachos': 'Chips & Nachos',
  'Butter Salted Popcorn': 'Chips & Nachos',
  'Roasted Masala Peanuts': 'Namkeen & Traditional',
  'South Indian Mixture': 'Namkeen & Traditional',
  'Crispy Butter Murukku': 'Namkeen & Traditional',
  'Aloo Bhujia Namkeen': 'Namkeen & Traditional',
  'Khara Boondi Pack': 'Namkeen & Traditional',
  'Choco Chip Cookies': 'Biscuits & Chocolates',
  'Dark Chocolate Bar': 'Biscuits & Chocolates',
  'Vanilla Cream Wafers': 'Biscuits & Chocolates',
  'Oats Digestive Biscuits': 'Biscuits & Chocolates',
  'California Roasted Almonds': 'Dry Fruits & Nuts',
  'Roasted Cashews Salted': 'Dry Fruits & Nuts',
  'Honey Roasted Makhana': 'Dry Fruits & Nuts',
  'Peri Peri Fox Nuts': 'Dry Fruits & Nuts',
  'Trail Mix Dry Fruits': 'Dry Fruits & Nuts',
  'Masala Instant Noodles': 'Instant Noodles',

  // Vegetables
  'Fresh Red Tomatoes': 'Daily Essentials',
  'Nasik Red Onions': 'Daily Essentials',
  'Fresh Green Chillies': 'Daily Essentials',
  'Organic Ginger': 'Daily Essentials',
  'Desi Garlic': 'Daily Essentials',
  'Fresh Baby Spinach': 'Leafy & Herbs',
  'Fresh Coriander Bunch': 'Leafy & Herbs',
  'Curry Leaves Pack': 'Leafy & Herbs',
  'Green Cabbage': 'Leafy & Herbs',
  'Fresh Cauliflower': 'Leafy & Herbs',
  'Purple Brinjal': 'Gourds & Pods',
  'Tender Lady Finger': 'Gourds & Pods',
  'French Beans': 'Gourds & Pods',
  'Fresh Drumstick': 'Gourds & Pods',
  'Fresh Green Peas': 'Gourds & Pods',
  'Organic Potatoes': 'Roots & Tubers',
  'Ooty Carrots': 'Roots & Tubers',
  'Fresh Beetroot': 'Roots & Tubers',
  'Green Capsicum': 'Exotic & Salad',
  'English Cucumber': 'Exotic & Salad',
};

async function run() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing in server/.env');
  }
  await mongoose.connect(process.env.MONGO_URI);

  let updatedCategories = 0;
  for (const [catName, subs] of Object.entries(CATEGORY_SUBCATEGORIES)) {
    const cat = await Category.findOne({ name: catName });
    if (!cat) continue;
    const existing = Array.isArray(cat.subcategories) ? cat.subcategories : [];
    const merged = [...existing];
    for (const s of subs) {
      if (!merged.some((e) => e.toLowerCase() === s.toLowerCase())) {
        merged.push(s);
      }
    }
    cat.subcategories = merged;
    await cat.save();
    updatedCategories += 1;
  }

  let updatedProducts = 0;
  for (const [prodName, subName] of Object.entries(PRODUCT_SUBCATEGORY_MAP)) {
    const res = await Product.updateMany(
      { name: prodName },
      { $set: { subcategory: subName } }
    );
    updatedProducts += res.modifiedCount || 0;
  }

  console.log(`Done: synced ${updatedCategories} categories, updated ${updatedProducts} products with subcategories.`);
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
