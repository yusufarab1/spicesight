export const MEATS = [
  "Chicken", "Beef", "Lamb", "Pork", "Turkey",
  "Goat", "Fish", "Salmon", "Shrimp", "Venison",
];
export const MORE_MEATS = [
  "Chicken thighs", "Chicken breast", "Chicken wings", "Ground beef", "Steak", "Brisket",
  "Short ribs", "Lamb chops", "Pork chops", "Pork ribs", "Pork shoulder", "Ground turkey",
  "Duck", "Veal", "Bison", "Rabbit", "Cod", "Tuna", "Tilapia", "Scallops", "Sausage",
];

export const METHODS = ["Oven", "Grill", "Air Fryer", "Pan-Fry", "Slow Cook", "Smoke"];

export const QUICK_SPICES = [
  "Garlic powder", "Cumin", "Paprika", "Black pepper", "Turmeric",
  "Oregano", "Thyme", "Rosemary", "Cayenne", "Coriander",
  "Ginger", "Cinnamon", "Chili powder", "Onion powder", "Bay leaf",
];

// The real colour of each ground spice or dried herb. Used for swatches and
// for the blend stripe on every recipe.
const SPICE_COLORS = {
  "Salt": "#d9dcdd", "Sea salt": "#d9dcdd", "Kosher salt": "#d9dcdd",
  "Garlic powder": "#e6d3a0", "Garlic": "#e6d3a0", "Onion powder": "#ead9b4",
  "Cumin": "#96652f", "Paprika": "#c2361b", "Smoked paprika": "#9c2a17",
  "Black pepper": "#3a3431", "White pepper": "#cdbf9f", "Turmeric": "#e5a00d",
  "Oregano": "#6f7a3c", "Thyme": "#87895a", "Rosemary": "#566b45", "Basil": "#4c7a3d",
  "Dill": "#6d8f3c", "Parsley": "#4f8a3a", "Sage": "#8b9a7a", "Mint": "#4a8562",
  "Tarragon": "#7c8f4b", "Marjoram": "#8c9462", "Bay leaf": "#7d8b57", "Cilantro": "#4f8a3a",
  "Cayenne": "#cf4218", "Coriander": "#b48a4c", "Ginger": "#d9b36c", "Cinnamon": "#8c4a22",
  "Chili powder": "#a52c17", "Chili flakes": "#c23a1c", "Red pepper flakes": "#c23a1c",
  "Chipotle": "#7c2a18", "Aleppo pepper": "#b2321f", "Garam masala": "#7e5228",
  "Curry powder": "#d08c12", "Cardamom": "#a3a267", "Cloves": "#51301f", "Nutmeg": "#8f6239",
  "Allspice": "#6c4126", "Mustard powder": "#dcab26", "Mustard seed": "#c8952a",
  "Fennel seed": "#a6a561", "Fenugreek": "#c09636", "Sumac": "#86213a", "Za\u2019atar": "#7b7a43",
  "Star anise": "#6b3520", "Five-spice": "#7a4526", "Saffron": "#cc4f0c", "Celery salt": "#b9bf97",
  "Sesame seeds": "#e3cf9f", "Brown sugar": "#a86a35", "Lemon pepper": "#d3bf52",
  "Italian seasoning": "#74803f", "Cajun seasoning": "#b04a22", "Berbere": "#a1341b",
  "Ras el hanout": "#a56a2c", "Annatto": "#c94a16",
};
export const ALL_SPICES = Object.keys(SPICE_COLORS).sort();

const COLOR_KEYS = Object.keys(SPICE_COLORS)
  .map((k) => [k.toLowerCase(), SPICE_COLORS[k]])
  .sort((a, b) => b[0].length - a[0].length);

