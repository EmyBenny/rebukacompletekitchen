import { CategoryId, CurrencyCode, Product, ProductReview } from '../types';

export const STORE_NAME = 'R. Ebuka Complete Kitchen';
export const WHATSAPP_NUMBER = '2349015930573';
export const STORE_PHONE_DISPLAY = '09015930573';
export const STORE_ADDRESS = 'R. Ebuka Complete Kitchen Flagship Store';
export const ADMIN_EMAIL = 'uzorbenny51@gmail.com';

export const CATEGORIES: Array<{
  id: CategoryId;
  label: string;
  shortLabel: string;
  tagline: string;
}> = [
  { id: 'all', label: 'All Kitchen Items', shortLabel: 'All Items', tagline: 'Complete range' },
  { id: 'cylinders', label: 'Gas Cylinders', shortLabel: 'Cylinders', tagline: '3kg to 50kg' },
  { id: 'burners', label: 'Burners & Stoves', shortLabel: 'Burners', tagline: 'Home & industrial' },
  { id: 'appliances', label: 'Kitchen Appliances', shortLabel: 'Appliances', tagline: 'Smart prep' },
  { id: 'cookware', label: 'Cookware & Pots', shortLabel: 'Cookware', tagline: 'Steel & ceramic' },
  { id: 'safety', label: 'Regulators & Safety', shortLabel: 'Safety Kits', tagline: 'Brass valves' },
];

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_kitchen_showcase_1796829616558.jpg';

