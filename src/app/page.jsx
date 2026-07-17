'use client';

// NOTE ON FONTS: headings use `font-serif` (Tailwind's default serif stack) for
// an elegant boutique feel. For a more distinctive look, load a display serif
// like "Playfair Display" via next/font/google in your layout.tsx, e.g.:
//   import { Playfair_Display } from 'next/font/google';
//   const playfair = Playfair_Display({ subsets: ['latin'], variable: '--font-serif' });
// then extend Tailwind's fontFamily.serif to use var(--font-serif).

import React, { useState } from 'react';
import { ShoppingCart, Phone, Package, Plus, Minus, Trash2, ArrowLeft, CheckCircle2, Search, ShieldCheck, Loader2, AlertCircle, Star } from 'lucide-react';
import { db } from '../lib/firebase';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import PRODUCT_REVIEWS from '../lib/productReviews';

// --- FIREBASE SETUP (required for real order tracking) ---
// 1. Create a free project at https://console.firebase.google.com
// 2. Register a Web App and copy the config into src/lib/firebase.js
// 3. In Build > Firestore Database, create a database (test mode is fine while developing)
// 4. Add your six Firebase config values to .env.local, e.g.:
//      NEXT_PUBLIC_FIREBASE_API_KEY=...
//      NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
//      NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
//      NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=...
//      NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
//      NEXT_PUBLIC_FIREBASE_APP_ID=...
// 5. Run: npm install firebase
// 6. Orders are stored as documents in the 'orders' collection, keyed by tracking_id.
//    To advance an order's status, edit the `status` field for its document directly
//    in the Firestore console: 'Processing' -> 'Dispatched' -> 'In Transit' -> 'Delivered'.

const ORDER_STAGES = ['Processing', 'Dispatched', 'In Transit', 'Delivered'];

// --- CATEGORY DEFINITIONS ---
// Each category has a name and an accent color used for its placeholder images
// and its filter chip. Swap the `image` fields on products below for real
// product photos whenever you have them — the placehold.co URLs are just
// stand-ins so the grid renders correctly today.
const CATEGORIES = [
  { key: 'Premium Vibrators', color: 'be185d' },
  { key: 'Vibrators', color: 'db2777' },
  { key: 'Small Vibrators', color: 'ec4899' },
  { key: 'Rabbit Vibrators', color: 'c026d3' },
  { key: 'Couples Toys', color: 'e11d48' },
  { key: 'Male Toys', color: '0369a1' },
  { key: 'Prostate Massagers', color: '059669' },
  { key: 'Anal Toys', color: '0d9488' },
  { key: 'Dildos', color: 'c2410c' },
  { key: 'Strap-ons', color: '9333ea' },
  { key: 'BDSM', color: '991b1b' },
  { key: 'Lingerie', color: 'f43f5e' },
  { key: 'Plus Size Lingerie', color: 'fb7185' },
  { key: 'Vitality', color: 'b45309' },
  { key: 'Lubricants & Massage', color: '0284c7' },
  { key: 'Wellness', color: '0f766e' },
  { key: 'Cosplay & Roleplay', color: 'ea580c' },
  { key: 'Nipple Toys', color: 'be123c' },
  { key: 'Bridal & Honeymoon', color: 'ca8a04' },
  { key: 'App-Controlled Toys', color: '4f46e5' },
];

const CATEGORY_COLORS = CATEGORIES.reduce((acc, c) => { acc[c.key] = c.color; return acc; }, {});
// Generates a placeholder image tinted to the product's category color.
// Swap this out for a real product photo URL whenever one is available.
const img = (category, label) => `https://placehold.co/400x400/fdf2f8/${CATEGORY_COLORS[category]}?text=${encodeURIComponent(label)}`;

// Short fallback description shown per category when a product doesn't have
// its own custom `description` field set. Override any individual product by
// adding a `description: '...'` field directly on that product's entry above.
const CATEGORY_DESCRIPTIONS = {
  'Premium Vibrators': 'A premium-grade pick built for a more powerful, refined experience, with app or remote control on select models.',
  'Vibrators': 'A reliable, easy-to-use vibrator with multiple intensity settings for solo or partnered play.',
  'Small Vibrators': 'Compact and discreet, perfect for travel or quick, focused stimulation.',
  'Rabbit Vibrators': 'Dual stimulation design targeting both internal and external pleasure points at once.',
  'Couples Toys': 'Designed to be enjoyed together, adding a new dimension of shared intimacy.',
  'Male Toys': 'A body-safe stroker or masturbator designed for realistic sensation and easy cleanup.',
  'Prostate Massagers': 'Ergonomically curved for comfortable, targeted prostate stimulation.',
  'Anal Toys': 'Beginner-friendly to advanced anal toys, body-safe and easy to clean.',
  'Dildos': 'A realistic or sculptural dildo made from body-safe materials for satisfying, customizable play.',
  'Strap-ons': 'A secure, adjustable harness and dildo combo built for confident, comfortable wear.',
  'BDSM': 'Quality bondage and impact gear for exploring power play safely.',
  'Lingerie': 'Delicate, flattering lingerie designed to make you feel confident and alluring.',
  'Plus Size Lingerie': 'Beautifully tailored lingerie designed to flatter and fit curvier bodies comfortably.',
  'Vitality': 'Supports stamina and performance as part of a healthy intimate life.',
  'Lubricants & Massage': 'A smooth, skin-friendly formula for comfortable play or relaxing massage.',
  'Wellness': 'Everyday intimate wellness essentials for comfort, hygiene, and care.',
  'Cosplay & Roleplay': 'A fun, well-made costume or accessory to bring your roleplay fantasies to life.',
  'Nipple Toys': 'Adjustable, body-safe nipple play accessories for heightened sensitivity.',
  'Bridal & Honeymoon': 'A romantic set designed to make your wedding night or honeymoon extra special.',
  'App-Controlled Toys': 'Connects via app or remote for hands-free control, including long-distance play.',
};

const getProductDescription = (product) =>
  product.description || CATEGORY_DESCRIPTIONS[product.category] || 'A quality intimate product, discreetly packaged and delivered countrywide.';

