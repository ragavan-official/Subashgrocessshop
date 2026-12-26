const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

const Category = require('../models/Category');
const Product = require('../models/Product');

const uploadsDir = path.join(__dirname, '..', 'uploads');

// Category-matched visual palettes & distinct inline SVG motifs
const CATEGORY_STYLES = {
  Vegetables: {
    palettes: [
      ['#dcfce7', '#bbf7d0', '#15803d', '#22c55e'],
      ['#ecfccb', '#dcfce7', '#166534', '#84cc16'],
      ['#ffedd5', '#dcfce7', '#c2410c', '#16a34a'],
      ['#fee2e2', '#dcfce7', '#b91c1c', '#22c55e'],
    ],
    motif: (p, variant) => {
      const m = variant % 4;
      if (m === 0) return `<circle cx="176" cy="184" r="46" fill="${p[3]}"/><circle cx="226" cy="196" r="38" fill="${p[2]}"/><path d="M196 138 C186 112 222 110 212 138" fill="#15803d"/><circle cx="162" cy="168" r="10" fill="#ffffff" fill-opacity="0.45"/>`;
      if (m === 1) return `<path d="M200 250 C140 218 134 140 200 108 C266 140 260 218 200 250 Z" fill="${p[3]}"/><path d="M200 120 L200 246 M200 162 L170 144 M200 192 L230 174" stroke="#dcfce7" stroke-width="5" stroke-linecap="round"/>`;
      if (m === 2) return `<rect x="164" y="118" width="72" height="128" rx="34" fill="${p[3]}" transform="rotate(-14 200 182)"/><ellipse cx="188" cy="116" rx="22" ry="12" fill="${p[2]}"/><circle cx="184" cy="166" r="9" fill="#ffffff" fill-opacity="0.4"/>`;
      return `<ellipse cx="174" cy="196" rx="44" ry="34" fill="${p[3]}" transform="rotate(-16 174 196)"/><ellipse cx="228" cy="186" rx="40" ry="30" fill="${p[2]}" transform="rotate(14 228 186)"/><circle cx="162" cy="182" r="8" fill="#ffffff" fill-opacity="0.4"/>`;
    },
  },
  Fruits: {
    palettes: [
      ['#ffedd5', '#fed7aa', '#ea580c', '#f97316'],
      ['#fee2e2', '#fecdd3', '#be123c', '#ef4444'],
      ['#fef9c3', '#fef08a', '#ca8a04', '#facc15'],
      ['#dcfce7', '#bbf7d0', '#15803d', '#22c55e'],
      ['#f3e8ff', '#e9d5ff', '#7e22ce', '#9333ea'],
    ],
    motif: (p, variant) => {
      const m = variant % 4;
      if (m === 0) return `<circle cx="200" cy="188" r="56" fill="${p[3]}"/><circle cx="182" cy="166" r="13" fill="#ffffff" fill-opacity="0.45"/><path d="M200 132 L212 108" stroke="#713f12" stroke-width="7" stroke-linecap="round"/><ellipse cx="226" cy="122" rx="20" ry="9" fill="#16a34a" transform="rotate(-20 226 122)"/>`;
      if (m === 1) return `<circle cx="178" cy="176" r="24" fill="${p[3]}"/><circle cx="222" cy="176" r="24" fill="${p[2]}"/><circle cx="200" cy="212" r="24" fill="${p[3]}"/><circle cx="164" cy="212" r="20" fill="${p[2]}"/><circle cx="236" cy="212" r="20" fill="${p[2]}"/><path d="M200 144 L208 114" stroke="#15803d" stroke-width="7" stroke-linecap="round"/>`;
      if (m === 2) return `<path d="M214 126 C158 126 130 180 148 224 C164 260 224 256 250 218 C272 184 258 126 214 126 Z" fill="${p[3]}"/><ellipse cx="182" cy="182" rx="10" ry="22" fill="#ffffff" fill-opacity="0.4" transform="rotate(14 182 182)"/><ellipse cx="238" cy="118" rx="18" ry="8" fill="#16a34a" transform="rotate(-16 238 118)"/>`;
      return `<path d="M132 198 C132 260 268 260 268 198 Z" fill="${p[2]}"/><path d="M144 198 C144 246 256 246 256 198 Z" fill="#ef4444"/><circle cx="180" cy="218" r="4" fill="#1f2937"/><circle cx="202" cy="224" r="4" fill="#1f2937"/><circle cx="224" cy="216" r="4" fill="#1f2937"/>`;
    },
  },
  Dairy: {
    palettes: [
      ['#e0f2fe', '#bae6fd', '#0284c7', '#38bdf8'],
      ['#fef9c3', '#e0f2fe', '#ca8a04', '#facc15'],
      ['#f0f9ff', '#dbeafe', '#1d4ed8', '#60a5fa'],
    ],
    motif: (p, variant) => {
      const m = variant % 3;
      if (m === 0) return `<rect x="150" y="132" width="100" height="120" rx="16" fill="#ffffff" stroke="${p[3]}" stroke-width="5"/><path d="M150 136 L176 102 L224 102 L250 136 Z" fill="${p[2]}"/><rect x="164" y="170" width="72" height="52" rx="10" fill="${p[0]}"/><circle cx="200" cy="196" r="16" fill="${p[2]}"/>`;
      if (m === 1) return `<path d="M134 156 L266 156 L248 246 C246 254 238 258 228 258 L172 258 C162 258 154 254 152 246 Z" fill="#ffffff" stroke="${p[3]}" stroke-width="5"/><ellipse cx="200" cy="156" rx="66" ry="16" fill="${p[0]}" stroke="${p[2]}" stroke-width="4"/><rect x="148" y="192" width="104" height="24" rx="6" fill="${p[2]}"/>`;
      return `<rect x="134" y="148" width="132" height="92" rx="18" fill="${p[3]}"/><rect x="146" y="160" width="108" height="68" rx="12" fill="#ffffff" fill-opacity="0.9"/><rect x="164" y="178" width="72" height="32" rx="8" fill="${p[2]}"/>`;
    },
  },
  Bakery: {
    palettes: [
      ['#fef3c7', '#fde68a', '#b45309', '#f59e0b'],
      ['#ffedd5', '#fef3c7', '#9a3412', '#d97706'],
      ['#fce7f3', '#fef3c7', '#be185d', '#f59e0b'],
    ],
    motif: (p, variant) => {
      const m = variant % 3;
      if (m === 0) return `<path d="M116 218 C116 146 284 146 284 218 L274 244 C274 252 266 256 256 256 L144 256 C134 256 126 252 126 244 Z" fill="${p[2]}"/><path d="M130 212 C140 166 260 166 270 212 Z" fill="${p[3]}"/><path d="M168 184 L182 206 M200 176 L212 204 M232 184 L244 206" stroke="#fef3c7" stroke-width="5" stroke-linecap="round"/>`;
      if (m === 1) return `<circle cx="174" cy="196" r="46" fill="${p[2]}"/><circle cx="230" cy="184" r="40" fill="${p[3]}"/><circle cx="164" cy="184" r="6" fill="#fef3c7"/><circle cx="192" cy="206" r="6" fill="#fef3c7"/><circle cx="222" cy="176" r="6" fill="#fef3c7"/>`;
      return `<rect x="132" y="138" width="136" height="106" rx="22" fill="${p[2]}"/><rect x="148" y="156" width="104" height="72" rx="14" fill="${p[3]}"/><path d="M164 188 L236 188" stroke="#fef3c7" stroke-width="6" stroke-linecap="round"/>`;
    },
  },
  Snacks: {
    palettes: [
      ['#ffedd5', '#fee2e2', '#c2410c', '#f97316'],
      ['#fef3c7', '#fde68a', '#92400e', '#f59e0b'],
      ['#ffe4e6', '#fef3c7', '#be123c', '#f43f5e'],
    ],
    motif: (p, variant) => {
      const m = variant % 3;
      if (m === 0) return `<path d="M142 110 L258 110 L244 248 L156 248 Z" fill="${p[3]}"/><rect x="138" y="102" width="124" height="18" rx="6" fill="${p[2]}"/><rect x="152" y="238" width="96" height="16" rx="6" fill="${p[2]}"/><circle cx="200" cy="178" r="36" fill="#fef08a"/>`;
      if (m === 1) return `<circle cx="172" cy="196" r="46" fill="${p[3]}"/><circle cx="232" cy="178" r="40" fill="${p[2]}"/><circle cx="162" cy="182" r="6" fill="#451a03"/><circle cx="188" cy="206" r="6" fill="#451a03"/><circle cx="228" cy="168" r="5" fill="#fef3c7"/>`;
      return `<rect x="134" y="128" width="132" height="118" rx="20" fill="${p[3]}"/><rect x="152" y="148" width="96" height="78" rx="12" fill="#ffffff" fill-opacity="0.9"/><circle cx="200" cy="187" r="24" fill="${p[2]}"/>`;
    },
  },
  Beverages: {
    palettes: [
      ['#ecfccb', '#dcfce7', '#15803d', '#22c55e'],
      ['#ffedd5', '#fef08a', '#ea580c', '#fb923c'],
      ['#e0f2fe', '#dcfce7', '#0369a1', '#38bdf8'],
      ['#fef3c7', '#ffedd5', '#78350f', '#b45309'],
    ],
    motif: (p, variant) => {
      const m = variant % 3;
      if (m === 0) return `<rect x="154" y="132" width="92" height="122" rx="18" fill="${p[3]}"/><rect x="174" y="102" width="52" height="32" rx="8" fill="${p[3]}"/><rect x="168" y="92" width="64" height="16" rx="6" fill="${p[2]}"/><rect x="166" y="168" width="68" height="54" rx="10" fill="#ffffff" fill-opacity="0.92"/><circle cx="200" cy="195" r="16" fill="${p[2]}"/>`;
      if (m === 1) return `<path d="M150 132 L250 132 L236 250 C234 256 228 260 220 260 L180 260 C172 260 166 256 164 250 Z" fill="${p[3]}" fill-opacity="0.9"/><rect x="144" y="122" width="112" height="18" rx="8" fill="${p[2]}"/><path d="M210 124 L228 84 L248 84" stroke="${p[2]}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      return `<rect x="144" y="128" width="112" height="124" rx="18" fill="${p[2]}"/><rect x="158" y="156" width="84" height="68" rx="10" fill="#fef3c7"/><rect x="154" y="114" width="92" height="18" rx="7" fill="${p[3]}"/>`;
    },
  },
  Household: {
    palettes: [
      ['#f3e8ff', '#dcfce7', '#15803d', '#22c55e'],
      ['#e0e7ff', '#e0f2fe', '#1d4ed8', '#3b82f6'],
      ['#ecfccb', '#dcfce7', '#4d7c0f', '#84cc16'],
    ],
    motif: (p, variant) => {
      const m = variant % 3;
      if (m === 0) return `<rect x="150" y="140" width="100" height="114" rx="22" fill="${p[3]}"/><rect x="174" y="108" width="52" height="34" rx="8" fill="${p[2]}"/><rect x="166" y="96" width="68" height="16" rx="6" fill="#f97316"/><rect x="166" y="172" width="68" height="54" rx="10" fill="#ffffff" fill-opacity="0.92"/><circle cx="200" cy="199" r="14" fill="${p[2]}"/>`;
      if (m === 1) return `<rect x="138" y="138" width="124" height="116" rx="20" fill="${p[3]}"/><rect x="218" y="162" width="28" height="52" rx="12" fill="${p[0]}"/><rect x="170" y="102" width="46" height="36" rx="8" fill="#f97316"/><rect x="152" y="170" width="58" height="54" rx="10" fill="#ffffff" fill-opacity="0.92"/>`;
      return `<rect x="152" y="128" width="96" height="126" rx="14" fill="${p[2]}"/><rect x="166" y="146" width="68" height="86" rx="10" fill="#ffffff" fill-opacity="0.9"/><circle cx="256" cy="130" r="12" fill="#ffffff" fill-opacity="0.8"/><circle cx="136" cy="154" r="10" fill="#ffffff" fill-opacity="0.75"/>`;
    },
  },
};

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function makeProductSvg(category, name, unit, idx) {
  const style = CATEGORY_STYLES[category] || CATEGORY_STYLES.Vegetables;
  const p = style.palettes[idx % style.palettes.length];
  const shortLabel = name.length > 22 ? `${name.slice(0, 20)}…` : name;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p[0]}"/>
      <stop offset="100%" stop-color="${p[1]}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="42%" r="46%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.75"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="400" rx="34" fill="url(#bg)"/>
  <circle cx="200" cy="175" r="142" fill="url(#glow)"/>
  <circle cx="332" cy="74" r="44" fill="#ffffff" fill-opacity="0.28"/>
  <ellipse cx="200" cy="272" rx="76" ry="14" fill="${p[2]}" fill-opacity="0.14"/>
  <g>${style.motif(p, idx)}</g>
  <g transform="translate(324, 42)">
    <rect x="-52" y="-16" width="104" height="32" rx="16" fill="${p[2]}" fill-opacity="0.92"/>
    <text x="0" y="5" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#ffffff">${escapeXml(unit)}</text>
  </g>
  <g transform="translate(200, 344)">
    <rect x="-152" y="-22" width="304" height="42" rx="21" fill="#ffffff" fill-opacity="0.88"/>
    <text x="0" y="5" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="700" fill="${p[2]}">${escapeXml(shortLabel)}</text>
  </g>
</svg>`;
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// Tuple format: [name, price, discountPrice, unit, stock, description]
const EXTRA_PRODUCTS = {
  Vegetables: [
    ['Fresh Baby Spinach', 35, 28, '250g', 40, 'Tender washed spinach leaves packed with iron and vitamins.'],
    ['Ooty Carrots', 60, 48, '500g', 36, 'Sweet crunchy orange carrots freshly harvested from Ooty farms.'],
    ['Green Capsicum', 52, 42, '500g', 30, 'Crisp glossy green bell peppers ideal for curries and stir-fries.'],
    ['Fresh Cauliflower', 48, 38, '1 pc', 25, 'Compact white cauliflower head cleaned and ready to cook.'],
    ['Green Cabbage', 36, 29, '1 pc', 32, 'Fresh leafy cabbage ideal for poriyal, salads, and noodles.'],
    ['Purple Brinjal', 42, 34, '500g', 28, 'Glossy tender eggplants perfect for brinjal masala and bhartha.'],
    ['Tender Lady Finger', 45, 36, '500g', 34, 'Crisp farm-fresh bhindi selected for quick everyday cooking.'],
    ['English Cucumber', 38, 30, '500g', 42, 'Seedless hydrating cucumbers great for salads and raita.'],
    ['Fresh Beetroot', 40, 32, '500g', 29, 'Deep red earthy beetroots rich in antioxidants.'],
    ['French Beans', 58, 46, '500g', 26, 'Snappy green beans ideal for stir-fry and South Indian poriyal.'],
    ['Fresh Drumstick', 44, 35, '250g', 22, 'Aromatic tender murungakkai perfect for sambar and curries.'],
    ['Fresh Green Peas', 72, 58, '500g', 18, 'Sweet plump green peas freshly picked for pulao and matar paneer.'],
    ['Fresh Coriander Bunch', 20, 15, '100g', 50, 'Fragrant green coriander leaves for garnishing and chutneys.'],
    ['Curry Leaves Pack', 18, 14, '100g', 48, 'Aromatic South Indian curry leaves picked fresh daily.'],
    ['Fresh Green Chillies', 28, 22, '250g', 44, 'Spicy vibrant green chillies for authentic tempering.'],
    ['Organic Ginger', 46, 38, '250g', 30, 'Fresh juicy ginger root ideal for tea, curries, and tadka.'],
    ['Desi Garlic', 68, 56, '250g', 32, 'Bold aromatic garlic bulbs for rich everyday seasoning.'],
  ],
  Fruits: [
    ['Seedless Green Grapes', 95, 78, '500g', 28, 'Sweet crisp seedless green grapes bursting with freshness.'],
    ['Black Seedless Grapes', 110, 92, '500g', 24, 'Juicy antioxidant-rich dark grapes sourced fresh daily.'],
    ['Nagpur Oranges', 85, 69, '1 kg', 34, 'Tangy-sweet Vitamin C rich oranges ideal for eating or juicing.'],
    ['Kesar Pomegranate', 140, 118, '500g', 22, 'Ruby-red sweet pomegranate arils full of natural goodness.'],
    ['Ripe Papaya', 62, 49, '1 pc', 20, 'Naturally ripened honey-sweet papaya rich in fiber.'],
    ['Fresh Watermelon', 78, 62, '1 pc', 18, 'Refreshing chilled-ready sweet red watermelon.'],
    ['Juicy Pineapple', 75, 59, '1 pc', 20, 'Golden tropical pineapple with bright tangy sweetness.'],
    ['Fresh Guava', 64, 52, '500g', 30, 'Crisp mildly sweet white-flesh guavas rich in Vitamin C.'],
    ['Sweet Chikoo Sapota', 80, 65, '500g', 25, 'Caramel-sweet soft chikoo fruits harvested ripe.'],
    ['Green Kiwi Pack', 135, 115, '3 pcs', 16, 'Tangy emerald kiwi fruit rich in Vitamin C and potassium.'],
    ['Sweet Lime Mosambi', 78, 64, '1 kg', 32, 'Refreshing sweet limes ideal for fresh morning juice.'],
    ['Honey Musk Melon', 72, 58, '1 pc', 19, 'Fragrant juicy muskmelon perfect for summer hydration.'],
    ['Dragon Fruit Pink', 130, 108, '1 pc', 12, 'Exotic vibrant pink dragon fruit packed with fiber.'],
    ['Fresh Pear', 120, 98, '500g', 22, 'Crisp juicy sweet pears ideal for healthy snacking.'],
    ['Sweet Strawberries', 145, 119, '200g', 4, 'Hand-picked ripe strawberries for desserts and smoothies.'],
    ['Fresh Green Apples', 165, 138, '500g', 20, 'Tart crisp green apples great for snacking and salads.'],
    ['Custard Apple Sitaphal', 150, 125, '500g', 14, 'Creamy sweet seasonal custard apples full of flavor.'],
  ],
  Dairy: [
    ['Toned Fresh Milk', 56, 52, '1 L', 55, 'Healthy low-fat pasteurized toned milk for daily use.'],
    ['Cow Pure Ghee', 345, 299, '500ml', 18, 'Rich aromatic granulated pure cow ghee crafted traditionally.'],
    ['Salted Table Butter', 62, 56, '100g', 40, 'Smooth creamy salted butter perfect for toast and parathas.'],
    ['Unsalted Cooking Butter', 65, 58, '100g', 24, 'Pure unsalted butter ideal for baking and sauces.'],
    ['Cheddar Cheese Cubes', 135, 118, '200g', 26, 'Individually wrapped creamy cheese cubes for kids and snacks.'],
    ['Mozzarella Cheese Blend', 148, 129, '200g', 22, 'Stretchy melting pizza mozzarella blend for home baking.'],
    ['Cheese Slices Pack', 110, 95, '10 slices', 30, 'Rich smooth cheese slices ready for sandwiches and burgers.'],
    ['Greek Plain Yogurt', 85, 72, '200g', 20, 'Thick high-protein strained yogurt with zero added sugar.'],
    ['Mango Flavored Yogurt', 55, 45, '150g', 28, 'Creamy chilled yogurt swirled with real Alphonso mango pulp.'],
    ['Classic Buttermilk Chaas', 28, 22, '250ml', 45, 'Cooling spiced masala buttermilk ideal after meals.'],
    ['Rose Sweet Lassi', 35, 28, '250ml', 38, 'Thick chilled rose-flavored Punjabi lassi ready to sip.'],
    ['Fresh Whipping Cream', 98, 84, '250ml', 16, 'Smooth rich dairy cream for cakes, gravies, and desserts.'],
    ['Sweetened Condensed Milk', 142, 126, '400g', 20, 'Velvety sweet milk tin perfect for payasam and sweets.'],
    ['Badam Kesar Milk', 45, 38, '200ml', 32, 'Chilled saffron almond milk beverage rich in energy.'],
    ['Dairy Whitener Powder', 165, 145, '400g', 24, 'Instant dissolving milk powder for tea and coffee anytime.'],
    ['Fresh Malai Khoya', 120, 105, '200g', 12, 'Soft freshly prepared khoya for halwa and festive mithai.'],
    ['Probiotic Curd Cup', 30, 25, '200g', 40, 'Daily probiotic curd cup for fresh healthy digestion.'],
  ],
  Bakery: [
    ['Multigrain Healthy Bread', 62, 54, '400g', 28, 'Nutritious loaf packed with oats, flax, and sunflower seeds.'],
    ['Classic Milk Bread', 48, 42, '400g', 34, 'Soft fluffy sweet milk bread loved by the whole family.'],
    ['Garlic Herb Loaf', 75, 62, '250g', 20, 'Oven-fresh crusty bread topped with garlic butter and herbs.'],
    ['Whole Wheat Pizza Base', 58, 48, '2 pcs', 24, 'Ready-to-bake soft wheat pizza bases for homemade pizza.'],
    ['Sweet Fruit Buns', 42, 35, '4 pcs', 30, 'Soft spiced bakery buns studded with colorful tutti frutti.'],
    ['Chocolate Muffins', 95, 79, '4 pcs', 18, 'Moist double-chocolate sponge muffins baked fresh daily.'],
    ['Vanilla Sponge Cake', 125, 105, '300g', 16, 'Classic fluffy tea-time vanilla cake with golden crust.'],
    ['Crispy Elaichi Rusk', 55, 45, '300g', 36, 'Twice-baked crunchy cardamom rusks ideal with hot chai.'],
    ['Masala Puff Pastry', 65, 52, '4 pcs', 22, 'Flaky golden puff squares seasoned with mild bakery spices.'],
    ['Cinnamon Rolls', 115, 95, '2 pcs', 14, 'Swirled soft rolls glazed with warm cinnamon icing.'],
    ['Sesame Breadsticks', 68, 56, '150g', 25, 'Crunchy baked grissini breadsticks coated with sesame seeds.'],
    ['Brownie Fudge Bites', 140, 118, '200g', 15, 'Rich gooey dark chocolate brownie squares for sweet cravings.'],
    ['Banana Walnut Cake', 155, 132, '300g', 12, 'Home-style loaf cake loaded with ripe banana and crunchy walnuts.'],
    ['Mini Garlic Toast', 58, 46, '150g', 28, 'Crispy bite-sized toasted garlic rounds for soups and dips.'],
    ['Wheat Pita Bread', 72, 60, '4 pcs', 20, 'Soft flatbread pockets great for wraps and hummus.'],
    ['Classic Khari Biscuits', 60, 49, '200g', 32, 'Light airy flaky puff khari ideal for morning tea.'],
    ['Plum Fruit Cake', 160, 135, '300g', 0, 'Traditional rich bakery plum cake with soaked dry fruits.'],
  ],
  Snacks: [
    ['Classic Salted Chips', 50, 42, '150g', 48, 'Thin crispy golden potato chips dusted with pure sea salt.'],
    ['Roasted Masala Peanuts', 65, 52, '200g', 42, 'Crunchy roasted peanuts coated with tangy Indian masala.'],
    ['South Indian Mixture', 85, 72, '250g', 38, 'Authentic crispy Madras mixture with sev, peanuts, and curry leaves.'],
    ['Crispy Butter Murukku', 78, 64, '200g', 34, 'Traditional spiraled rice-flour murukku fried crisp in butter.'],
    ['Butter Salted Popcorn', 55, 45, '100g', 40, 'Fluffy ready-to-eat movie-night golden butter popcorn.'],
    ['Spicy Banana Chips', 92, 76, '200g', 28, 'Thin Kerala-style nendran banana crisps spiced lightly.'],
    ['Crunchy Cheese Nachos', 80, 66, '150g', 30, 'Triangular corn tortilla chips dusted with rich cheddar seasoning.'],
    ['Aloo Bhujia Namkeen', 75, 62, '200g', 44, 'Tangy crispy spiced potato vermicelli namkeen snack.'],
    ['Roasted Cashews Salted', 260, 219, '200g', 20, 'Whole jumbo roasted cashew nuts lightly salted for crunch.'],
    ['Dark Chocolate Bar', 120, 99, '100g', 32, 'Smooth rich 55% cocoa dark chocolate bar for pure indulgence.'],
    ['Vanilla Cream Wafers', 68, 55, '150g', 36, 'Delicate multi-layer crispy wafers filled with vanilla cream.'],
    ['Honey Roasted Makhana', 145, 119, '100g', 22, 'Guilt-free popped lotus seeds roasted with mild honey spice.'],
    ['Oats Digestive Biscuits', 55, 46, '250g', 40, 'High-fiber wholesome wheat and oats tea biscuits.'],
    ['Peri Peri Fox Nuts', 155, 129, '100g', 18, 'Zesty peri-peri seasoned crunchy roasted fox nuts.'],
    ['Khara Boondi Pack', 62, 49, '200g', 35, 'Crispy golden chickpea puffs tossed with mild spices and peanuts.'],
    ['Trail Mix Dry Fruits', 235, 195, '250g', 24, 'Energizing blend of almonds, raisins, seeds, and cranberries.'],
    ['Masala Instant Noodles', 58, 49, '280g', 50, 'Quick 4-pack spicy masala noodles for evening cravings.'],
  ],
  Beverages: [
    ['Alphonso Mango Juice', 110, 92, '1 L', 28, 'Thick pulpy Alphonso mango drink packed with real fruit flavor.'],
    ['Classic Apple Juice', 125, 104, '1 L', 24, 'Crisp clear Himalayan apple juice with zero preservatives.'],
    ['Mixed Fruit Juice', 115, 96, '1 L', 30, 'Delicious blend of mango, apple, guava, and orange juices.'],
    ['Filter Coffee Decoction', 135, 115, '200ml', 26, 'Authentic South Indian strong chicory filter coffee blend.'],
    ['Instant Classic Coffee', 165, 142, '100g', 32, 'Rich aromatic roasted instant coffee powder.'],
    ['Organic Green Tea Bags', 140, 118, '25 bags', 28, 'Refreshing antioxidant-rich pure Himalayan green tea bags.'],
    ['Masala Chai Premix', 175, 149, '250g', 20, 'Spiced cardamom-ginger instant tea premix for quick chai.'],
    ['Lemon Mint Iced Tea', 75, 62, '500ml', 36, 'Chilled tangy lemon and fresh mint brewed iced tea.'],
    ['Fresh Lime Soda', 42, 34, '300ml', 42, 'Sparkling classic nimbu soda drink to beat the heat.'],
    ['Rose Milk Shake', 48, 39, '250ml', 34, 'Sweet chilled fragrant rose milk shake ready to drink.'],
    ['Belgian Chocolate Milk', 52, 42, '250ml', 30, 'Velvety rich cocoa milk drink loved by kids and adults.'],
    ['Cold Coffee Bottle', 65, 54, '250ml', 28, 'Creamy chilled brewed cold coffee for instant refreshment.'],
    ['Sparkling Club Soda', 28, 22, '750ml', 48, 'Crisp fizzy carbonated soda water for mocktails and spritzers.'],
    ['Mineral Drinking Water', 22, 20, '1 L', 80, 'Purified mineral-balanced packaged drinking water bottle.'],
    ['Ginger Turmeric Health Shot', 68, 56, '200ml', 18, 'Immunity-boosting fresh ginger, turmeric, and lemon wellness drink.'],
    ['Guava Pink Nectar', 98, 82, '1 L', 22, 'Sweet thick pink guava nectar with a pinch of rock salt.'],
    ['Natural Honey Lemon Tea', 150, 128, '200g', 20, 'Soothing herbal green tea infused with natural honey and lemon.'],
  ],
  Household: [
    ['Herbal Floor Cleaner', 155, 129, '1 L', 28, 'Disinfectant citrus floor cleaner leaving a fresh sparkling shine.'],
    ['Fresh Pine Surface Spray', 135, 112, '500ml', 26, 'Multi-surface antibacterial spray safe for kitchen counters.'],
    ['Glass Cleaner Mist', 110, 89, '500ml', 30, 'Streak-free crystal shine cleaner for mirrors and windows.'],
    ['Toilet Hygiene Cleaner', 120, 99, '500ml', 32, 'Thick germ-killing liquid cleaner for spotless bathrooms.'],
    ['Fabric Softener Fresh', 185, 155, '800ml', 20, 'Gentle conditioner leaving laundry silky soft with floral scent.'],
    ['Detergent Powder Pack', 165, 139, '1 kg', 36, 'Powerful stain-fighting laundry detergent for bright clothes.'],
    ['Dishwash Scrubber Pads', 48, 38, '4 pcs', 45, 'Heavy-duty dual-sided sponge scrubbers for tough grease.'],
    ['Steel Wool Scourers', 42, 34, '3 pcs', 40, 'Rust-resistant stainless steel scrubbers for cookware.'],
    ['Kitchen Paper Towels', 115, 95, '2 rolls', 34, 'Thick absorbent 2-ply kitchen tissues for quick spill cleanups.'],
    ['Biodegradable Garbage Bags', 95, 78, '30 pcs', 42, 'Strong leak-proof medium dustbin liners with tie-top.'],
    ['Aluminium Foil Roll', 125, 104, '18 m', 28, 'Food-grade wrap keeping rotis and tiffins warm and fresh.'],
    ['Food Cling Wrap', 92, 76, '30 m', 24, 'Clear airtight wrap for sealing fruits and bowls hygienically.'],
    ['Mild Handwash Refill', 145, 119, '750ml', 30, 'Moisturizing aloe vera liquid handwash refill pouch.'],
    ['Room Air Freshener', 165, 135, '250ml', 26, 'Long-lasting lemongrass room mist eliminating odors fast.'],
    ['Sandalwood Incense Sticks', 55, 45, '50 sticks', 38, 'Calming pure sandalwood agarbathi for peaceful mornings.'],
    ['Mosquito Repellent Liquid', 98, 82, '45ml', 32, 'Effective low-smoke mosquito protection refill for nights.'],
    ['Microfiber Cleaning Cloth', 120, 96, '3 pcs', 25, 'Lint-free reusable microfiber towels for dust and polish.'],
    ['Washing Bar Soap Pack', 68, 55, '4 pcs', 44, 'Tough-on-dirt gentle-on-hands laundry washing bars.'],
  ],
};

async function run() {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB...');

  const categories = await Category.find().lean();
  const catMap = new Map(categories.map((c) => [c.name, c._id]));

  let created = 0;
  let skipped = 0;
  let svgsWritten = 0;

  for (const [catName, list] of Object.entries(EXTRA_PRODUCTS)) {
    const categoryId = catMap.get(catName);
    if (!categoryId) {
      console.warn(`Category "${catName}" not found — skipping.`);
      continue;
    }

    for (let i = 0; i < list.length; i++) {
      const [name, price, discountPrice, unit, stock, description] = list[i];
      const fileName = `prod-${slugify(name)}.svg`;
      const filePath = path.join(uploadsDir, fileName);

      fs.writeFileSync(filePath, makeProductSvg(catName, name, unit, i), 'utf8');
      svgsWritten++;

      const res = await Product.updateOne(
        { name },
        {
          $setOnInsert: {
            name,
            category: categoryId,
            price,
            discountPrice: discountPrice && discountPrice < price ? discountPrice : null,
            unit,
            stock,
            image: `/uploads/${fileName}`,
            description,
            isAvailable: stock > 0,
          },
        },
        { upsert: true }
      );

      if (res.upsertedCount > 0) created++;
      else skipped++;
    }
  }

  console.log(`Generated ${svgsWritten} SVG images. Created ${created} new products (${skipped} already existed).`);

  // Verify exact count per category
  const summary = await Product.aggregate([
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(summary.map((s) => [String(s._id), s.count]));
  let total = 0;
  for (const cat of categories.sort((a, b) => a.name.localeCompare(b.name))) {
    const c = countMap.get(String(cat._id)) || 0;
    total += c;
    console.log(`  ${cat.name}: ${c} products`);
  }
  console.log(`TOTAL PRODUCTS: ${total}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error('Error seeding extra products:', err);
  process.exit(1);
});
