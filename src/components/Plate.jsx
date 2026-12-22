// Animal shapes: game-icons.net contributors (CC BY 3.0, recoloured) and the
// turkey from Material Design Icons (Apache 2.0). Credited in the menu.
const files = import.meta.glob("../assets/meat/*.svg", { eager: true, import: "default" });
const picture = (name) => files[`../assets/meat/${name}.svg`];

// Which animal suits a meat, including ones people type in themselves.
// Animals without a drawing get a plain plate, never the wrong animal.
const LOOKS = [
  ["plate", /duck|goose|quail|rabbit|ostrich|crab|lobster/], ["turkey", /turkey/],
  ["shrimp", /shrimp|prawn|scampi|langoustine|crayfish/], ["salmon", /salmon/],
  ["fish", /fish|trout|cod\b|tuna|tilapia|bass|snapper|halibut|mackerel|sardine|haddock|bream/],
  ["lamb", /lamb|mutton/], ["goat", /goat/], ["venison", /venison|deer|elk\b/],
  ["pork", /pork|ham\b|gammon|bacon/], ["chicken", /chicken|hen\b|drumstick|wings?\b|thigh/],
  ["beef", /beef|steak|brisket|ribs?\b|ribeye|veal|bison|sirloin|chuck|flank/],
];

export default function Plate({ meat, children }) {
  const look = LOOKS.find(([, test]) => test.test(meat.toLowerCase()))?.[0] || "plate";
  return (
    <span className="bowl plate" data-look={look} aria-hidden="true">
      <img src={picture(look)} alt="" width="400" height="400" draggable="false" />
      {children}
    </span>
  );
}
