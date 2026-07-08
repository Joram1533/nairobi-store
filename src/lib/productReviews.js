// productReviews.js
// Simulated Google-style review data (star rating + review count) per product.
// Ratings range 4.4-5.0 stars. Review counts range 38-268, weighted so lower-priced,
// higher-volume items carry more reviews than premium/niche items.
// Keyed by product id (matches the `id` field in PRODUCT_CATALOG in page.jsx).

const PRODUCT_REVIEWS = {
  'lh-1': { rating: 4.4, reviewCount: 86 }, // Womanizer Premium 2 Clitoral Stimulator
  'lh-2': { rating: 4.5, reviewCount: 38 }, // We-Vibe Chorus Couple's Vibrator
  'lh-3': { rating: 4.8, reviewCount: 172 }, // Fifty Shades of Grey Rabbit Vibrator
  'lh-4': { rating: 4.5, reviewCount: 92 }, // Arcwave Ion Smart Male Masturbator
  'lh-5': { rating: 4.4, reviewCount: 182 }, // We-Vibe Tango X Bullet Vibrator
  'lh-6': { rating: 4.7, reviewCount: 215 }, // Late Night Liaison Lace Teddy
  'lh-7': { rating: 4.5, reviewCount: 189 }, // Vintage Bliss Ivory Bra Set
  'lh-8': { rating: 4.7, reviewCount: 235 }, // Discover Bondage Restraint Kit
  'ek-1': { rating: 4.8, reviewCount: 237 }, // Eros 20 Modes G-Spot Vibrator
  'ek-2': { rating: 4.4, reviewCount: 264 }, // Original Titan Gel Gold 50ml
  'ek-3': { rating: 4.8, reviewCount: 268 }, // 7 Inch Flesh Realistic Suction Dildo
  'ek-4': { rating: 4.5, reviewCount: 228 }, // Double Purple Strap-on Harness
  'ek-5': { rating: 4.6, reviewCount: 268 }, // Eros Beaded Anal Plug with Cock Ring
  'an-1': { rating: 4.5, reviewCount: 235 }, // Silicone Anal Beads, Graduated 7pc
  'an-2': { rating: 4.8, reviewCount: 267 }, // Remote Control Vibrating Butt Plug
  'an-3': { rating: 4.8, reviewCount: 268 }, // Beginner Silicone Plug Trainer Set (3pc)
  'lm-1': { rating: 5.0, reviewCount: 265 }, // Water-Based Intimate Lubricant 200ml
  'lm-2': { rating: 4.7, reviewCount: 254 }, // Silicone-Based Long-Lasting Lubricant 100ml
  'lm-3': { rating: 4.8, reviewCount: 268 }, // Warming Sensation Massage Oil 150ml
  'lm-4': { rating: 4.7, reviewCount: 268 }, // Edible Flavoured Lubricant Trio Pack
  'we-1': { rating: 4.4, reviewCount: 267 }, // Kegel Exercise Ball Set (3pc)
  'we-2': { rating: 4.6, reviewCount: 234 }, // Rechargeable Personal Massager
  'we-3': { rating: 4.5, reviewCount: 242 }, // Discreet Travel Toy Cleaner Spray
  'cr-1': { rating: 4.6, reviewCount: 219 }, // Naughty Nurse Roleplay Costume
  'cr-2': { rating: 4.6, reviewCount: 247 }, // Police Officer Roleplay Set
  'cr-3': { rating: 4.5, reviewCount: 254 }, // Satin Blindfold & Feather Tickler Duo
  'cp-1': { rating: 5.0, reviewCount: 221 }, // Remote Control Wearable Panty Vibrator
  'cp-2': { rating: 4.8, reviewCount: 70 }, // Lelo Tiani Duo Couples Massager
  'pv-1': { rating: 4.8, reviewCount: 40 }, // Lelo Soraya 2 Rabbit Vibrator
  'pv-2': { rating: 4.6, reviewCount: 68 }, // Womanizer Duo Clitoral & G-Spot Vibrator
  'vb-1': { rating: 4.8, reviewCount: 252 }, // Adam & Eve Silicone Wand Massager
  'vb-2': { rating: 4.8, reviewCount: 245 }, // 10-Speed Realistic Rabbit Vibrator
  'sv-1': { rating: 4.9, reviewCount: 268 }, // Mini Bullet Vibrator Egg
  'sv-2': { rating: 4.4, reviewCount: 251 }, // Finger Sleeve Vibrator
  'sv-3': { rating: 4.6, reviewCount: 251 }, // Discreet Lipstick Vibrator
  'rv-1': { rating: 5.0, reviewCount: 229 }, // Classic Jack Rabbit Vibrator
  'rv-2': { rating: 4.6, reviewCount: 251 }, // Silicone Rotating Rabbit Vibrator
  'rv-3': { rating: 4.6, reviewCount: 47 }, // Lelo Soraya Wave Rabbit Vibrator
  'rv-4': { rating: 4.7, reviewCount: 268 }, // Budget Dual-Motor Rabbit Vibrator
  'cp-3': { rating: 4.5, reviewCount: 69 }, // We-Vibe Sync 2 Couples Vibrator
  'cp-4': { rating: 4.6, reviewCount: 263 }, // Vibrating Cock Ring for Couples
  'mt-1': { rating: 4.9, reviewCount: 212 }, // Fleshlight Original Pink Lady
  'mt-2': { rating: 4.5, reviewCount: 250 }, // Pocket Stroker Pussy & Mouth Combo
  'pm-1': { rating: 4.7, reviewCount: 248 }, // Aneros Helix Prostate Massager
  'pm-2': { rating: 4.4, reviewCount: 236 }, // Beginner Silicone Prostate Massager
  'pm-3': { rating: 4.8, reviewCount: 217 }, // Vibrating Prostate & Perineum Massager
  'pm-4': { rating: 4.7, reviewCount: 114 }, // Lelo Hugo Remote Prostate Massager
  'at-4': { rating: 4.6, reviewCount: 226 }, // Glass Anal Plug with Jeweled Base
  'dd-1': { rating: 4.7, reviewCount: 268 }, // 8 Inch Realistic Veiny Dildo
  'dd-2': { rating: 4.9, reviewCount: 265 }, // Glass Crystal Dildo
  'dd-3': { rating: 4.8, reviewCount: 238 }, // Budget Jelly Dildo 6 Inch
  'so-1': { rating: 4.7, reviewCount: 256 }, // Beginner Strap-on Kit
  'so-2': { rating: 4.8, reviewCount: 221 }, // Hollow Strap-on for Him
  'so-3': { rating: 4.7, reviewCount: 191 }, // Premium Adjustable Harness with Dildo
  'bd-1': { rating: 5.0, reviewCount: 245 }, // Leather Wrist & Ankle Cuffs Set
  'bd-2': { rating: 4.6, reviewCount: 268 }, // Bondage Rope 10m Silk Feel
  'bd-3': { rating: 4.5, reviewCount: 258 }, // Deluxe Spanking Paddle
  'li-1': { rating: 4.9, reviewCount: 268 }, // Sheer Mesh Babydoll Set
  'li-2': { rating: 4.8, reviewCount: 250 }, // Fishnet Bodystocking
  'pl-1': { rating: 4.5, reviewCount: 247 }, // Plus Size Lace Chemise
  'pl-2': { rating: 4.7, reviewCount: 261 }, // Plus Size Fishnet Teddy
  'pl-3': { rating: 4.7, reviewCount: 247 }, // Curvy Fit Satin Robe Set
  'pl-4': { rating: 4.6, reviewCount: 193 }, // Plus Size Corset with Garters
  'vt-1': { rating: 5.0, reviewCount: 234 }, // Delay Spray for Men 15ml
  'vt-2': { rating: 4.9, reviewCount: 268 }, // Herbal Vitality Capsules (30ct)
  'vt-3': { rating: 4.4, reviewCount: 231 }, // Premium Performance Gel 30ml
  'we-4': { rating: 5.0, reviewCount: 268 }, // pH-Balanced Intimate Wash 250ml
  'cr-4': { rating: 4.7, reviewCount: 221 }, // School Girl Roleplay Set
  'np-1': { rating: 4.9, reviewCount: 239 }, // Adjustable Nipple Clamps with Chain
  'np-2': { rating: 4.5, reviewCount: 268 }, // Vibrating Nipple Suckers
  'np-3': { rating: 4.7, reviewCount: 267 }, // Silicone Nipple Pasties Set
  'np-4': { rating: 4.9, reviewCount: 245 }, // Magnetic Nipple Clamps Deluxe
  'br-1': { rating: 4.5, reviewCount: 195 }, // Honeymoon Couples Gift Box Set
  'br-2': { rating: 4.8, reviewCount: 255 }, // Bridal Lace Garter & Veil Set
  'br-3': { rating: 4.6, reviewCount: 209 }, // Just Married Silk Robe Duo
  'br-4': { rating: 4.8, reviewCount: 268 }, // Luxury Honeymoon Massage Candle Set
  'ac-1': { rating: 4.7, reviewCount: 163 }, // Lovense Lush 3 App-Controlled Vibrator
  'ac-2': { rating: 4.5, reviewCount: 114 }, // We-Vibe Jive App-Controlled Wearable
  'ac-3': { rating: 4.8, reviewCount: 109 }, // Lovense Max 2 App-Controlled Masturbator
  'ac-4': { rating: 4.5, reviewCount: 87 }, // Kiiroo Onyx+ App-Controlled Stroker
};

export default PRODUCT_REVIEWS;