const PRODUCT_CATALOG = [
  // --- LOVEHONEY SOURCED PRODUCTS ---
  { id: 'lh-1', name: 'Womanizer Premium 2 Clitoral Stimulator', category: 'Premium Vibrators', price: 5299, originalPrice: 7359, discountPercent: 28, image: img('Premium Vibrators', 'Womanizer Premium 2'), images: [
    'https://m.media-amazon.com/images/I/81iQfeIq-vL._AC_UF1000,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/818B+Fcj1PL._AC_UF894,1000_QL80_.jpg',
    'https://www.matildas.co.za/cdn/shop/files/womanizer-premium-2-clitoral-stimulator-6_cdda455c-b14a-4fd7-899b-4d65a1692b1d.jpg?v=1765352408&width=1200',
  ] },
  { id: 'lh-2', name: "We-Vibe Chorus Couple's Vibrator", category: 'Couples Toys', price: 5499, originalPrice: 8209, discountPercent: 33, image: img('Couples Toys', 'We-Vibe Chorus'), images: [
    'https://www.we-vibe.com/media/catalog/product/cache/20f37589e3c378a84cc4a8ed56d276e3/w/v/wvi_chorus_pro_black_gallery_image_01_without_new_label_en.jpg',
    'https://cdn11.bigcommerce.com/s-mga1j5s/images/stencil/1024x1024/products/13343/25616/32444-10__95411.1761659287.jpg?c=2',
    'https://cdn11.bigcommerce.com/s-df0evb79cg/images/stencil/1280x1280/products/3710/19175/wvi-chorus-ce-purple-packaging-image-2__89827.1743005123.jpg?c=2',
    'https://images.sinful.media/v3/assets/blt70200aeea7ce7e0e/blt2b9219d0b107d7c6/66ac832af244397c1f73c4ed/22488-we-vibe-chorus-par-vibrator-med-fjernbetjening-og-app_01_app.jpg?quality=90&width=2560&height=auto&format=webp&auto=webp&disable=upscale',
  ] },
  { id: 'lh-3', name: 'Fifty Shades of Grey Rabbit Vibrator', category: 'Vibrators', price: 4599, originalPrice: 7079, discountPercent: 35, image: img('Vibrators', 'Rabbit Vibrator'), images: [
    'https://m.media-amazon.com/images/I/71sD3O9yPWL._AC_UF894,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/51ROB8f+1NS.jpg',
    'https://in.imbesharam.com/cdn/shop/products/fifty-shades-of-grey-greedy-girls-g-spot-rabbit-vibrator-package-india.jpg?v=1655983853',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ8urUqc8X0HDvO72cNslnCsudhrNtadqNTTxLckh10vox-mxV4Xa52EDIm&s=10',
  ] },
  { id: 'lh-4', name: 'Arcwave Ion Smart Male Masturbator', category: 'Male Toys', price: 5399, originalPrice: 7709, discountPercent: 30, image: img('Male Toys', 'Arcwave Ion'), images: [
    'https://hips.hearstapps.com/hmg-prod/images/image-1601478860.png',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTrLFDmZ1wZlxUWKV86RorgFZdZbhs6B1-DtKF3uUI5SfWpn5ZBxYKoqc4&s=10',
    'https://m.media-amazon.com/images/I/61htNgQ83LL._AC_UF1000,1000_QL80_.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQNDSZ_jvEw8f0jk4qk4hlTOpGPPdCN9RJLAQMsL6SssgZbpTWxp7YnQEIw&s=10',
  ] },
  { id: 'lh-5', name: 'We-Vibe Tango X Bullet Vibrator', category: 'Small Vibrators', price: 4199, originalPrice: 5999, discountPercent: 30, image: img('Small Vibrators', 'Tango X'), images: [
    'https://m.media-amazon.com/images/I/71QpUhquCVL._AC_UF1000,1000_QL80_.jpg',
    'https://pleasurebetter.com/wp-content/uploads/We-Vibe-Tango-X-Product-Photo.jpg',
    'https://res.cloudinary.com/i8s/image/upload/f_auto,q_auto,w_600/v1/product_images/GV43202/x8pktqjbjujt08vt8232',
  ] },
  { id: 'lh-6', name: 'Late Night Liaison Lace Teddy', category: 'Lingerie', price: 3199, originalPrice: 4099, discountPercent: 22, image: img('Lingerie', 'Lace Teddy'), images: [
    'https://i.ebayimg.com/images/g/oJMAAOSw4yJoXg0O/s-l960.webp',
    'https://i.ebayimg.com/images/g/o5YAAOSw4ihoXgz9/s-l960.webp',
    'https://m.media-amazon.com/images/I/81VCxWX+2GL._AC_UY1000_.jpg',
    'https://amour781.com/cdn/shop/files/F23_OH_LA_LA_CHERI_AZALEA_LACE_TEDDY_1.jpg?v=1762536950',
  ] },
  { id: 'lh-7', name: 'Vintage Bliss Ivory Bra Set', category: 'Lingerie', price: 3699, originalPrice: 4929, discountPercent: 25, image: img('Lingerie', 'Ivory Bra Set'), images: [
    'https://i.ebayimg.com/images/g/ECwAAeSwQSBo-Hwu/s-l1600.webp',
    'https://i.ebayimg.com/images/g/EAoAAeSw1T9o-Hww/s-l960.webp',
    'https://lasensualboutique.com/cdn/shop/files/1_91d3b211-2685-4c70-9c16-faa37a1785e0.png?v=1748500205',
  ] },
  { id: 'lh-8', name: 'Discover Bondage Restraint Kit', category: 'BDSM', price: 3399, originalPrice: 4409, discountPercent: 23, image: img('BDSM', 'Bondage Kit'), images: [
    'https://ke.jumia.is/unsafe/fit-in/500x500/filters:fill(white)/product/90/2376723/1.jpg?0515',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRhIUkw8TRz3bwuUho-u-dO4SfR8k0UwUetNSs69YODyvZcm3Bnh_TDPcD0&s=10',
    'https://m.media-amazon.com/images/I/616NBgNjDOL._AC_US1400_.jpg',
    'https://media.lovehoneyassets.com/i/lovehoney/72392_a39463_black_000?$primary$&h=632&w=474&fmt=auto&qlt=80',
  ] },

  // --- ORIGINAL EROS KENYA PRODUCTS ---
  { id: 'ek-1', name: 'Eros 20 Modes G-Spot Vibrator', category: 'Vibrators', price: 2299, originalPrice: 3539, discountPercent: 35, image: img('Vibrators', 'G-Spot Vibrator'), images: [
    'https://thornandfeather.ca/cdn/shop/files/pd4978-12_02.png?v=1780556469&width=3840',
    'https://hips.hearstapps.com/vader-prod.s3.amazonaws.com/1649325692-84888_a47367_pink_000.jpg?crop=1.00xw:0.751xh;0,0.109xh&resize=980:*',
    'https://pyxis.nymag.com/v1/imgs/6ca/1a2/8b9a98bc6247ddfb06d29c275122cfa45b.rsquare.w600.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ7A3CTyIKSs7dr6ornKH5C7yfPMWpFJLBToVLikmJD2XBOyO1WiD9Vx5sw&s=10',
  ] },
  { id: 'ek-2', name: 'Original Titan Gel Gold 50ml', category: 'Vitality', price: 2599, originalPrice: 3249, discountPercent: 20, image: img('Vitality', 'Titan Gel Gold'), images: [
    'https://m.media-amazon.com/images/I/61vC60sKuML._AC_UF1000,1000_QL80_.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSkHvPTp8J41U8M9ItgyPe8OX6up8hlt6p_15G7Eu6wgwfs4I6fxvefzJCd&s=10',
  ] },
  { id: 'ek-3', name: '7 Inch Flesh Realistic Suction Dildo', category: 'Dildos', price: 2199, originalPrice: 3189, discountPercent: 31, image: img('Dildos', '7 Inch Dildo'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQx2QJTkSgdTIh1ac0L36JhtGVRqJ82RlcVDQVnjtQF6WkfkiCD149sLoj&s=10',
    'https://m.media-amazon.com/images/I/51VNmEfBG6L._AC_UF1000,1000_QL80_.jpg',
    'https://i.ebayimg.com/images/g/iIAAAOSwvtFZ2x2v/s-l400.jpg',
  ] },
  { id: 'ek-4', name: 'Double Purple Strap-on Harness', category: 'Strap-ons', price: 2999, originalPrice: 3659, discountPercent: 18, image: img('Strap-ons', 'Strap-on Harness'), images: [
    'https://m.media-amazon.com/images/I/51hnHI4SLFL._AC_UF1000,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/51nW08XBjDL._AC_UF1000,1000_QL80_.jpg',
    'https://sangyaproject.com/cdn/shop/files/1_c8add09a-16ee-4410-bff2-dfeac57e031e.jpg?v=1737553185&width=2048',
    'https://i.ebayimg.com/images/g/VuMAAeSwV3Rp1Ag0/s-l1200.jpg',
  ] },
  { id: 'ek-5', name: 'Eros Beaded Anal Plug with Cock Ring', category: 'Male Toys', price: 1799, originalPrice: 2189, discountPercent: 18, image: img('Male Toys', 'Beaded Anal Plug'), images: [
    'https://www.bettystoybox.com/cdn/shop/files/bv-079_beaded_butties_bundle_-_1_da080f12-c32d-4ca9-98d1-a1eea7462ab3_700x700.jpg?v=1783361945',
    'https://m.media-amazon.com/images/I/51dJRuC0k9L._AC_UF1000,1000_QL80_.jpg',
    'https://images-na.ssl-images-amazon.com/images/I/61wDGVC2qCL._AC_UL495_SR435,495_.jpg',
  ] },

  // --- NEW: ANAL TOYS ---
  { id: 'an-1', name: 'Silicone Anal Beads, Graduated 7pc', category: 'Anal Toys', price: 1999, originalPrice: 2559, discountPercent: 22, image: img('Anal Toys', 'Anal Beads'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS3aUE0FUb5XKvOYm_bgnt_v9nHasfMcCB3DdQy31sKyQ&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQz-7KvuOSGllL6SCpGBJASkdHI90cu65Q4A12SWWB8Hlyg8a68gxMKDzU&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRzHxx8-FVgNhg7yVn310KJxqkST4RCy3txM3kSjwkjM4gTUOV2FlwUDtM&s=10',
  ] },
  { id: 'an-2', name: 'Remote Control Vibrating Butt Plug', category: 'Anal Toys', price: 2599, originalPrice: 3609, discountPercent: 28, image: img('Anal Toys', 'Vibrating Butt Plug'), images: [
    'https://m.media-amazon.com/images/I/51Jqe1ufcpL._AC_UF1000,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/61vSqGLYcSL.jpg',
    'https://www.sexyland.com.au/cdn/shop/files/Sexyland-230017-Rookie-Slimline-Remote-Control-Vibrating-Butt-Plug-3.jpg?v=1736819998',
    'https://m.media-amazon.com/images/I/513teRUSVRL._AC_UF1000,1000_QL80_.jpg',
  ] },
  { id: 'an-3', name: 'Beginner Silicone Plug Trainer Set (3pc)', category: 'Anal Toys', price: 2299, originalPrice: 3149, discountPercent: 27, image: img('Anal Toys', 'Plug Trainer Set'), images: [
    'https://m.media-amazon.com/images/I/71M4ICyehJL.jpg',
    'https://m.media-amazon.com/images/I/61vtvY7EKaL._AC_UF894,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/71rB5D79kUL.jpg',
  ] },

  // --- NEW: LUBRICANTS & MASSAGE ---
  { id: 'lm-1', name: 'Water-Based Intimate Lubricant 200ml', category: 'Lubricants & Massage', price: 1399, originalPrice: 1689, discountPercent: 17, image: img('Lubricants & Massage', 'Water-Based Lube'), images: [
    'https://m.media-amazon.com/images/I/71QE0yfLBsL._AC_UF1000,1000_QL80_.jpg',
    'https://www.durex.co.za/static/5809e4b5305de31b46a45084cb40e4e6/69142/durex_200ml_ylangylang.png',
  ] },
  { id: 'lm-2', name: 'Silicone-Based Long-Lasting Lubricant 100ml', category: 'Lubricants & Massage', price: 1699, originalPrice: 2539, discountPercent: 33, image: img('Lubricants & Massage', 'Silicone Lube'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUeikeywe5Q3Qvtb_xOX8dluIzEKmQwvV4qZJJ2x6C9g&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ8a-6kMboQIOQ6rvZnehTBLkxVyAfeBWUBPVGBq9FQdOeLpfw5tuy_Wh2D&s=10',
  ] },
  { id: 'lm-3', name: 'Warming Sensation Massage Oil 150ml', category: 'Lubricants & Massage', price: 1899, originalPrice: 2709, discountPercent: 30, image: img('Lubricants & Massage', 'Massage Oil'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQMgy-Nkuq1ZfKWG06mWiK3uW-0L-9xRy_RklS6AowInrLeb0lri3XAf3OI&s=10',
    'https://remedysnutrition.com/cdn/shop/products/Warming-Massage-Oil.jpg?v=1610818169&width=450',
  ] },
  { id: 'lm-4', name: 'Edible Flavoured Lubricant Trio Pack', category: 'Lubricants & Massage', price: 2199, originalPrice: 3189, discountPercent: 31, image: img('Lubricants & Massage', 'Flavoured Lube Trio'), images: [
    'https://m.media-amazon.com/images/I/71z4AkX87ML._AC_UF1000,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/71pxTUdtdcL._AC_UF894,1000_QL80_.jpg',
    'https://i5.walmartimages.com/seo/Hello-Cake-Water-Based-Flavored-Lube-Trio-0-34-fl-oz-3-Count_88b94052-908d-4427-91f8-42e5c5ba6db6.832eef3e3440f056c0f02e0ac16b9088.jpeg?odnHeight=768&odnWidth=768&odnBg=FFFFFF',
  ] },

  // --- NEW: WELLNESS ---
  { id: 'we-1', name: 'Kegel Exercise Ball Set (3pc)', category: 'Wellness', price: 2099, originalPrice: 2839, discountPercent: 26, image: img('Wellness', 'Kegel Ball Set'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTvlAHaWRKdZ_gWBzduGvAZelxWEeh-RK_sVY8QJU4oWde92i4FK35aljaV&s=10',
    'https://images-na.ssl-images-amazon.com/images/I/41x0TNI1joL.jpg',
  ] },
  { id: 'we-2', name: 'Rechargeable Personal Massager', category: 'Wellness', price: 2499, originalPrice: 3249, discountPercent: 23, image: img('Wellness', 'Personal Massager'), images: [
    'https://m.media-amazon.com/images/I/61lsX6ZBhVL._AC_UF1000,1000_QL80_.jpg',
    'https://i5.walmartimages.com/seo/Womanizer-Pro40-Clitoral-Sucking-Toy-Clit-Stimulator-6-Suction-Speeds-Waterproof-Sucker-Vibrator-Rechargeable-Vibrating-Adult-Sex-Toys-Women-Couples_c2652fad-8732-4885-a8b0-426e8722dcb8.6659bcc8d70372851801d298c58b5cbb.jpeg?odnHeight=768&odnWidth=768&odnBg=FFFFFF',
  ] },
  { id: 'we-3', name: 'Discreet Travel Toy Cleaner Spray', category: 'Wellness', price: 1099, originalPrice: 1389, discountPercent: 21, image: img('Wellness', 'Toy Cleaner Spray'), images: [
    'https://m.media-amazon.com/images/I/61f2mtRk-4L.jpg',
  ] },

  // --- NEW: COSPLAY & ROLEPLAY ---
  { id: 'cr-1', name: "Naughty Nurse Roleplay Costume", category: 'Cosplay & Roleplay', price: 2899, originalPrice: 3869, discountPercent: 25, image: img('Cosplay & Roleplay', 'Nurse Costume'), images: [
    'https://www.kamuklife.com/cdn/shop/files/kl6060-4.jpg?v=1765262259&width=360',
    'https://i.ebayimg.com/images/g/XREAAeSw4tVpFFvp/s-l500.jpg',
  ] },
  { id: 'cr-2', name: 'Police Officer Roleplay Set', category: 'Cosplay & Roleplay', price: 2999, originalPrice: 3799, discountPercent: 21, image: img('Cosplay & Roleplay', 'Officer Roleplay Set'), images: [
    'https://m.media-amazon.com/images/I/61B9XEY79fL._AC_SX522_.jpg',
    'https://m.media-amazon.com/images/I/610eDIqoXpL._AC_SX522_.jpg',
    'https://m.media-amazon.com/images/I/61m22FsfhfL._AC_SY500_.jpg',
  ] },
  { id: 'cr-3', name: 'Satin Blindfold & Feather Tickler Duo', category: 'Cosplay & Roleplay', price: 1699, originalPrice: 2539, discountPercent: 33, image: img('Cosplay & Roleplay', 'Blindfold Tickler Duo'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRzqOkZWEqezcxw65o1GuYeJPprkxY7vcZcgbp93sgsn693J0m8Fturym8&s=10',
    'https://m.media-amazon.com/images/I/81a1dsjk8kL._AC_SY300_SX300_QL70_FMwebp_.jpg',
  ] },

  // --- NEW: MORE COUPLES / PREMIUM ---
  { id: 'cp-1', name: 'Remote Control Wearable Panty Vibrator', category: 'Couples Toys', price: 3199, originalPrice: 4319, discountPercent: 26, image: img('Couples Toys', 'Panty Vibrator'), images: [
    'https://m.media-amazon.com/images/I/51YwrDD3fZL._AC_UF1000,1000_QL80_.jpg',
    'https://eroskenya.com/storage/2021/10/sexy-lace-USB-rechargeable-panty-vibrator-wireless-remote-control-1.jpg',
  ] },
  { id: 'cp-2', name: 'Lelo Tiani Duo Couples Massager', category: 'Premium Vibrators', price: 5399, originalPrice: 7819, discountPercent: 31, image: img('Premium Vibrators', 'Lelo Tiani Duo'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpdActMPZH0BUUuPEiFZz3lrt1rzaGkCmPSlbklhppMj7W0qtsB9P6KJA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQXqOgIqup0Eb6jmmJiem6ejB6-HIo8My1UqB7RUq97fs1uR8n7kt28aRs&s=10',
    'https://m.media-amazon.com/images/I/61ru8bBWu8L.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQlSG8-JTD485Ny0F-OeK0ngRpmyUx7mH1CnDYIk6LKuz82jrlhEsbOrmOM&s=10',
  ] },

  // --- NEW: MORE PREMIUM VIBRATORS ---
  { id: 'pv-1', name: 'Lelo Soraya 2 Rabbit Vibrator', category: 'Premium Vibrators', price: 5499, originalPrice: 8089, discountPercent: 32, image: img('Premium Vibrators', 'Lelo Soraya 2'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSs-_CtUO4CbamjzexV5sJt6ehZBaiRchh8aYzWEENrelj8clOK-IxbUFY&s=10',
    'https://m.media-amazon.com/images/I/71po8FGt2IL.jpg',
    'https://m.media-amazon.com/images/I/71zf3xYNSjL._AC_UF894,1000_QL80_.jpg',
    'https://assets.lelo.com/dx/2025-03/Hero_block_1920x840_SORAYA_2_optimized.webp?VersionId=.8wsPfNyRjCvfVCmX8hZ2l1FqsqI_V3B',
  ] },
  { id: 'pv-2', name: 'Womanizer Duo Clitoral & G-Spot Vibrator', category: 'Premium Vibrators', price: 5299, originalPrice: 7259, discountPercent: 27, image: img('Premium Vibrators', 'Womanizer Duo'), images: [
    'https://m.media-amazon.com/images/I/818B+Fcj1PL._AC_UF894,1000_QL80_.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSp4nFWiCP9wydqn4Hu--Bm38754FYPGi1mKgqijM1w3LagcVUHODmy9tbM&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT9g8yQBhczxweJaGpt32LSPOQpbOp-W92QQpMBOdK0jfl1Tvp2U4aHdT8&s=10',
    'https://i5.walmartimages.com/seo/Womanizer-Duo-2-Rechargeable-Clitoral-Sucking-Rabbit-Vibrator-with-14-Intensity-Levels-and-10-Vibration-Modes-Bordeaux_a3f4d684-8344-4b38-b814-dc1ec821dd3e.d59bb5b6e7a332a2a6641d0ed3d35681.jpeg?odnHeight=768&odnWidth=768&odnBg=FFFFFF',
  ] },

  // --- NEW: MORE VIBRATORS ---
  { id: 'vb-1', name: 'Adam & Eve Silicone Wand Massager', category: 'Vibrators', price: 3399, originalPrice: 4659, discountPercent: 27, image: img('Vibrators', 'Wand Massager'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ53o_iIYCsua227CzEJo3R1PBRZQcopKMWUGq7QNDcWA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ8BdvtIKGDm9x0N4kBTCma5eJmwTX2f82DSTzFtiXS-1trqNjZod7PR14&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRoHfECo-rmmBOUOQYU_cAo7aKUy00OknWYQtHuS3lUebvgHbqx1QuLi1l1&s=10',
    'https://m.media-amazon.com/images/I/519pmmD+k1L._AC_UF1000,1000_QL80_.jpg',
  ] },
  { id: 'vb-2', name: '10-Speed Realistic Rabbit Vibrator', category: 'Vibrators', price: 2899, originalPrice: 3869, discountPercent: 25, image: img('Vibrators', 'Rabbit Vibrator 10-Speed'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTDPNcemtSb5yOtq9KDViEweS3IRXxmVs4Z95H8AUZ7Qw&s',
    'https://m.media-amazon.com/images/I/413VxXPar5L._AC_UF1000,1000_QL80_.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSfUpLLWZODkgL8xpb1Pc928aN6T66eFdOSu8f_yTOPFxNqKUmPoUWFno2U&s=10',
  ] },

  // --- NEW: MORE SMALL VIBRATORS ---
  { id: 'sv-1', name: 'Mini Bullet Vibrator Egg', category: 'Small Vibrators', price: 1299, originalPrice: 1729, discountPercent: 25, image: img('Small Vibrators', 'Bullet Vibrator Egg'), images: [
    'https://m.media-amazon.com/images/I/51TnOkSLd-L._AC_SX569_.jpg',
    'https://hips.hearstapps.com/hmg-prod/images/mh-1-24-vibrators-65b17a3e3a557.png?crop=0.502xw:1.00xh;0.498xw,0&resize=1200:*',
    'https://m.media-amazon.com/images/I/61eJ3pfq+JL._AC_UF894,1000_QL80_.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTehdNn8431ccWr0MJhJm3WTbFZP2L6bhNl51YqagNSqfv2mM_f6p--vA5r&s=10',
  ] },
  { id: 'sv-2', name: 'Finger Sleeve Vibrator', category: 'Small Vibrators', price: 1099, originalPrice: 1389, discountPercent: 21, image: img('Small Vibrators', 'Finger Sleeve Vibrator'), images: [
    'https://m.media-amazon.com/images/I/41SpSlxHUgL._AC_SX569_.jpg',
    'https://media.allure.com/photos/65d790c38ad2e879bc99ccbf/3:4/w_640,c_limit/Hot%20Octopuss%20Digit%20Finger%20Bullet%20Vibrator.png',
  ] },
  { id: 'sv-3', name: 'Discreet Lipstick Vibrator', category: 'Small Vibrators', price: 1699, originalPrice: 2539, discountPercent: 33, image: img('Small Vibrators', 'Lipstick Vibrator'), images: [
    'https://m.media-amazon.com/images/I/71fwRTlFy4L._AC_UF1000,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/61akvihuPqL._AC_UF1000,1000_QL80_.jpg',
    'https://i.ebayimg.com/images/g/ayMAAOSw3mpXGnGT/s-l400.jpg',
  ] },

  // --- NEW: RABBIT VIBRATORS ---
  { id: 'rv-1', name: 'Classic Jack Rabbit Vibrator', category: 'Rabbit Vibrators', price: 2699, originalPrice: 3209, discountPercent: 16, image: img('Rabbit Vibrators', 'Classic Jack Rabbit'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS4uriqS_mDa8yCYf8FSMlU4iVEqCZekxyNdgPLrv6v-qFpz4Z_qySH52SK&s=10',
    'https://cdn11.bigcommerce.com/s-vbr7rdwdc0/images/stencil/1280x1280/products/2906/61667/SE-0609-65-3__29485.1705355586.jpg?c=1',
    'https://myplusone.com/cdn/shop/files/03_67045_plusOne_Dual-2.0_AltImage.jpg?v=1778341568&width=1445',
  ] },
  { id: 'rv-2', name: 'Silicone Rotating Rabbit Vibrator', category: 'Rabbit Vibrators', price: 3299, originalPrice: 5079, discountPercent: 35, image: img('Rabbit Vibrators', 'Rotating Rabbit Vibrator'), images: [
    'https://luxfetish.com/cdn/shop/products/rabbit-essentials-rechargeable-double-penetration-rabbit-vibrator-with-rotating-shaft-purple-silicone-04_2000x2000.jpg?v=1619151632',
    'https://trykinsa.com/cdn/shop/files/Gemini_Generated_Image_b6yr58b6yr58b6yr_200x@2x.png?v=1770641094',
  ] },
  { id: 'rv-3', name: 'Lelo Soraya Wave Rabbit Vibrator', category: 'Rabbit Vibrators', price: 5599, originalPrice: 6589, discountPercent: 15, image: img('Rabbit Vibrators', 'Soraya Wave'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTKyTq0MjV5n96gCaZudgYJvGbwCsTQ0QcUit8WwmEs9uGgj7FKQB1e2LZH&s=10',
    'https://media.lovehoneyassets.com/i/lovehoney/80752_a44846_black_000?$primary$&h=632&w=474&fmt=auto&qlt=80',
    'https://m.media-amazon.com/images/I/71WWU-y4CjL.jpg',
  ] },
  { id: 'rv-4', name: 'Budget Dual-Motor Rabbit Vibrator', category: 'Rabbit Vibrators', price: 1999, originalPrice: 2559, discountPercent: 22, image: img('Rabbit Vibrators', 'Dual-Motor Rabbit'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSPvuEwBhgxMATf5xAOMh_K1W-76Di3JofA1AIbfVFReaxk4hF2vEZRcM3C&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRWrx1AOANUwEnu2k0itwf_6jwwdH0LznX-aZLAW1pagg&s',
  ] },

  // --- NEW: MORE COUPLES TOYS ---
  { id: 'cp-3', name: 'We-Vibe Sync 2 Couples Vibrator', category: 'Couples Toys', price: 5299, originalPrice: 7359, discountPercent: 28, image: img('Couples Toys', 'We-Vibe Sync 2'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR6me28hdQe8dKm8F_c9o6vfIaiLXE0a96h9dW39ryAq_swNHp6kG1yLGM&s=10',
    'https://www.we-vibe.com/media/catalog/product/cache/20f37589e3c378a84cc4a8ed56d276e3/w/v/wvi_sync_2_purple.jpg',
  ] },
  { id: 'cp-4', name: 'Vibrating Cock Ring for Couples', category: 'Couples Toys', price: 1699, originalPrice: 2299, discountPercent: 26, image: img('Couples Toys', 'Vibrating Cock Ring'), images: [
    'https://m.media-amazon.com/images/I/61g2zc01u-L.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTnFDxIh2lmMweF9EBzDY1bE41hPsYONRV7hSmwoH0w3Q&s',
    'https://cdn11.bigcommerce.com/s-lm4mhe1hly/images/stencil/original/image-manager/dualclit-main.jpg',
  ] },

  // --- NEW: MORE MALE TOYS ---
  { id: 'mt-1', name: 'Fleshlight Original Pink Lady', category: 'Male Toys', price: 3899, originalPrice: 5339, discountPercent: 27, image: img('Male Toys', 'Fleshlight Pink Lady'), images: [
    'https://m.media-amazon.com/images/I/71OWd0bZ9SL._AC_UF894,1000_QL80_.jpg',
    'https://theenhancedmale.com/cdn/shop/products/fleshlight-original-pink-lady-male-masturbator-masturbators-30868587274_800x.jpg?v=1571610277',
    'https://www.loveislove.com.sg/cdn/shop/products/FleshlightPinkLadyOriginal_1_800x.jpg?v=1679300801',
  ] },
  { id: 'mt-2', name: 'Pocket Stroker Pussy & Mouth Combo', category: 'Male Toys', price: 2099, originalPrice: 2839, discountPercent: 26, image: img('Male Toys', 'Pocket Stroker Combo'), images: [
    'https://m.media-amazon.com/images/I/81O0QIpkA0L._AC_UF1000,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/51ECWCF0eOL._AC_UF350,350_QL80_.jpg',
  ] },

  // --- NEW: PROSTATE MASSAGERS ---
  { id: 'pm-1', name: 'Aneros Helix Prostate Massager', category: 'Prostate Massagers', price: 3499, originalPrice: 4369, discountPercent: 20, image: img('Prostate Massagers', 'Aneros Helix'), images: [
    'https://www.aneros.com/cdn/shop/products/Helix-Syn-Trident-product_1200x_d015799c-3218-486a-98c5-0c57ed4d396b.jpg?v=1666300672&width=2048',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR-KxEmwWFZDqcZS7qFEneHZToWhZAsxR0ozCazhmHCa7bnaDQEf-zQqXk&s=10',
    'https://shopthemensroom.ca/cdn/shop/files/61qiittoqcl_ac_sl1500.png?v=1738869026&width=866',
    'https://www.luxevibes.com/cdn/shop/products/aneros-helix-syn-v-male-sex-toys-aneros-306358_2400x.jpg?v=1725318293',
  ] },
  { id: 'pm-2', name: 'Beginner Silicone Prostate Massager', category: 'Prostate Massagers', price: 1899, originalPrice: 2709, discountPercent: 30, image: img('Prostate Massagers', 'Beginner Prostate Massager'), images: [
    'https://m.media-amazon.com/images/I/61H65-zxTXL._AC_UF1000,1000_QL80_.jpg',
    'https://res.cloudinary.com/i8s/image/upload/f_auto,q_auto,w_600/v1/product_images/506368/loemgibaqhwglnvj4trd',
    'https://cdn5.edenfantasys.com/assets/2024/6/00fb3b2c84874c6b8d0f765e6f134240.jpg?width=500',
    'https://www.4playessentials.co.za/cdn/shop/files/Pleasure_Anchor_Silicone_Prostate_Massager_with_cock_ring.jpg',
  ] },
  { id: 'pm-3', name: 'Vibrating Prostate & Perineum Massager', category: 'Prostate Massagers', price: 2999, originalPrice: 4479, discountPercent: 33, image: img('Prostate Massagers', 'Prostate Perineum Massager'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQHlWq4BzjYqHgVmyG6oRi3GJJHh6FEqyZC0GyzZkwQjQ&s',
    'https://www.pinkgrapes.co.uk/cdn/shop/files/remote_app_prostate_massager_curved_silicone_moving_wiggle_tip_design.png?v=1771424851&width=1445',
  ] },
  { id: 'pm-4', name: 'Lelo Hugo Remote Prostate Massager', category: 'Prostate Massagers', price: 5199, originalPrice: 6929, discountPercent: 25, image: img('Prostate Massagers', 'Lelo Hugo'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS16dQYOayWgR5cCbfh-7RZyqL-CAVALpIjzeDHVa3IDkA7I5UOR_qL9S1-&s=10',
    'https://m.media-amazon.com/images/I/61dsVTvabYL.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRl5xC7lOvLuz4nzbpRF1yIkpGcGv7PyzDyqH1DwvxFkkylhNboMz7Zt-Q&s=10',
  ] },

  // --- NEW: MORE ANAL TOYS ---
  { id: 'at-4', name: 'Glass Anal Plug with Jeweled Base', category: 'Anal Toys', price: 2399, originalPrice: 3479, discountPercent: 31, image: img('Anal Toys', 'Glass Jeweled Plug'), images: [
    'https://m.media-amazon.com/images/I/610Y8TuLobL.jpg',
    'https://m.media-amazon.com/images/I/51vUy7wxiNL.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRXNOyG1n_fQiHxZWdAplOo14DR-TxtXRLel01lAbBPEsm910dwoJFPJ9ES&s=10',
    'https://i.ebayimg.com/images/g/Dp4AAOSwt-thhxv7/s-l400.jpg',
  ] },

  // --- NEW: MORE DILDOS ---
  { id: 'dd-1', name: '8 Inch Realistic Veiny Dildo', category: 'Dildos', price: 2499, originalPrice: 3249, discountPercent: 23, image: img('Dildos', '8 Inch Veiny Dildo'), images: [
    'https://m.media-amazon.com/images/I/71tzCVYZu0L._AC_SY300_SX300_QL70_FMwebp_.jpg',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSfTY8ELfq69-vjIztgQGZCzCVt3OgduPiAFTWIUK4gak6Qvh7lc2aMYn0&s=10',
  ] },
  { id: 'dd-2', name: 'Glass Crystal Dildo', category: 'Dildos', price: 2999, originalPrice: 3799, discountPercent: 21, image: img('Dildos', 'Glass Crystal Dildo'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQlYD0p5hv5hsc8RU-hYOetF6TstFEjhvmVkOcq7kl9hYIOwoy2793Lu-Dx&s=10',
    'https://i.ebayimg.com/images/g/ahIAAOSwz8Jl1G12/s-l1200.jpg',
    'https://m.media-amazon.com/images/I/610riHErtLL.jpg',
    'https://i.ebayimg.com/images/g/idYAAOSwD2Je5ErH/s-l400.jpg',
  ] },
  { id: 'dd-3', name: 'Budget Jelly Dildo 6 Inch', category: 'Dildos', price: 1199, originalPrice: 1789, discountPercent: 33, image: img('Dildos', 'Jelly Dildo 6 Inch'), images: [
    'https://m.media-amazon.com/images/I/31LX-xcKgvL._AC_UF1000,1000_QL80_.jpg',
    'https://www.spocket.co/dropship/gifts-adults/lolicock-6-inch-slim-stick-grape-ice/images/lollicock-6-inch-slim-stick.jpg',
    'https://assets.kogan.com/images/pleasurechest/PLS-7995813495008/3-d5e64caf1f-shots-real-rock-realistic-curved-dildo-with-balls-6-inch-black-3.jpg?auto=webp&bg-color=fff&canvas=1200%2C800&dpr=1&enable=upscale&fit=bounds&height=800&quality=90&width=1200',
  ] },

  // --- NEW: MORE STRAP-ONS ---
  { id: 'so-1', name: 'Beginner Strap-on Kit', category: 'Strap-ons', price: 2599, originalPrice: 3819, discountPercent: 32, image: img('Strap-ons', 'Beginner Strap-on Kit'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT92rnkE89l-U29BrvfWXYsFsOGCRbDvlZQq-WBk7mrM3ot2-GxXnYnV3Q&s=10',
  ] },
  { id: 'so-2', name: 'Hollow Strap-on for Him', category: 'Strap-ons', price: 3199, originalPrice: 4319, discountPercent: 26, image: img('Strap-ons', 'Hollow Strap-on'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTmssh3dSRZLt-mwtX2j3t-LdMwxrhsXO03omkr4NMtZnMBJfXWT3Jz9Tmh&s=10',
    'https://theenhancedmale.com/cdn/shop/files/8-inch-ultra-realistic-dual-density-silicone-hollow-strap-on-for-men-cock-sheaths-43688720498943_1200x.jpg?v=1726173150',
    'https://m.media-amazon.com/images/I/6107ELAN1IL._AC_UF894,1000_QL80_.jpg',
    'https://m.media-amazon.com/images/I/61dfut7ToxL._AC_UF1000,1000_QL80_.jpg',
  ] },
  { id: 'so-3', name: 'Premium Adjustable Harness with Dildo', category: 'Strap-ons', price: 3699, originalPrice: 4739, discountPercent: 22, image: img('Strap-ons', 'Adjustable Harness'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRY1FoBdFm_C-XtXzxrjy_s70SeGzK20h_9X3MCFutqOg&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTwrUQt7xhbTDP1NcllLq9kbZwaFbjceL-ALQGMHwrl2Q&s',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQdHGb_gPwZMif3hmVwgKWSraegvKcFgfw6TasvWD1Qjw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSa5mMcLP7fGpnIZU7pS6PbQKY93z4jMn74Uj2bZfHZSg&s',
  ] },

  // --- NEW: MORE BDSM ---
  { id: 'bd-1', name: 'Leather Wrist & Ankle Cuffs Set', category: 'BDSM', price: 2599, originalPrice: 3609, discountPercent: 28, image: img('BDSM', 'Leather Cuffs Set'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQuCszSy7NluLuqNv9n83H_cNrWT9OgLL_DfFtTCKYtiQ&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQr4UfMTepuPniWk5NOYdVhqxbp3eXUNuQVyp2Va6c9pA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRE0AYVNi8MgX6zIKKvea8PjV2BPXtgNg0CxgXdrAmJ7Q&s=10',
  ] },
  { id: 'bd-2', name: 'Bondage Rope 10m Silk Feel', category: 'BDSM', price: 1499, originalPrice: 2109, discountPercent: 29, image: img('BDSM', 'Bondage Rope'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjhA5sFgIP_FAIihVJKqO5SKkCJiYNPMAHCZTE9ouNLw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSGy70UkohQ9ylEsbPgSO0kztb7m7Cvr-B990-V8fFQtA&s=10',
  ] },
  { id: 'bd-3', name: 'Deluxe Spanking Paddle', category: 'BDSM', price: 1899, originalPrice: 2709, discountPercent: 30, image: img('BDSM', 'Spanking Paddle'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ0qeFJ3ANYF_4X1Hocf61lX2H2jac465RqbYzLtaa7VQ&s',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRGpnQDgVCqMesGAJsZQaVMIP-vF9PPSkMKDQyTg6iv0g&s=10',
  ] },

  // --- NEW: MORE LINGERIE ---
  { id: 'li-1', name: 'Sheer Mesh Babydoll Set', category: 'Lingerie', price: 2499, originalPrice: 3249, discountPercent: 23, image: img('Lingerie', 'Mesh Babydoll Set'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ4MCPfhVc6kbitxFRSnL5Gz5KiiEJaTENEe40rErWJlw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT-oclOwlI0POWXtI-3CnroaNnUkrPFosq7zUPJJ1pcQw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ8YEsELjlr9iFx9mTzSrAfjz5m2F_e5aVhE8tShcR7PA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSajrsoXlERN_2fB_wXk-78iOqgl-kaIHSzDryTRMvjDg&s=10',
  ] },
  { id: 'li-2', name: 'Fishnet Bodystocking', category: 'Lingerie', price: 1699, originalPrice: 2539, discountPercent: 33, image: img('Lingerie', 'Fishnet Bodystocking'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSMPyR6hVCytLWkh7YDkBFpqJ0zBSD6BeC8SPkYKcedxA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRgfWGkJ3gsbs6iiS7QmDg5P8IbtJbG41nKLD2qGeBDzA&s=10',
  ] },

  // --- NEW: PLUS SIZE LINGERIE ---
  { id: 'pl-1', name: 'Plus Size Lace Chemise', category: 'Plus Size Lingerie', price: 2899, originalPrice: 3869, discountPercent: 25, image: img('Plus Size Lingerie', 'Plus Size Lace Chemise'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSakSNBZZ-FdpGqD-EVOR07r-0XsNczphVbqb-0w0GngA&s=10',
  ] },
  { id: 'pl-2', name: 'Plus Size Fishnet Teddy', category: 'Plus Size Lingerie', price: 2599, originalPrice: 3819, discountPercent: 32, image: img('Plus Size Lingerie', 'Plus Size Fishnet Teddy'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR5kTAmo6difbtnnB3LwdyqTtOyFahygDiseA8L5Jzx7w&s=10',
  ] },
  { id: 'pl-3', name: 'Curvy Fit Satin Robe Set', category: 'Plus Size Lingerie', price: 3199, originalPrice: 4569, discountPercent: 30, image: img('Plus Size Lingerie', 'Curvy Satin Robe Set'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSVRX5v7C19ZB45jQN8mMRPztppdAFnxK7U_HZ_NkdUjQfmrh4ayeKNhvE&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSWdv1VmKWgELJbSzZnntWjgtkExaRURGfHZUByV-O3hA&s=10',
  ] },
  { id: 'pl-4', name: 'Plus Size Corset with Garters', category: 'Plus Size Lingerie', price: 3499, originalPrice: 4369, discountPercent: 20, image: img('Plus Size Lingerie', 'Plus Size Corset'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTGcqRAi6ZhBTgMIgYmMgMLjgmIzvfxs2DKXkmXMmlT-A&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTQKA39VYA7bbd0B3VhQ_Yqnf6SOdMilGGLOpZKwJWqPw&s=10',
  ] },

  // --- NEW: MORE VITALITY ---
  { id: 'vt-1', name: 'Delay Spray for Men 15ml', category: 'Vitality', price: 1699, originalPrice: 2539, discountPercent: 33, image: img('Vitality', 'Delay Spray'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR9XoCBQT7DdHIV9-E505ueagqm71j7WsnSrtWPnUMciIvFwbK1FAcKExoZ&s=10',
    'https://eroskenya.com/storage/2023/07/penielii-delay-spray-penis-enlargment-longer-sex-for-men.jpg',
  ] },
  { id: 'vt-2', name: 'Herbal Vitality Capsules (30ct)', category: 'Vitality', price: 2199, originalPrice: 3189, discountPercent: 31, image: img('Vitality', 'Vitality Capsules'), images: [
    'https://bepurer.com/cdn/shop/files/the-vitality-capsule-285917.jpg?v=1739052349',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAWybJLnb29ZaVGLY55negviM8VzF82NL8rGD5cE4zZ0aOUCUFV08jyrU&s=10',
  ] },
  { id: 'vt-3', name: 'Premium Performance Gel 30ml', category: 'Vitality', price: 2899, originalPrice: 3869, discountPercent: 25, image: img('Vitality', 'Performance Gel'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ7HD3UnN_EWo4mvjJkuCod1jWc6rzClP1DbhyVDmTEEA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTxUYfT63es8Q7LTl3Uy2AxIkmCoZR9gutQXidBPWKxLQ&s=10',
  ] },

  // --- NEW: MORE WELLNESS ---
  { id: 'we-4', name: 'pH-Balanced Intimate Wash 250ml', category: 'Wellness', price: 699, originalPrice: 919, discountPercent: 24, image: img('Wellness', 'Intimate Wash'), images: [
    'https://encrypted-tbn3.gstatic.com/shopping?q=tbn:ANd9GcTeRUSUa_ZvVC0-zOxJ88KvZF6Z0WLVLWDIFqthaplrjaBNytp3oDwZ00wdCPt3F-MxshDW1IPkbOKisO7-xc5YV8rthzhftYnedT7GwG4TQnbggFgAYbtBmbZtMTcT&usqp=CAc',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTWHy4GQQnsF6wLV44Ym_aDu1cs_bvr3Tee_j5Tx94vsw&s=10',
  ] },

  // --- NEW: MORE COSPLAY & ROLEPLAY ---
  { id: 'cr-4', name: 'School Girl Roleplay Set', category: 'Cosplay & Roleplay', price: 2799, originalPrice: 3889, discountPercent: 28, image: img('Cosplay & Roleplay', 'School Girl Set'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQsmPzpuQZe7--UVhXxqhslbj_Jo4St_Hp0VgOQ0e5Dyw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRX3p1csAn8z1PmC9ZIAOm89T7JyFqvRuZ1TRprCCE2Iw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRmz_N36gnmxsEF67kXyPMLTWv2MoubSuEcgS4GjPiqiA&s=10',
  ] },

  // --- NEW: NIPPLE TOYS ---
  { id: 'np-1', name: 'Adjustable Nipple Clamps with Chain', category: 'Nipple Toys', price: 1499, originalPrice: 2109, discountPercent: 29, image: img('Nipple Toys', 'Nipple Clamps Chain'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRL3L2hGlVqqqxC8c0UmK0XxBShY-u3NAbTxFBrjA7iWg&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQQRTV9iFHUl1PSacUBNbqPM7RMop97l6vhH-Eldv19ag&s=10',
  ] },
  { id: 'np-2', name: 'Vibrating Nipple Suckers', category: 'Nipple Toys', price: 2099, originalPrice: 2839, discountPercent: 26, image: img('Nipple Toys', 'Vibrating Nipple Suckers'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSaEPP00Ooe54_-cuNGd-7FZsIw-BbUd9rX_zrBkymslQ&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTwPkFd9zzghIO5DEV1dlYSCmGrBERq_nu5Gbjm_YKTCA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQGi03z0xjMpYQ_r8xrJYCOofrr5k2uievWWlSpnKQAVA&s=10',
  ] },
  { id: 'np-3', name: 'Silicone Nipple Pasties Set', category: 'Nipple Toys', price: 699, originalPrice: 919, discountPercent: 24, image: img('Nipple Toys', 'Nipple Pasties Set') },
  { id: 'np-4', name: 'Magnetic Nipple Clamps Deluxe', category: 'Nipple Toys', price: 1999, originalPrice: 2559, discountPercent: 22, image: img('Nipple Toys', 'Magnetic Nipple Clamps'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQGi03z0xjMpYQ_r8xrJYCOofrr5k2uievWWlSpnKQAVA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRd4u8cQEdcwSMsNfLD54QgIf16vZPGjMD5PDITv4XTRQ&s=10',
  ] },

  // --- NEW: BRIDAL & HONEYMOON ---
  { id: 'br-1', name: 'Honeymoon Couples Gift Box Set', category: 'Bridal & Honeymoon', price: 3999, originalPrice: 5549, discountPercent: 28, image: img('Bridal & Honeymoon', 'Honeymoon Gift Box'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_HF4Vg_si8VX8aRJ0aVkEKM9O3NvtgWRreUYAsUNOiSw4XeIaBYFzzFa7&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQbjZ67knO7UAIrX9t7fAWALY5wmTl8tY87nqoBysxMBw&s=10',
  ] },
  { id: 'br-2', name: 'Bridal Lace Garter & Veil Set', category: 'Bridal & Honeymoon', price: 2299, originalPrice: 3539, discountPercent: 35, image: img('Bridal & Honeymoon', 'Bridal Garter Veil Set'), images: [
    'https://encrypted-tbn2.gstatic.com/shopping?q=tbn:ANd9GcTmRORY5IF9Pe7Vf1xULHeTFgaihJo29H81njpU2DrSpO4lDhSVca7OJRWc4bZgdVjnZ-LlG4Kejq37unCNtFQNg1G9ezEI3jvWHiA0Few&usqp=CAc',
    'https://encrypted-tbn3.gstatic.com/shopping?q=tbn:ANd9GcSPUq60gu6JAuvuMePKOT6MwwlKTuPRRtbyZ4noisV4itJEOLGSu1Q66oOOnDVL4rto-DCCshyUvJT6TJ1nk-9pbTou6TlEc5ZV9pJ9BM0Py7VDVp8oJcuH&usqp=CAc',
  ] },
  { id: 'br-3', name: 'Just Married Silk Robe Duo', category: 'Bridal & Honeymoon', price: 3399, originalPrice: 4659, discountPercent: 27, image: img('Bridal & Honeymoon', 'Silk Robe Duo'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR7Dh8u4n0cWqJdW7atIifVjOd7uNWqSS4B6ztI5KHt5g&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ8lM8NyPhER1-lR5UVzHtH7uc9fH8AJdhFTZCqo-Rc1A&s=10',
  ] },
  { id: 'br-4', name: 'Luxury Honeymoon Massage Candle Set', category: 'Bridal & Honeymoon', price: 2599, originalPrice: 3609, discountPercent: 28, image: img('Bridal & Honeymoon', 'Massage Candle Set'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRaD2jgHT-h5p0GuKQ783khjmUbRqR_QV2x7hDqTp_PnA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRBOyvjyfd14-E9mHkMKjbv4V4RknWYhB9IHuTSMgphmw&s',
  ] },

  // --- NEW: APP-CONTROLLED TOYS ---
  { id: 'ac-1', name: 'Lovense Lush 3 App-Controlled Vibrator', category: 'App-Controlled Toys', price: 4499, originalPrice: 6709, discountPercent: 33, image: img('App-Controlled Toys', 'Lovense Lush 3'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsmvM_GqSZit3eJd_7nZkk-C8yfgFpwKRMevUKrrbpEw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTMeekrkHRRtNBIR_5AMAYl7U_3-lMIx7Ao9k7nt-m3ag&s=10',
  ] },
  { id: 'ac-2', name: 'We-Vibe Jive App-Controlled Wearable', category: 'App-Controlled Toys', price: 4899, originalPrice: 6049, discountPercent: 19, image: img('App-Controlled Toys', 'We-Vibe Jive'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSGwISyN5UnK-XAbyGqceCoar2Q9I3ig3k6nn2wv8daJw&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQHn91FePpHNP2gAsRqkREnRG-3hEVvjzNNDC1a7XYaDw&s',
  ] },
  { id: 'ac-3', name: 'Lovense Max 2 App-Controlled Masturbator', category: 'App-Controlled Toys', price: 4999, originalPrice: 6409, discountPercent: 22, image: img('App-Controlled Toys', 'Lovense Max 2'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT5PmwPXJH4VxOFIGW6vJi2rSEO_eCziWdBtquJazjOuw&s',
    'https://m.media-amazon.com/images/I/61c2ByL3g1L._AC_UF1000,1000_QL80_.jpg',
  ] },
  { id: 'ac-4', name: 'Kiiroo Onyx+ App-Controlled Stroker', category: 'App-Controlled Toys', price: 5199, originalPrice: 6839, discountPercent: 24, image: img('App-Controlled Toys', 'Kiiroo Onyx Plus'), images: [
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSgQwDJhtsqQJw9u4DgZvBhCLHXZfADBjbAWVe_MROwVA&s=10',
    'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT8zBZ5ki6ar6AWEQxKVABhU208M0rJaQCJr62hs8pV-A&s=10',
  ] },
];