export function spiceColor(name) {
  const n = String(name || "").toLowerCase().replace(/'/g, "\u2019");
  const hit = COLOR_KEYS.find(([k]) => n.includes(k));
  if (hit) return hit[1];
  if (n.includes("pepper")) return "#3a3431";
  if (n.includes("chil")) return "#a52c17";
  return "#8f8a84";
}

const rgbOf = (hex) => hex.match(/[0-9a-f]{2}/gi).map((h) => parseInt(h, 16));

// The colour of a whole blend once stirred. parts: [{name, share}], shares add
// up to 1. Kept a little richer than a flat average, as spice rubs look.
export function blendRgb(parts) {
  const avg = [0, 1, 2].map((c) => parts.reduce((t, p) => t + rgbOf(spiceColor(p.name))[c] * p.share, 0));
  const grey = (avg[0] + avg[1] + avg[2]) / 3;
  return avg.map((v) => Math.round(Math.max(0, Math.min(255, grey + (v - grey) * 1.4))));
}

// Which texture a spice is drawn with: ground powder, dried leaf or whole seed.
export function spiceTexture(name) {
  const n = String(name || "").toLowerCase();
  if (/\bbay\b|curry lea/.test(n)) return "leaf";
  if (/(black|white|cracked) pepper|peppercorn/.test(n)) return "grit";
  if (/oregano|thyme|rosemary|basil|dill|parsley|sage|mint|tarragon|marjoram|cilantro|italian|za.?atar|herb|leaf|leaves|flakes/.test(n)) return "herb";
  if (/seed|cumin|coriander|clove|star anise|cardamom|fenugreek/.test(n)) return "seed";
  return "powder";
}

export const QUICK_VEGGIES = [
  "Broccoli", "Bell peppers", "Zucchini", "Mushrooms", "Onions",
  "Asparagus", "Carrots", "Cherry tomatoes", "Spinach", "Green beans",
  "Corn", "Cauliflower", "Sweet potato", "Eggplant", "Garlic cloves",
];
export const MORE_VEGGIES = [
  "Potatoes", "Cabbage", "Kale", "Brussels sprouts", "Okra", "Peas", "Leeks", "Celery",
  "Beets", "Butternut squash", "Bok choy", "Fennel", "Parsnips", "Snap peas", "Red onion", "Tomatoes",
];

export const FLAVOR_PROFILES = [
  { id: "mediterranean", label: "Mediterranean", desc: "Olive oil, herbs and lemon", keywords: "Mediterranean — bright, herby, citrusy. Think olive oil, lemon, oregano, garlic, fresh herbs." },
  { id: "bbq", label: "BBQ", desc: "Smoky, sweet and charred", keywords: "BBQ — smoky, bold, sweet heat. Think paprika, cumin, brown sugar notes, charred edges." },
  { id: "middleeastern", label: "Middle Eastern", desc: "Warm spices, earthy and aromatic", keywords: "Middle Eastern — warm and aromatic. Think cumin, coriander, turmeric, cinnamon, cardamom, pomegranate-like tang." },
  { id: "asian", label: "Asian", desc: "Umami and ginger, sweet and salty", keywords: "Asian fusion — umami, ginger-forward, balanced. Think soy-like depth, ginger, sesame, five-spice warmth." },
  { id: "indian", label: "Indian", desc: "Layered spice with real heat", keywords: "Indian-inspired — complex, aromatic, layered. Think garam masala warmth, turmeric, cumin, coriander, chili depth." },
  { id: "latin", label: "Latin", desc: "Zesty lime, chili and light smoke", keywords: "Latin-inspired — zesty and vibrant. Think cumin, chili, lime brightness, smoky chipotle notes, fresh cilantro." },
];

export const DIETS = ["Vegan", "Keto", "Gluten-Free", "Low-Sodium"];

export const SIZE_GUIDE = [
  { label: "Size of your palm", oz: 4, g: 115 },
  { label: "A deck of cards", oz: 3, g: 85 },
  { label: "Your closed fist", oz: 8, g: 225 },
  { label: "One chicken breast", oz: 6, g: 170 },
  { label: "One chicken thigh", oz: 4, g: 115 },
];
