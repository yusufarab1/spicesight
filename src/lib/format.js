export const people = (n) => `${n} ${n === 1 ? "person" : "people"}`;

export const clock = (secs) =>
  `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;

// "12 oz (340 g)" for whichever unit the cook typed. Empty when no amount.
export function amountLabel(qty, unit) {
  const q = Number(qty);
  if (!(q > 0)) return "";
  if (unit === "oz") return `${q} oz (${Math.round(q * 28.35)} g)`;
  if (unit === "g") return `${q} g (${(q / 28.35).toFixed(1)} oz)`;
  return `${q} ${q === 1 ? "piece" : "pieces"}`;
}

// First cooking time mentioned in a step, in seconds. Ranges use the low end,
// so the alarm goes off in time to check the food.
export function stepSeconds(text) {
  const s = String(text || "");
  const range = "(?:\\s*(?:to|-|\u2013)\\s*\\d+(?:\\.\\d+)?)?";
  const grab = (unit) => {
    const m = s.match(new RegExp(`(\\d+(?:\\.\\d+)?)${range}[\\s-]*(?:${unit})\\b`, "i"));
    return m ? { at: m.index, n: parseFloat(m[1]) } : null;
  };
  const found = [
    [grab("hours?|hrs?"), 3600], [grab("minutes?|mins?"), 60], [grab("seconds?|secs?"), 1],
  ].filter(([m]) => m).sort((a, b) => a[0].at - b[0].at);
  if (!found.length) return null;
  return Math.round(found[0][0].n * found[0][1]) || null;
}

const FRACTIONS = { "\u00bc": 0.25, "\u00bd": 0.5, "\u00be": 0.75, "\u2153": 1 / 3, "\u2154": 2 / 3, "\u215b": 0.125 };

// Teaspoons in a spoon measure like "1 1/2 tsp". Null when it isn't one.
export function teaspoons(amount) {
  const s = String(amount || "").toLowerCase();
  if (/pinch|dash/.test(s)) return 0.0625;
  const unit = /tbsp|tablespoon/.test(s) ? 3 : /tsp|teaspoon/.test(s) ? 1 : /\bcup/.test(s) ? 48 : 0;
  if (!unit) return null;
  let total = 0;
  const head = s.split(/tbsp|tablespoon|tsp|teaspoon|cup/)[0].split(/\s(?:to)\s|-|\u2013/)[0];
  for (const part of head.match(/\d+\/\d+|\d*\.?\d+|[\u00bc-\u00be\u2150-\u215e]/g) || []) {
    if (part.includes("/")) { const [a, b] = part.split("/"); total += a / b; }
    else total += FRACTIONS[part] ?? (Number(part) || 0);
  }
  return total > 0 ? total * unit : null;
}

export function scoreWord(score) {
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  return "Moderate";
}

// "1 1/2 tsp" reads better as "1½ tsp"
export const niceAmount = (amount) => String(amount ?? "")
  .replace(/(\d)\s+(?=[13]\/[24]\b)/g, "$1")
  .replace(/1\/2\b/g, "\u00bd").replace(/1\/4\b/g, "\u00bc").replace(/3\/4\b/g, "\u00be");

// The server's friendly errors end in emoji; the interface doesn't use them.
export const plain = (msg) =>
  String(msg || "").replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, "").replace(/\s+/g, " ").trim();

export const listOf = (items) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const NUMBERS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const HEAT = {
  "Oven": "in the oven", "Grill": "on the grill", "Air Fryer": "in the air fryer",
  "Pan-Fry": "in a hot pan", "Slow Cook": "in the slow cooker", "Smoke": "in the smoker",
};
// "Lamb on the grill with cumin and paprika, for two."
export function sentence({ meats, method, spices, servings, surprise, veggies = [], veggieStyle }) {
  if (!spices.length && !meats.length) return "Your tin is empty. Start with the spices you can see from here.";
  const names = spices.length > 6 ? `${spices.length} spices` : listOf(spices.map((s) => s.toLowerCase()));
  const lead = meats.length ? listOf(meats.map((m, i) => (i ? m.toLowerCase() : m))) : surprise ? "Our choice of meat" : "Something";
  const heat = surprise ? "" : ` ${HEAT[method] || (method ? `cooked ${method.toLowerCase()}` : "")}`;
  const greens = veggies.length > 3 ? `${veggies.length} vegetables` : listOf(veggies.map((v) => v.toLowerCase()));
  const plus = greens ? `, plus ${greens}${veggieStyle === "side" ? " on the side" : ""}` : "";
  return `${lead}${heat.trimEnd()}${names ? ` with ${names}` : ""}${plus}, for ${NUMBERS[servings] || servings}.`;
}
