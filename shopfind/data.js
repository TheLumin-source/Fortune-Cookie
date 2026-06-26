'use strict';

/* ------------------------------------------------------------------ *
 * Bundled local catalog ("ShopFind Picks").
 *
 * This ships with the app so a search ALWAYS returns real, styled
 * results — even with no internet or when the live catalog APIs are
 * unreachable. The live APIs in app.js augment these picks when online.
 *
 * Images are inline SVG data-URIs keyed by category emoji, so cards
 * look complete offline with zero network requests.
 * ------------------------------------------------------------------ */

function emojiImage(emoji) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240">` +
    `<rect width="100%" height="100%" fill="#f0f2f8"/>` +
    `<text x="50%" y="54%" font-size="120" text-anchor="middle" dominant-baseline="middle">${emoji}</text>` +
    `</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

// Compact, searchable product list. The 6th field is extra search
// keywords/synonyms (not shown) so a Google-style query like "shoes"
// also finds sneakers, "phone" finds a smartphone, and so on.
// [title, description, price, rating, emoji, keywords]
const LOCAL_PRODUCTS = [
  ['Wireless Over-Ear Headphones', 'Noise-cancelling Bluetooth headphones with 30h battery.', 89.99, 4.6, '🎧', 'audio music headset cans electronics'],
  ['True Wireless Earbuds', 'Compact earbuds with charging case and deep bass.', 39.99, 4.3, '🎧', 'audio music headphones earphones airpods electronics'],
  ['Bluetooth Portable Speaker', 'Waterproof speaker with 12h playtime.', 45.0, 4.5, '🔊', 'audio music sound electronics party'],
  ['4K Ultra HD Smart TV 55"', 'HDR smart TV with streaming apps built in.', 429.0, 4.4, '📺', 'television screen monitor electronics home theater'],
  ['Mechanical Gaming Keyboard', 'RGB backlit keyboard with hot-swap switches.', 74.5, 4.7, '⌨️', 'computer pc gaming accessory electronics typing'],
  ['Wireless Optical Mouse', 'Ergonomic silent-click mouse, USB-C rechargeable.', 22.99, 4.2, '🖱️', 'computer pc gaming accessory electronics'],
  ['14" Ultrabook Laptop', 'Thin-and-light laptop, 16GB RAM, 512GB SSD.', 799.0, 4.5, '💻', 'computer notebook pc macbook electronics work'],
  ['Gaming Laptop 15.6"', 'High-refresh display with dedicated graphics.', 1199.0, 4.6, '💻', 'computer notebook pc gaming electronics'],
  ['10.9" Tablet', 'All-day battery tablet for reading and streaming.', 329.0, 4.4, '📱', 'ipad device electronics e-reader'],
  ['Smartphone 128GB', 'OLED display, triple camera, 5G.', 599.0, 4.5, '📱', 'phone mobile cell iphone android device electronics'],
  ['Smart Watch Fitness Tracker', 'Heart-rate, GPS and sleep tracking watch.', 149.0, 4.3, '⌚', 'watch wearable fitness band electronics smartwatch'],
  ['Classic Analog Wrist Watch', 'Stainless steel watch with leather strap.', 89.0, 4.4, '⌚', 'watch timepiece accessory wristwatch fashion'],
  ['Running Shoes', 'Lightweight cushioned running shoes for men and women.', 64.99, 4.5, '👟', 'sneakers trainers footwear shoe sport gym athletic'],
  ['Trail Hiking Sneakers', 'Grippy all-terrain sneakers, waterproof.', 79.99, 4.4, '👟', 'shoes footwear shoe outdoor hiking boots sport'],
  ['Leather Sneakers', 'Minimalist everyday leather sneakers.', 69.0, 4.2, '👟', 'shoes footwear shoe casual fashion trainers'],
  ['Polarized Sunglasses', 'UV400 polarized sunglasses with case.', 24.99, 4.3, '🕶️', 'glasses shades eyewear summer fashion accessory'],
  ['Aviator Sunglasses', 'Classic metal-frame aviator sunglasses.', 29.99, 4.1, '🕶️', 'glasses shades eyewear fashion accessory'],
  ['Eau de Parfum 50ml', 'Long-lasting woody floral perfume.', 59.0, 4.6, '🧴', 'perfume fragrance scent cologne beauty gift'],
  ['Fresh Citrus Cologne', 'Bright citrus cologne for everyday wear.', 42.0, 4.2, '🧴', 'perfume fragrance scent aftershave beauty gift'],
  ['Programmable Coffee Maker', '12-cup drip coffee maker with timer.', 49.99, 4.4, '☕', 'coffee brewer kitchen espresso appliance drink'],
  ['Espresso Machine', '15-bar espresso machine with milk frother.', 159.0, 4.5, '☕', 'coffee latte cappuccino kitchen appliance drink'],
  ['Electric Kettle 1.7L', 'Fast-boil stainless steel kettle.', 27.99, 4.5, '🫖', 'tea coffee kitchen appliance water boiler'],
  ['Air Fryer 5.8QT', 'Digital air fryer with 8 cooking presets.', 89.0, 4.7, '🍟', 'kitchen cooking appliance fryer healthy food'],
  ['Cast Iron Skillet 12"', 'Pre-seasoned cast iron skillet.', 34.99, 4.8, '🍳', 'kitchen cooking pan cookware frying'],
  ['Stainless Steel Water Bottle', 'Insulated 1L bottle, keeps cold 24h.', 19.99, 4.6, '🍶', 'flask drink hydration sport gym kitchen'],
  ['Yoga Mat', 'Non-slip 6mm exercise yoga mat with strap.', 25.0, 4.5, '🧘', 'fitness exercise gym workout pilates sport'],
  ['Adjustable Dumbbell Set', 'Space-saving dumbbells, 5–52 lb each.', 299.0, 4.6, '🏋️', 'fitness weights gym workout exercise strength sport'],
  ['Mountain Bike Helmet', 'Lightweight vented MTB helmet.', 44.0, 4.4, '🚴', 'cycling bicycle bike safety sport outdoor'],
  ['Backpack 30L', 'Water-resistant laptop backpack with USB port.', 39.99, 4.5, '🎒', 'bag rucksack school travel laptop daypack'],
  ['Leather Wallet', 'Slim RFID-blocking bifold wallet.', 24.99, 4.4, '👛', 'purse card holder accessory fashion gift'],
  ['Cotton T-Shirt', 'Soft pre-shrunk crew-neck t-shirt.', 14.99, 4.3, '👕', 'shirt tee clothing apparel top fashion'],
  ['Denim Jeans', 'Slim-fit stretch denim jeans.', 49.99, 4.2, '👖', 'pants trousers clothing apparel fashion'],
  ['Winter Puffer Jacket', 'Insulated water-resistant puffer jacket.', 89.0, 4.5, '🧥', 'coat clothing apparel outerwear fashion warm'],
  ['Desk LED Lamp', 'Dimmable desk lamp with USB charging.', 32.0, 4.4, '💡', 'light lighting office home study furniture'],
  ['Robot Vacuum Cleaner', 'Self-charging robot vacuum with app control.', 219.0, 4.3, '🤖', 'vacuum cleaner home cleaning appliance roomba'],
  ['Cordless Stick Vacuum', 'Lightweight cordless vacuum, 40min runtime.', 149.0, 4.4, '🧹', 'vacuum cleaner home cleaning appliance'],
  ['Hardcover Notebook', 'Dotted-grid notebook, 200 pages.', 12.99, 4.7, '📓', 'journal stationery office school paper bullet'],
  ['Ballpoint Pen Set', 'Smooth-writing gel pens, pack of 12.', 9.99, 4.5, '🖊️', 'pens stationery office school writing'],
  ['Building Blocks Toy Set', '500-piece creative building blocks.', 34.99, 4.8, '🧱', 'toys lego kids children play gift'],
  ['Acoustic Guitar', 'Full-size acoustic guitar with gig bag.', 129.0, 4.5, '🎸', 'music instrument strings hobby'],
];

// Expose a parsed catalog the same shape app.js expects.
const SHOPFIND_PICKS = LOCAL_PRODUCTS.map((p, i) => {
  const [title, description, price, rating, emoji, keywords] = p;
  return {
    id: `pick-${i}`,
    store: 'ShopFind Picks',
    title,
    description,
    price,
    rating,
    keywords: keywords || '',
    image: emojiImage(emoji),
    link: `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(title)}`,
  };
});