export default function App() {
  const [view, setView] = useState('store');
  const [cart, setCart] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeImageIndex, setActiveImageIndex] = useState({}); // { [productId]: index }
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [modalImageIndex, setModalImageIndex] = useState(0);

  // Checkout state
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderComplete, setOrderComplete] = useState(false);
  const [trackingId, setTrackingId] = useState('');

  // Tracking lookup state
  const [trackingInput, setTrackingInput] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingError, setTrackingError] = useState('');
  const [trackingResult, setTrackingResult] = useState(null); // fetched order doc

  const addToCart = (product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, qty: item.qty + 1 } : item);
      }
      return [...prev, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.qty + delta);
        return { ...item, qty: newQty };
      }
      return item;
    }));
  };

  const removeFromCart = (id) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const openProductDetail = (product) => {
    setSelectedProduct(product);
    setModalImageIndex(0);
    setView('product');
  };

  const closeProductDetail = () => {
    setSelectedProduct(null);
    setView('store');
  };

  const showNextModalImage = () => {
    if (!selectedProduct) return;
    const gallery = selectedProduct.images && selectedProduct.images.length > 0 ? selectedProduct.images : [selectedProduct.image];
    setModalImageIndex(prev => (prev + 1) % gallery.length);
  };

  const showPrevModalImage = () => {
    if (!selectedProduct) return;
    const gallery = selectedProduct.images && selectedProduct.images.length > 0 ? selectedProduct.images : [selectedProduct.image];
    setModalImageIndex(prev => (prev - 1 + gallery.length) % gallery.length);
  };

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const deliveryFee = Math.round(subtotal * 0.10);
  const grandTotal = subtotal + deliveryFee;

  // Builds the WhatsApp message text, including the tracking ID so the
  // customer and the shop both have it from the very first message.
  const generateWhatsAppLink = (orderTrackingId) => {
    const phone = "254792296113";
    let text = `Hello! I would like to place an order (Tracking ID: ${orderTrackingId}):\n\n`;
    cart.forEach(item => {
      text += `- ${item.qty}x ${item.name} (KSh ${item.price.toLocaleString()})\n`;
    });
    text += `\nSubtotal: KSh ${subtotal.toLocaleString()}\nDelivery (10%): KSh ${deliveryFee.toLocaleString()}\n*Total Payable: KSh ${grandTotal.toLocaleString()}*\n\nPlease advise on the nearest pickup point and how to pay.`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  };

  // Single entry point for placing an order: generate a tracking ID, save the
  // order to Firestore so it can be looked up later, then hand off to
  // WhatsApp with that ID already in the message.
  const handleWhatsAppOrder = async () => {
    if (cart.length === 0) return;
    setIsSubmittingOrder(true);

    const newTrackingId = `IH-${Math.floor(Math.random() * 1000000)}`;

    try {
      await setDoc(doc(db, 'orders', newTrackingId), {
        tracking_id: newTrackingId,
        items: cart,
        subtotal,
        delivery_fee: deliveryFee,
        total: grandTotal,
        status: 'Processing',
        created_at: serverTimestamp(),
      });
    } catch (error) {
      console.error('Order save failed:', error);
      // We still proceed to WhatsApp even if the save fails, so the customer
      // isn't blocked from ordering — but warn them their tracking ID may
      // not be looked-up-able later.
      alert("We couldn't save this order for tracking, but you can still continue on WhatsApp. Please mention this tracking ID to support: " + newTrackingId);
    }

    const whatsappUrl = generateWhatsAppLink(newTrackingId);
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

    setIsSubmittingOrder(false);
    setTrackingId(newTrackingId);
    setOrderComplete(true);
    setCart([]);
  };

  const handleTrackOrder = async () => {
    const id = trackingInput.trim().toUpperCase();
    if (!id) return setTrackingError('Please enter a tracking ID.');

    setTrackingLoading(true);
    setTrackingError('');
    setTrackingResult(null);

    try {
      const docSnap = await getDoc(doc(db, 'orders', id));
      setTrackingLoading(false);

      if (!docSnap.exists()) {
        setTrackingError("We couldn't find an order with that tracking ID. Double-check it and try again.");
        return;
      }
      setTrackingResult(docSnap.data());
    } catch (err) {
      setTrackingLoading(false);
      setTrackingError("Something went wrong looking up that order. Please try again.");
    }
  };

  const filteredCatalog = PRODUCT_CATALOG.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'All' || p.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  // Count products per category for the chip badges
  const categoryCounts = CATEGORIES.reduce((acc, c) => {
    acc[c.key] = PRODUCT_CATALOG.filter(p => p.category === c.key).length;
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-rose-50/40 text-stone-900 font-sans pb-24">

      {/* Global Navigation Header */}
      <header className="bg-white/90 backdrop-blur-sm border-b border-rose-100 sticky top-0 z-40 shadow-sm shadow-rose-100/50">
        <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => { setView('store'); setActiveCategory('All'); }}>
            <div className="w-10 h-10 bg-gradient-to-br from-rose-600 to-rose-800 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-md shadow-rose-200">
              IH
            </div>
            <div>
              <h1 className="font-serif font-bold text-xl tracking-tight text-stone-900 leading-tight">
                Intimate <span className="text-rose-700 italic">Haven</span>
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-rose-400 font-semibold">18+ Discreet Delivery</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <button onClick={() => setView('tracking')} className="hidden md:flex text-stone-500 hover:text-rose-700 text-sm font-semibold items-center gap-1 transition-colors">
              <Package size={16} /> Track Order
            </button>
            <button
              onClick={() => setView('cart')}
              className="relative p-2 text-stone-600 hover:text-rose-700 transition"
            >
              <ShoppingCart size={24} />
              {cart.length > 0 && (
                <span className="absolute top-0 right-0 bg-rose-600 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-sm animate-in zoom-in duration-300">
                  {cart.reduce((sum, item) => sum + item.qty, 0)}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Category Filter Bar */}
        {view === 'store' && (
          <div className="max-w-6xl mx-auto px-4 pb-3 overflow-x-auto">
            <div className="flex gap-2 w-max">
              <button
                onClick={() => setActiveCategory('All')}
                className={`whitespace-nowrap text-xs font-bold px-4 py-2 rounded-full border transition-colors ${
                  activeCategory === 'All'
                    ? 'bg-rose-800 text-white border-rose-800 shadow-sm shadow-rose-200'
                    : 'bg-white text-rose-700 border-rose-200 hover:border-rose-400 hover:bg-rose-50'
                }`}
              >
                All ({PRODUCT_CATALOG.length})
              </button>
              {CATEGORIES.map(c => (
                <button
                  key={c.key}
                  onClick={() => setActiveCategory(c.key)}
                  className={`whitespace-nowrap text-xs font-bold px-4 py-2 rounded-full border transition-colors ${
                    activeCategory === c.key
                      ? 'bg-rose-800 text-white border-rose-800 shadow-sm shadow-rose-200'
                      : 'bg-white text-rose-700 border-rose-200 hover:border-rose-400 hover:bg-rose-50'
                  }`}
                >
                  {c.key} ({categoryCounts[c.key]})
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {view === 'store' && (
          <div className="animate-in fade-in duration-500">
            {/* Hero & Search Banner */}
            <div className="bg-gradient-to-br from-rose-950 via-rose-900 to-fuchsia-950 rounded-3xl p-8 md:p-12 mb-8 text-center text-white shadow-xl shadow-rose-200/60 relative overflow-hidden">
              {/* Signature glow orbs */}
              <div className="absolute w-72 h-72 bg-pink-400/30 rounded-full blur-3xl -top-16 -left-10 pointer-events-none"></div>
              <div className="absolute w-64 h-64 bg-rose-400/20 rounded-full blur-3xl -bottom-20 -right-10 pointer-events-none"></div>
              <div className="absolute w-40 h-40 bg-amber-300/10 rounded-full blur-2xl top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"></div>

              <div className="relative z-10">
                <span className="inline-block text-[11px] uppercase tracking-[0.2em] font-bold text-pink-200/80 mb-3">Discreet · Premium · Countrywide</span>
                <h2 className="font-serif text-3xl md:text-5xl font-bold mb-4 tracking-tight italic">Explore Premium Desires</h2>
                <p className="text-rose-100/80 mb-6 max-w-xl mx-auto text-sm md:text-base">
                  Featuring exclusive global brands like Womanizer & We-Vibe, plus {CATEGORIES.length} curated categories. 100% discreet packaging and countrywide delivery.
                </p>
                <div className="max-w-md mx-auto relative">
                  <input
                    type="text"
                    placeholder="Search toys, enhancements, lingerie..."
                    className="w-full pl-12 pr-4 py-3 rounded-full bg-white/10 border border-white/20 text-white placeholder-rose-200/60 focus:outline-none focus:ring-2 focus:ring-pink-400 backdrop-blur-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <Search className="absolute left-4 top-3.5 text-rose-200/60" size={20} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mb-6 border-b border-rose-100 pb-2">
              <h3 className="font-serif text-2xl font-bold text-stone-800 italic">
                {activeCategory === 'All' ? 'Complete Catalog' : activeCategory}
              </h3>
              <span className="text-sm font-bold text-rose-700 bg-rose-100 px-3 py-1 rounded-full">{filteredCatalog.length} items</span>
            </div>

            {/* Dynamic Product Grid */}
            {filteredCatalog.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-rose-100 shadow-sm">
                <Search size={48} className="mx-auto text-rose-100 mb-4" />
                <p className="text-stone-400 font-medium">No products match your search or filter.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
                {filteredCatalog.map(product => {
                  const gallery = product.images && product.images.length > 0 ? product.images : [product.image];
                  const currentIndex = activeImageIndex[product.id] || 0;
                  const currentImage = gallery[currentIndex] || gallery[0];
                  const showGallery = (e, index) => {
                    e.stopPropagation();
                    setActiveImageIndex(prev => ({ ...prev, [product.id]: index }));
                  };
                  return (
                  <div key={product.id} onClick={() => openProductDetail(product)} className="cursor-pointer bg-white rounded-2xl shadow-sm border border-rose-100/80 overflow-hidden hover:shadow-lg hover:shadow-rose-100 hover:-translate-y-1 hover:border-rose-200 transition-all duration-300 group flex flex-col">
                    <div className="relative aspect-square overflow-hidden bg-rose-50">
                      <img
                        src={currentImage}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        loading="lazy"
                      />
                      {product.discountPercent > 0 && (
                        <div className="absolute top-2 right-2 bg-rose-600 text-white text-[9px] font-black px-2 py-1 rounded-full uppercase tracking-wider shadow-sm">
                          -{product.discountPercent}%
                        </div>
                      )}
                      {product.category === 'Premium Vibrators' && (
                        <div className="absolute top-2 right-2 bg-amber-400 text-amber-950 text-[9px] font-black px-2 py-1 rounded-full uppercase tracking-wider shadow-sm" style={product.discountPercent > 0 ? { top: '2.25rem' } : undefined}>
                          Premium
                        </div>
                      )}
                      <div className="absolute top-2 left-2 bg-rose-950/80 backdrop-blur-sm text-white text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider shadow-sm">
                        {product.category}
                      </div>
                      {gallery.length > 1 && (
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/20 backdrop-blur-sm px-2 py-1.5 rounded-full">
                          {gallery.map((_, i) => (
                            <button
                              key={i}
                              onClick={(e) => showGallery(e, i)}
                              className={`w-1.5 h-1.5 rounded-full transition-all ${i === currentIndex ? 'bg-white w-3' : 'bg-white/50'}`}
                              aria-label={`Show image ${i + 1}`}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex flex-col flex-grow">
                      <h4 className="font-bold text-stone-800 text-sm mb-1.5 line-clamp-2 leading-tight flex-grow">
                        {product.name}
                      </h4>
                      {PRODUCT_REVIEWS[product.id] && (
                        <div className="flex items-center gap-1 mb-3 text-xs">
                          <Star size={13} className="fill-amber-400 text-amber-400" />
                          <span className="font-bold text-stone-700">{PRODUCT_REVIEWS[product.id].rating}</span>
                          <span className="text-stone-400">({PRODUCT_REVIEWS[product.id].reviewCount})</span>
                        </div>
                      )}
                      <div className="flex items-end justify-between mt-auto">
                        <div className="flex flex-col">
                          {product.originalPrice > product.price && (
                            <span className="text-stone-400 text-xs line-through leading-none mb-0.5">
                              KSh {product.originalPrice.toLocaleString()}
                            </span>
                          )}
                          <span className="font-black text-rose-700 text-lg leading-tight">
                            KSh {product.price.toLocaleString()}
                          </span>
                        </div>
                        <button
                          onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                          className="bg-rose-900 hover:bg-rose-600 text-white w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-md shadow-rose-200"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {view === 'cart' && (
          <div className="max-w-4xl mx-auto animate-in fade-in duration-300">
            <button onClick={() => setView('store')} className="flex items-center gap-2 text-stone-500 hover:text-rose-700 mb-6 font-medium transition-colors">
              <ArrowLeft size={16} /> Continue Shopping
            </button>

            <h2 className="font-serif text-3xl font-bold mb-6 text-stone-900 italic">Your Discreet Cart</h2>

            {cart.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-2xl border border-rose-100 shadow-sm">
                <ShoppingCart size={64} className="mx-auto text-rose-100 mb-4" />
                <p className="text-stone-400 font-medium text-lg">Your cart is currently empty.</p>
                <button onClick={() => setView('store')} className="mt-6 bg-rose-700 hover:bg-rose-800 text-white px-8 py-3 rounded-full font-bold transition-colors shadow-md shadow-rose-200">Browse Catalog</button>
              </div>
            ) : (
              <div className="grid md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-4">
                  {cart.map(item => (
                    <div key={item.id} className="flex gap-4 bg-white p-4 rounded-2xl border border-rose-100 items-center shadow-sm">
                      <img src={item.image} alt={item.name} className="w-20 h-20 md:w-24 md:h-24 object-cover rounded-xl bg-rose-50" />
                      <div className="flex-grow">
                        <h4 className="font-bold text-sm md:text-base leading-tight mb-1 text-stone-800">{item.name}</h4>
                        <p className="text-rose-700 font-black">KSh {item.price.toLocaleString()}</p>
                      </div>
                      <div className="flex items-center gap-3 bg-rose-50 p-1.5 rounded-lg border border-rose-100">
                        <button onClick={() => updateQty(item.id, -1)} className="p-1 text-stone-500 hover:text-rose-700 transition-colors"><Minus size={16}/></button>
                        <span className="font-bold text-sm w-4 text-center">{item.qty}</span>
                        <button onClick={() => updateQty(item.id, 1)} className="p-1 text-stone-500 hover:text-rose-700 transition-colors"><Plus size={16}/></button>
                      </div>
                      <button onClick={() => removeFromCart(item.id)} className="text-rose-300 hover:text-rose-600 p-2 transition-colors">
                        <Trash2 size={20} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="bg-white p-6 rounded-2xl border border-rose-100 shadow-sm h-fit sticky top-24">
                  <h3 className="font-bold text-xl mb-4 border-b border-rose-100 pb-3">Order Summary</h3>
                  <div className="space-y-3 text-sm mb-6">
                    <div className="flex justify-between text-stone-500">
                      <span>Subtotal</span>
                      <span className="font-bold text-stone-900">KSh {subtotal.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-stone-500">
                      <span>Countrywide Delivery (10%)</span>
                      <span className="font-bold text-stone-900">KSh {deliveryFee.toLocaleString()}</span>
                    </div>
                    <div className="pt-4 border-t border-rose-100 flex justify-between items-center">
                      <span className="font-black text-stone-900 text-lg">Total Payable</span>
                      <span className="font-black text-2xl text-rose-700">KSh {grandTotal.toLocaleString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={handleWhatsAppOrder}
                    disabled={isSubmittingOrder}
                    className={`w-full font-bold py-3.5 rounded-xl transition-colors flex items-center justify-center gap-2 shadow-md text-white ${
                      isSubmittingOrder ? 'bg-green-400 cursor-not-allowed' : 'bg-[#25D366] hover:bg-green-600 shadow-green-500/20'
                    }`}
                  >
                    {isSubmittingOrder ? (
                      <>
                        <Loader2 size={18} className="animate-spin" /> Preparing your order...
                      </>
                    ) : (
                      <>
                        <Phone size={18} /> Order via WhatsApp
                      </>
                    )}
                  </button>
                  <p className="text-[11px] text-stone-400 text-center mt-5 flex items-center justify-center gap-1.5 leading-tight">
                    <ShieldCheck size={14} className="text-green-500"/> You'll get a tracking ID, then finish your order discreetly on WhatsApp.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {orderComplete && (
          <div className="max-w-md mx-auto text-center py-16 animate-in zoom-in duration-500">
            <CheckCircle2 size={80} className="text-[#25D366] mx-auto mb-6" />
            <h2 className="font-serif text-3xl font-bold text-stone-900 mb-2 italic">Order Received!</h2>
            <p className="text-stone-500 mb-8">We've opened WhatsApp with your order details. Just hit send to confirm with us.</p>

            <div className="bg-white border border-rose-100 p-6 rounded-2xl shadow-sm mb-8">
              <p className="text-sm text-stone-400 uppercase tracking-widest font-bold mb-1">Tracking ID</p>
              <p className="text-3xl font-black font-mono text-rose-700 tracking-wider">{trackingId}</p>
              <p className="text-xs text-stone-400 mt-4 leading-relaxed">Save this ID. You can track your package dispatch status at any time from our homepage.</p>
            </div>

            <button
              onClick={() => { setOrderComplete(false); setView('store'); }}
              className="bg-rose-900 text-white font-bold py-3 px-8 rounded-full hover:bg-rose-700 transition-colors shadow-md shadow-rose-200"
            >
              Return to Store
            </button>
          </div>
        )}

        {view === 'tracking' && (
          <div className="max-w-2xl mx-auto animate-in fade-in">
             <button onClick={() => setView('store')} className="flex items-center gap-2 text-stone-500 hover:text-rose-700 mb-6 font-medium transition-colors">
              <ArrowLeft size={16} /> Back to Store
            </button>
            <div className="bg-white p-8 rounded-2xl border border-rose-100 shadow-lg shadow-rose-100/40">
              <h2 className="font-serif text-2xl font-bold mb-6 text-stone-900 italic">Track Your Package</h2>
              <div className="flex flex-col md:flex-row gap-4 mb-6">
                <input
                  type="text"
                  value={trackingInput}
                  onChange={(e) => setTrackingInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleTrackOrder()}
                  placeholder="Enter Tracking ID (e.g., IH-123456)"
                  className="flex-grow px-4 py-3.5 bg-rose-50 border border-rose-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 uppercase font-mono font-bold tracking-wider"
                />
                <button
                  onClick={handleTrackOrder}
                  disabled={trackingLoading}
                  className="bg-rose-700 hover:bg-rose-800 disabled:bg-rose-300 text-white font-bold px-8 py-3.5 rounded-xl transition-colors shadow-md shadow-rose-200 flex items-center justify-center gap-2"
                >
                  {trackingLoading ? <Loader2 size={18} className="animate-spin" /> : 'Track'}
                </button>
              </div>

              {trackingError && (
                <div className="flex items-center gap-2 text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 mb-6 text-sm font-medium">
                  <AlertCircle size={16} className="shrink-0" /> {trackingError}
                </div>
              )}

              {trackingResult && (() => {
                const currentStageIndex = ORDER_STAGES.indexOf(trackingResult.status);
                return (
                  <>
                    <div className="bg-rose-50 rounded-xl p-4 mb-8 text-sm text-stone-600">
                      <span className="font-bold text-stone-900">{trackingResult.tracking_id}</span> · KSh {trackingResult.total.toLocaleString()} · placed {trackingResult.created_at?.toDate ? trackingResult.created_at.toDate().toLocaleDateString() : ''}
                    </div>
                    <div className="relative pt-4">
                      <div className="absolute top-8 left-6 right-6 h-1 bg-rose-100 -z-10"></div>
                      <div
                        className="absolute top-8 left-6 h-1 bg-rose-700 -z-10 transition-all duration-500"
                        style={{ width: `${(currentStageIndex / (ORDER_STAGES.length - 1)) * 100}%`, maxWidth: 'calc(100% - 3rem)' }}
                      ></div>

                      <div className="flex justify-between">
                        {ORDER_STAGES.map((stage, i) => (
                          <div key={stage} className="flex flex-col items-center gap-2">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                              i <= currentStageIndex ? 'bg-rose-700 text-white shadow-md' : 'bg-rose-100 text-rose-300'
                            }`}>
                              {i + 1}
                            </div>
                            <span className={`text-xs text-center ${i <= currentStageIndex ? 'font-bold text-stone-900' : 'font-semibold text-stone-400'}`}>
                              {stage}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {view === 'product' && selectedProduct && (() => {
          const gallery = selectedProduct.images && selectedProduct.images.length > 0 ? selectedProduct.images : [selectedProduct.image];
          return (
            <div className="max-w-5xl mx-auto animate-in fade-in duration-300">
              <button onClick={closeProductDetail} className="flex items-center gap-2 text-stone-500 hover:text-rose-700 mb-6 font-medium transition-colors">
                <ArrowLeft size={16} /> Back to Store
              </button>

              <div className="bg-white rounded-2xl border border-rose-100 shadow-lg shadow-rose-100/40 overflow-hidden grid md:grid-cols-2 gap-0">
                {/* Image gallery side */}
                <div className="relative bg-rose-50 flex items-center justify-center min-h-[320px] md:min-h-[480px]">
                  <img
                    src={gallery[modalImageIndex]}
                    alt={selectedProduct.name}
                    className="w-full h-full max-h-[480px] object-contain"
                  />
                  {gallery.length > 1 && (
                    <>
                      <button
                        onClick={showPrevModalImage}
                        className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-stone-800 w-9 h-9 rounded-full flex items-center justify-center shadow-md transition-colors"
                        aria-label="Previous image"
                      >
                        <ArrowLeft size={18} />
                      </button>
                      <button
                        onClick={showNextModalImage}
                        className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white text-stone-800 w-9 h-9 rounded-full flex items-center justify-center shadow-md transition-colors rotate-180"
                        aria-label="Next image"
                      >
                        <ArrowLeft size={18} />
                      </button>
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 bg-black/20 backdrop-blur-sm px-2 py-1.5 rounded-full">
                        {gallery.map((_, i) => (
                          <button
                            key={i}
                            onClick={() => setModalImageIndex(i)}
                            className={`w-1.5 h-1.5 rounded-full transition-all ${i === modalImageIndex ? 'bg-white w-3' : 'bg-white/50'}`}
                            aria-label={`Show image ${i + 1}`}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </div>

                {/* Details side */}
                <div className="p-6 md:p-10 flex flex-col">
                  <span className="inline-block w-fit bg-rose-100 text-rose-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
                    {selectedProduct.category}
                  </span>
                  <h3 className="font-serif text-3xl font-bold text-stone-900 mb-3 leading-tight italic">
                    {selectedProduct.name}
                  </h3>
                  {PRODUCT_REVIEWS[selectedProduct.id] && (
                    <div className="flex items-center gap-1.5 mb-5 text-sm">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map(i => (
                          <Star
                            key={i}
                            size={16}
                            className={i <= Math.round(PRODUCT_REVIEWS[selectedProduct.id].rating) ? 'fill-amber-400 text-amber-400' : 'text-stone-200'}
                          />
                        ))}
                      </div>
                      <span className="font-bold text-stone-700">{PRODUCT_REVIEWS[selectedProduct.id].rating}</span>
                      <span className="text-stone-400">({PRODUCT_REVIEWS[selectedProduct.id].reviewCount} reviews)</span>
                    </div>
                  )}
                  <p className="text-stone-500 text-sm leading-relaxed mb-8">
                    {getProductDescription(selectedProduct)}
                  </p>
                  <div className="mt-auto">
                    <div className="flex items-center gap-3 mb-5 flex-wrap">
                      <span className="font-black text-rose-700 text-3xl">
                        KSh {selectedProduct.price.toLocaleString()}
                      </span>
                      {selectedProduct.originalPrice > selectedProduct.price && (
                        <>
                          <span className="text-stone-400 text-lg line-through">
                            KSh {selectedProduct.originalPrice.toLocaleString()}
                          </span>
                          <span className="bg-rose-600 text-white text-xs font-black px-2.5 py-1 rounded-full uppercase tracking-wider">
                            -{selectedProduct.discountPercent}%
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      onClick={() => { addToCart(selectedProduct); closeProductDetail(); }}
                      className="w-full bg-rose-900 hover:bg-rose-700 text-white font-bold py-4 rounded-xl transition-colors shadow-md shadow-rose-200 flex items-center justify-center gap-2"
                    >
                      <Plus size={18} /> Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

      </main>

      <a
        href="https://wa.me/254792296113?text=Hello,%20I%20have%20an%20inquiry."
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 bg-[#25D366] text-white w-14 h-14 rounded-full shadow-2xl shadow-green-500/40 flex items-center justify-center hover:scale-110 transition-transform z-50 group border-2 border-white"
        aria-label="Contact us on WhatsApp"
      >
        <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor">
          <path d="M12.004 2.21c-5.412 0-9.803 4.391-9.803 9.803 0 1.734.453 3.364 1.251 4.792L2.21 21.79l5.093-1.218c1.398.761 3.011 1.196 4.701 1.196 5.411 0 9.802-4.391 9.802-9.802 0-5.412-4.391-9.803-9.802-9.803zm4.565 13.918c-.19.535-1.106 1.026-1.547 1.084-.44.058-1.021.135-3.324-.816-2.783-1.15-4.577-4.004-4.717-4.192-.14-.188-1.127-1.498-1.127-2.855 0-1.356.711-2.023.963-2.296.252-.273.548-.34.731-.34.183 0 .367 0 .524.007.164.008.384-.065.597.433.218.508.742 1.815.808 1.946.066.131.11.285.018.471-.092.186-.14.302-.278.462-.138.16-.29.35-.414.484-.135.146-.279.308-.124.551.155.244.69 1.124 1.53 1.916 1.085 1.022 1.956 1.341 2.202 1.472.246.131.39.11.535-.058.146-.168.625-.729.791-.98.166-.251.332-.209.553-.126.221.084 1.398.66 1.638.786.241.126.401.189.458.293.058.104.058.61-.132 1.145z"/>
        </svg>
        <span className="absolute right-16 top-3 bg-gray-900 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-md opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden md:block">
          We're Online!
        </span>
      </a>
    </div>
  );
}