export const PRODUCTS: Product[] = [
  {
    id: 'cyl-pro-lpg',
    name: 'Pro-Safe Steel LPG Gas Cylinder',
    brand: 'Ebuka GasTech',
    category: 'cylinders',
    categoryLabel: 'Gas Cylinders',
    shortSpec: 'Solid Brass Valve · Pressure Tested',
    description:
      'Thick-gauge cold-rolled steel cooking gas cylinder finished in anti-corrosion powder coat. Equipped with a factory-sealed solid brass valve and reinforced collar ring for safe domestic and commercial kitchens.',
    image: '/src/assets/images/product_gas_cylinder_1796829617246.jpg',
    isDailyDeal: true,
    isBestSeller: true,
    rating: 4.9,
    reviewCount: 428,
    variantGroupLabel: 'Cylinder Size',
    highlights: [
      'Hydrostatically tested to 30 bar safety standard',
      'Anti-rust royal blue powder-coated finish',
      'Compatible with standard domestic & industrial valves',
    ],
    variants: [
      { id: '3kg', label: '3kg Camp', specDetail: '3kg · Tare 4.2kg · Portable', priceNgn: 19500, originalPriceNgn: 23000, stockCount: 34 },
      { id: '6kg', label: '6kg Compact', specDetail: '6kg · Tare 7.8kg · Studio', priceNgn: 29500, originalPriceNgn: 35000, stockCount: 41 },
      { id: '12_5kg', label: '12.5kg Family', specDetail: '12.5kg · Tare 15.2kg · Standard', priceNgn: 48500, originalPriceNgn: 58000, stockCount: 52 },
      { id: '25kg', label: '25kg Catering', specDetail: '25kg · Tare 24.5kg · Heavy', priceNgn: 89000, originalPriceNgn: 102000, stockCount: 19 },
      { id: '50kg', label: '50kg Commercial', specDetail: '50kg · Tare 41.0kg · Industrial', priceNgn: 165000, originalPriceNgn: 185000, stockCount: 11 },
    ],
  },
  {
    id: 'brn-glass-3',
    name: 'Apex Flame Tempered Glass Gas Stove',
    brand: 'Apex Flame',
    category: 'burners',
    categoryLabel: 'Burners & Stoves',
    shortSpec: '8mm Toughened Glass · Brass Burners',
    description:
      'High-efficiency tabletop gas cooker featuring forged brass burner caps, auto-piezo ignition, and heavy cast-iron pan supports. Delivers crisp blue flame combustion with up to 22% gas savings.',
    image: '/src/assets/images/product_tabletop_burner_1796829617660.jpg',
    isDailyDeal: true,
    isBestSeller: true,
    rating: 4.8,
    reviewCount: 312,
    variantGroupLabel: 'Burner Configuration',
    highlights: [
      '8mm shatter-resistant tempered black glass top',
      '100% solid forged brass cyclone burner heads',
      'Auto-ignition knob with child-safe flame lock',
    ],
    variants: [
      { id: '2b', label: '2-Burner', specDetail: '2-Burner · 72cm · Low Pressure', priceNgn: 46000, originalPriceNgn: 54000, stockCount: 28 },
      { id: '3b', label: '3-Burner', specDetail: '3-Burner · 84cm · Low Pressure', priceNgn: 64000, originalPriceNgn: 78000, stockCount: 37 },
      { id: '4b', label: '4-Burner', specDetail: '4-Burner · 92cm · Low Pressure', priceNgn: 84000, originalPriceNgn: 98000, stockCount: 16 },
    ],
  },
  {
    id: 'brn-cast-ind',
    name: 'Heavy-Duty Cast Iron Commercial Burner',
    brand: 'Ebuka ProHeat',
    category: 'burners',
    categoryLabel: 'Burners & Stoves',
    shortSpec: 'High-Pressure · Braided Hose Ready',
    description:
      'Engineered for catering kitchens, restaurants, and large-pot outdoor cooking. Features a thick welded steel frame, high-output cast iron burner ring, and precision brass high-pressure ball valve.',
    image: '/src/assets/images/product_commercial_burner_1796829617914.jpg',
    isBestSeller: true,
    rating: 4.9,
    reviewCount: 194,
    variantGroupLabel: 'Stand Size & Power',
    highlights: [
      'Supports pots up to 120kg without frame flex',
      '45,000 BTU rapid boil commercial flame output',
      'Includes solid brass high-pressure control valve',
    ],
    variants: [
      { id: 'single-hp', label: 'Single Burner', specDetail: 'Single · 45,000 BTU · High-Pressure', priceNgn: 38000, originalPriceNgn: 44000, stockCount: 25 },
      { id: 'double-hp', label: 'Double Frame', specDetail: 'Double · 90,000 BTU · Catering', priceNgn: 72000, originalPriceNgn: 84000, stockCount: 14 },
      { id: 'triple-hp', label: 'Triple Banquet', specDetail: 'Triple · 135,000 BTU · Industrial', priceNgn: 108000, originalPriceNgn: 124000, stockCount: 8 },
    ],
  },
  {
    id: 'app-airfryer-pro',
    name: 'AeroPro Digital Touchscreen Air Fryer',
    brand: 'AeroPro',
    category: 'appliances',
    categoryLabel: 'Kitchen Appliances',
    shortSpec: '360° Rapid Air · Brushed Steel',
    description:
      'Oil-free digital convection air fryer with 10 one-touch presets, brushed stainless steel front housing, and dishwasher-safe non-stick crisper basket for fast family meals.',
    image: '/src/assets/images/product_kitchen_appliances_1796829618585.jpg',
    isDailyDeal: true,
    isBestSeller: true,
    rating: 4.8,
    reviewCount: 267,
    variantGroupLabel: 'Basket Capacity',
    highlights: [
      'Up to 85% less oil with rapid 200°C circulation',
      'Brushed stainless steel & matte heat-safe chassis',
      'Auto shut-off & shake reminder chime',
    ],
    variants: [
      { id: '5_5l', label: '5.5L Family', specDetail: '5.5L · 1700W · Single Basket', priceNgn: 92000, originalPriceNgn: 112000, stockCount: 23 },
      { id: '8_0l', label: '8.0L Dual XL', specDetail: '8.0L · 2200W · Dual Zone', priceNgn: 128000, originalPriceNgn: 149000, stockCount: 15 },
    ],
  },
  {
    id: 'cook-set-12',
    name: 'Heritage Stainless & Ceramic Cookware Set',
    brand: 'Ebuka Heritage',
    category: 'cookware',
    categoryLabel: 'Cookware & Pots',
    shortSpec: 'Tri-Ply Base · Copper Accents',
    description:
      'Complete kitchen cookware suite pairing surgical-grade 304 stainless steel stockpots, a rapid pressure cooker, and PFOA-free ceramic non-stick skillets with tempered glass lids.',
    image: '/src/assets/images/product_cookware_set_1796829618776.jpg',
    isDailyDeal: true,
    isBestSeller: true,
    rating: 4.9,
    reviewCount: 351,
    variantGroupLabel: 'Set Size',
    highlights: [
      'Works on gas burners, induction & electric hobs',
      'Encapsulated aluminum core for even heat distribution',
      'Riveted cool-touch copper-toned ergonomic handles',
    ],
    variants: [
      { id: '8pc', label: '8-Piece Starter', specDetail: '8-Piece · 3 Pots + 1 Pan + Lids', priceNgn: 78000, originalPriceNgn: 92000, stockCount: 19 },
      { id: '12pc', label: '12-Piece Complete', specDetail: '12-Piece · Incl. Pressure Pot', priceNgn: 115000, originalPriceNgn: 138000, stockCount: 22 },
      { id: '16pc', label: '16-Piece Chef', specDetail: '16-Piece · Full Bridal & Utensils', priceNgn: 154000, originalPriceNgn: 179000, stockCount: 9 },
    ],
  },
  {
    id: 'brn-standing-4',
    name: 'Complete 4-Burner Gas Cooker & Oven',
    brand: 'Ebuka MasterChef',
    category: 'burners',
    categoryLabel: 'Burners & Stoves',
    shortSpec: 'Built-In Oven · Auto Ignition',
    description:
      'Freestanding stainless steel kitchen range featuring 4 Euro-pool gas burners, double-glass oven door with rotisserie grill, and lower cylinder/tray storage compartment.',
    image: '/src/assets/images/hero_kitchen_showcase_1796829616558.jpg',
    isBestSeller: true,
    rating: 4.9,
    reviewCount: 178,
    variantGroupLabel: 'Cooker Dimension',
    highlights: [
      'Integrated gas oven + top infrared grill',
      'Flame failure safety thermocouple on every burner',
      'Heavy matte cast-iron pan grates',
    ],
    variants: [
      { id: '50x50', label: '50x50cm 4-Burner', specDetail: '50x50cm · 4-Burner + Oven', priceNgn: 245000, originalPriceNgn: 275000, stockCount: 12 },
      { id: '60x60', label: '60x60cm Chef Pro', specDetail: '60x60cm · Wok Burner + Grill', priceNgn: 340000, originalPriceNgn: 385000, stockCount: 9 },
      { id: '90x60', label: '90x60cm 5-Burner', specDetail: '90x60cm · 5-Burner Wide Oven', priceNgn: 490000, originalPriceNgn: 545000, stockCount: 5 },
    ],
  },
  {
    id: 'app-blender-vel',
    name: 'Velocity Heavy-Duty Glass Blender',
    brand: 'Velocity',
    category: 'appliances',
    categoryLabel: 'Kitchen Appliances',
    shortSpec: '2.0L Borosilicate · Ice & Spice Mill',
    description:
      'High-torque copper motor countertop blender built to crush frozen fruit, beans, and dry spices cleanly with 6-leaf Japanese stainless steel blades.',
    image: '/src/assets/images/product_kitchen_appliances_1796829618585.jpg',
    rating: 4.7,
    reviewCount: 205,
    variantGroupLabel: 'Motor Wattage',
    highlights: [
      'Pure copper motor with thermal overload protection',
      'Thick 2.0L graduated borosilicate glass pitcher',
      'Includes dry spice & coffee grinder attachment',
    ],
    variants: [
      { id: '1500w', label: '1500W Home', specDetail: '1500W · 2.0L Glass + Mill', priceNgn: 58000, originalPriceNgn: 68000, stockCount: 29 },
      { id: '2200w', label: '2200W Commercial', specDetail: '2200W · 2.5L + Sound Shield', priceNgn: 86000, originalPriceNgn: 98000, stockCount: 14 },
    ],
  },
  {
    id: 'cyl-composite-lite',
    name: 'FeatherLite Composite LPG Cylinder',
    brand: 'Ebuka GasTech',
    category: 'cylinders',
    categoryLabel: 'Gas Cylinders',
    shortSpec: 'Rust-Proof · Visible Gas Level',
    description:
      'Lightweight translucent fiberglass-composite LPG cylinder that lets you see your exact remaining gas level at a glance. Explosion-resistant, rust-proof, and easy to carry upstairs.',
    visualType: 'cylinder-3kg',
    rating: 4.9,
    reviewCount: 138,
    variantGroupLabel: 'Cylinder Capacity',
    highlights: [
      'Translucent shell shows real-time gas level',
      '50% lighter than traditional steel cylinders',
      'Zero rust on tiled kitchen floors',
    ],
    variants: [
      { id: '6kg-comp', label: '6kg Composite', specDetail: '6kg · 3.8kg Empty Weight', priceNgn: 42000, originalPriceNgn: 48000, stockCount: 21 },
      { id: '12_5kg-comp', label: '12.5kg Composite', specDetail: '12.5kg · 5.9kg Empty Weight', priceNgn: 68000, originalPriceNgn: 76000, stockCount: 18 },
    ],
  },
  {
    id: 'saf-reg-kit',
    name: 'Solid Brass Regulator & Braided Hose Kit',
    brand: 'Ebuka SafetyPro',
    category: 'safety',
    categoryLabel: 'Regulators & Safety',
    shortSpec: 'Pressure Gauge · Anti-Leak Valve',
    description:
      'Complete gas connection safety kit with an excess-flow shutoff brass regulator, pressure gauge dial for leak detection, and a 2-meter stainless steel braided anti-bite hose.',
    visualType: 'regulator-kit',
    isDailyDeal: true,
    rating: 4.9,
    reviewCount: 489,
    variantGroupLabel: 'Pressure Type',
    highlights: [
      'Automatic excess-flow valve shuts off leaks instantly',
      'Rodent-proof 2m stainless steel braided hose',
      'Color-coded pressure gauge shows low gas warning',
    ],
    variants: [
      { id: 'low-dom', label: 'Low-Pressure Home', specDetail: '28-30 mbar · For Glass & Steel Stoves', priceNgn: 14500, originalPriceNgn: 18000, stockCount: 64 },
      { id: 'high-ind', label: 'High-Pressure Pro', specDetail: '0-2 bar · For Cast Iron Burners', priceNgn: 18500, originalPriceNgn: 22000, stockCount: 42 },
      { id: 'gauge-kit', label: 'Leak-Gauge Kit', specDetail: 'Gauge Regulator + 2m Steel Hose + Clips', priceNgn: 22500, originalPriceNgn: 27500, stockCount: 51 },
    ],
  },
  {
    id: 'app-kettle-micro',
    name: 'Precision Kettle & Digital Microwave Suite',
    brand: 'AeroPro',
    category: 'appliances',
    categoryLabel: 'Kitchen Appliances',
    shortSpec: 'Fast Boil · 20L Defrost & Grill',
    description:
      'Pair a double-wall cool-touch stainless steel kettle with a 20-liter digital microwave featuring quick-defrost and child lock—designed for busy modern kitchens.',
    visualType: 'kettle-micro',
    rating: 4.7,
    reviewCount: 146,
    variantGroupLabel: 'Appliance Package',
    highlights: [
      '304 food-grade stainless steel inner kettle wall',
      '700W-900W rapid microwave cavity with glass turntable',
      '1-year R. Ebuka Complete Kitchen warranty',
    ],
    variants: [
      { id: 'kettle', label: '1.7L Steel Kettle', specDetail: '1.7L · 2200W Fast Boil', priceNgn: 24500, originalPriceNgn: 29000, stockCount: 38 },
      { id: 'micro', label: '20L Digital Micro', specDetail: '20L · 800W LED Display', priceNgn: 112000, originalPriceNgn: 126000, stockCount: 17 },
      { id: 'combo', label: 'Full Bundle', specDetail: '20L Microwave + 1.7L Kettle', priceNgn: 129000, originalPriceNgn: 155000, stockCount: 13 },
    ],
  },
  {
    id: 'brn-table-ss',
    name: 'Brushed Steel Auto-Ignition Tabletop Burner',
    brand: 'Ebuka Flame',
    category: 'burners',
    categoryLabel: 'Burners & Stoves',
    shortSpec: 'Compact Steel · Easy Wipe',
    description:
      'Durable stainless steel tabletop gas stove built for everyday reliability in family homes, hostels, and small restaurants. Easy-clean spill trays and steady blue flame control.',
    image: '/src/assets/images/product_tabletop_burner_1796829617660.jpg',
    rating: 4.7,
    reviewCount: 224,
    variantGroupLabel: 'Burner Count',
    highlights: [
      'Heavy 0.6mm brushed stainless steel body',
      'Detachable drip trays for 30-second cleanup',
      'Low gas consumption swirl flame ports',
    ],
    variants: [
      { id: '1b-ss', label: '1-Burner', specDetail: '1-Burner · Student / Studio', priceNgn: 21000, originalPriceNgn: 25000, stockCount: 47 },
      { id: '2b-ss', label: '2-Burner', specDetail: '2-Burner · Standard Family', priceNgn: 36500, originalPriceNgn: 42000, stockCount: 39 },
      { id: '3b-ss', label: '3-Burner', specDetail: '3-Burner · Triple Zone', priceNgn: 52000, originalPriceNgn: 60000, stockCount: 24 },
    ],
  },
  {
    id: 'cook-pressure-8',
    name: 'RapidSeal Tri-Ply Pressure Cooker',
    brand: 'Ebuka Heritage',
    category: 'cookware',
    categoryLabel: 'Cookware & Pots',
    shortSpec: 'Triple Safety Lock · Fast Tenderizing',
    description:
      'Cuts bean, beef, and stew cooking time by up to 65% while locking in flavor. Equipped with triple pressure-release valves and a silicone gasket seal.',
    image: '/src/assets/images/product_cookware_set_1796829618776.jpg',
    rating: 4.8,
    reviewCount: 183,
    variantGroupLabel: 'Pot Volume',
    highlights: [
      'Triple safety valve + locking lid indicator',
      'Thick induction-compatible tri-ply base',
      'Spare silicone sealing ring included',
    ],
    variants: [
      { id: '6l', label: '6 Liters', specDetail: '6L · Everyday Family Size', priceNgn: 49000, originalPriceNgn: 56000, stockCount: 26 },
      { id: '9l', label: '9 Liters', specDetail: '9L · Large Pot Size', priceNgn: 64000, originalPriceNgn: 74000, stockCount: 19 },
      { id: '12l', label: '12 Liters', specDetail: '12L · Event & Catering', priceNgn: 82000, originalPriceNgn: 94000, stockCount: 12 },
    ],
  },
];

