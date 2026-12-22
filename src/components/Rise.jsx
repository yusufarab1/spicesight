import { Fragment } from "react";

// A headline whose words lift into place one after another.
export default function Rise({ text, from = 0 }) {
  const words = String(text).split(/\s+/);
  return words.map((w, i) => (
    <Fragment key={i}><span className="rise" style={{ animationDelay: `${from + i * 70}ms` }}>{w}</span>{i < words.length - 1 && " "}</Fragment>
  ));
}
