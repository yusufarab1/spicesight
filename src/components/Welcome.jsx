import Tin from "./Tin.jsx";
import Rise from "./Rise.jsx";

const STARTERS = ["Turmeric", "Paprika", "Cumin", "Oregano", "Black pepper", "Garlic powder", "Bay leaf"];

// Shown once, the first time the app opens: the tin fills itself.
export default function Welcome({ onStart, onSignIn, signedIn }) {
  return (
    <main id="main" className="welcome">
      <p className="wordmark" translate="no">SpiceSight</p>
      <div className="welcome-tin arrive"><Tin spices={STARTERS} /></div>
      <div className="welcome-text">
        <h1 tabIndex={-1}><Rise text="Dinner starts in your spice drawer." from={500} /></h1>
        <p className="late">Tap the spices you own. You’ll get a recipe built around them, with a timer for every step that needs one.</p>
        <div className="late welcome-go">
          <button type="button" className="btn primary big" onClick={onStart}>Pick my spices</button>
          {!signedIn && <button type="button" className="textbtn" onClick={onSignIn}>I already have an account</button>}
        </div>
      </div>
    </main>
  );
}