export const SEEDED_REVIEWS: ProductReview[] = [
  {
    id: 'seed-rev-1',
    productId: 'cyl-pro-lpg',
    userId: 'community-1',
    authorName: 'Chidinma Okafor',
    rating: 5,
    title: 'Heavy gauge steel and sealed brass valve',
    comment:
      'Ordered the 12.5kg cylinder with the leak-gauge regulator kit. Delivered the same afternoon in Lagos with the factory seal intact and zero valve smell.',
    verifiedPurchase: true,
    createdAtMs: Date.now() - 86400000 * 4,
    isCommunityShowcase: true,
  },
  {
    id: 'seed-rev-2',
    productId: 'cyl-pro-lpg',
    userId: 'community-2',
    authorName: 'Tunde Adeyemi',
    rating: 5,
    title: '25kg catering size is rock solid',
    comment:
      'We run two of these for our grill spot. The powder coat resists rust and the valve threads fit our commercial regulators effortlessly.',
    verifiedPurchase: true,
    createdAtMs: Date.now() - 86400000 * 9,
    isCommunityShowcase: true,
  },
  {
    id: 'seed-rev-3',
    productId: 'brn-glass-3',
    userId: 'community-3',
    authorName: 'Amaka Nwosu',
    rating: 5,
    title: 'Blue flame and wipes clean in seconds',
    comment:
      'Upgraded to the 3-burner tempered glass stove. Auto-ignition lights on the first click and my heavy stainless stockpot sits steady without wobbling.',
    verifiedPurchase: true,
    createdAtMs: Date.now() - 86400000 * 3,
    isCommunityShowcase: true,
  },
  {
    id: 'seed-rev-4',
    productId: 'brn-cast-ind',
    userId: 'community-4',
    authorName: 'Chef Ibrahim Musa',
    rating: 5,
    title: 'Boils 60L jollof pots fast',
    comment:
      'The double catering frame holds huge aluminum pots with zero bending. Paired it with the high-pressure brass hose and heat control is spot on.',
    verifiedPurchase: true,
    createdAtMs: Date.now() - 86400000 * 6,
    isCommunityShowcase: true,
  },
  {
    id: 'seed-rev-5',
    productId: 'app-airfryer-pro',
    userId: 'community-5',
    authorName: 'Ngozi Eze',
    rating: 5,
    title: 'Crispy plantain & chicken with almost no oil',
    comment:
      'The 8.0L dual zone lets me roast chicken on one side and yam fries on the other. Quiet fan and very easy to wash.',
    verifiedPurchase: true,
    createdAtMs: Date.now() - 86400000 * 2,
    isCommunityShowcase: true,
  },
  {
    id: 'seed-rev-6',
    productId: 'cook-set-12',
    userId: 'community-6',
    authorName: 'Folake Balogun',
    rating: 5,
    title: 'Complete bridal kitchen upgrade',
    comment:
      'Heavy bottom pots that do not burn stews. Even the pressure cooker came with an extra gasket. Worth every naira.',
    verifiedPurchase: true,
    createdAtMs: Date.now() - 86400000 * 5,
    isCommunityShowcase: true,
  },
];

export function formatPrice(amountNgn: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    const usd = Math.round(amountNgn / 1550);
    return `$${usd.toLocaleString('en-US')}`;
  }
  return `₦${Math.round(amountNgn).toLocaleString('en-NG')}`;
}

export function getDiscountPct(priceNgn: number, originalPriceNgn: number): number {
  if (originalPriceNgn <= priceNgn) return 0;
  return Math.round(((originalPriceNgn - priceNgn) / originalPriceNgn) * 100);
}
