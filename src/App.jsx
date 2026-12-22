import { useCallback, useEffect, useRef, useState } from "react";
import { SystemBars } from "@capacitor/core";
import { IS_NATIVE } from "./lib/client.js";
import { useAccount } from "./lib/useAccount.js";
import { useLibrary } from "./lib/useLibrary.js";
import { useTimers } from "./lib/useTimers.js";
import { buildPrompt, recipeText, requestRecipe } from "./lib/recipe.js";
import { playSuccessChime, startLoop, stopLoop } from "./lib/sound.js";
import { amountLabel, plain } from "./lib/format.js";
import Header from "./components/Header.jsx";
import Icon from "./components/Icon.jsx";
import CreateForm from "./components/CreateForm.jsx";
import RecipeView from "./components/RecipeView.jsx";
import Library from "./components/Library.jsx";
import CookMode from "./components/CookMode.jsx";
import Welcome from "./components/Welcome.jsx";
import Writing from "./components/Writing.jsx";
import { DeleteAccount, IosInstall, PendingDeletion, ShoppingList, SignIn } from "./components/Dialogs.jsx";

const EMPTY = {
  surprise: false, meats: [], method: "Oven", customMethod: "", qty: "", unit: "oz",
  spices: [], veggies: [], veggieStyle: "with", flavor: null, diets: [], servings: 2,
};

const pref = {
  get(key, fallback) { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } },
};

// The screen lives in browser history, so Back (and Android's back gesture)
// goes to the previous screen instead of leaving the app.
const HASH = { create: "#new", recipe: "#recipe", library: "#my-recipes", saved: "#saved", cook: "#cook" };
function useScreen() {
  const [screen, setScreen] = useState({ name: window.location.hash === "#my-recipes" ? "library" : "create" });
  useEffect(() => {
    const pop = (e) => setScreen(e.state?.name ? e.state : { name: window.location.hash === "#my-recipes" ? "library" : "create" });
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  const go = useCallback((name, extra = {}, replace = false) => {
    const next = { name, ...extra };
    window.history[replace ? "replaceState" : "pushState"](next, "", HASH[name]);
    setScreen(next);
  }, []);
  return [screen, go];
}

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = () => window.matchMedia?.("(display-mode: standalone)")?.matches || window.navigator.standalone === true;

export default function SpiceSight() {
  const [screen, go] = useScreen();
  const account = useAccount();
  const library = useLibrary(account.user);
  const timers = useTimers();

  const [form, setForm] = useState(EMPTY);
  const [round, setRound] = useState(0);          // goes up on "start over"
  const [errors, setErrors] = useState({});
  const [failure, setFailure] = useState("");
  const [recipe, setRecipe] = useState(null);     // the recipe just written
  const [writing, setWriting] = useState(null);   // {name, pct} while the AI works
  const [savedKey, setSavedKey] = useState(null);
  const [dialog, setDialog] = useState(null);     // "signin" | "delete" | "shop" | "ios"
  const [toast, setToast] = useState(null);       // {text, action, run}
  const [dark, setDark] = useState(() => pref.get("spicesight-theme", "light") === "dark");
  const [sound, setSoundState] = useState(() => pref.get("spicesight-sound", "on") !== "off");
  const [seenIntro, setSeenIntro] = useState(() => pref.get("spicesight-seen-intro", "") === "yes");
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => IS_NATIVE || isStandalone());
  const request = useRef(null);
  const toastTimer = useRef(null);

  // Theme: page colours, browser bar and Android system bar icons
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0b3528" : "#12503f");
    if (IS_NATIVE) {
      SystemBars.setStyle({ style: "DARK", bar: "StatusBar" }).catch(() => {});
      SystemBars.setStyle({ style: dark ? "DARK" : "LIGHT", bar: "NavigationBar" }).catch(() => {});
    }
  }, [dark]);

  // Browser install prompt: keep the event so the button can use it later
  useEffect(() => {
    if (IS_NATIVE) return;
    const onPrompt = (e) => { e.preventDefault(); setInstallPrompt(e); };
    const onInstalled = () => { setInstalled(true); setInstallPrompt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  // New screen: start at the top with focus on its heading
  const firstScreen = useRef(true);
  const screenId = `${screen.name}${screen.id || ""}${writing ? "w" : ""}${round}${seenIntro}`;
  useEffect(() => {
    if (firstScreen.current) { firstScreen.current = false; return; }
    window.scrollTo({ top: 0, behavior: "instant" });
    document.querySelector("#main h1")?.focus({ preventScroll: true });
  }, [screenId]);

  const setSound = (on) => { setSoundState(on); pref.set("spicesight-sound", on ? "on" : "off"); if (!on) stopLoop(); else if (writing) startLoop(); };
  const changeTheme = (on) => { setDark(on); pref.set("spicesight-theme", on ? "dark" : "light"); };
  const dismissIntro = () => { setSeenIntro(true); pref.set("spicesight-seen-intro", "yes"); };
  const change = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => (e.meat || e.spice || e.method
      ? { meat: patch.meats?.length || patch.surprise ? "" : e.meat, spice: patch.spices?.length ? "" : e.spice, method: patch.customMethod || patch.method || patch.surprise ? "" : e.method }
      : e));
  };

  function say(text, action, run, ms = 3200) {
    clearTimeout(toastTimer.current);
    setToast({ text, action, run });
    toastTimer.current = setTimeout(() => setToast(null), ms);
  }

  async function generate() {
    if (writing) return;
    const method = form.method === "custom" ? form.customMethod.trim() : form.method;
    const found = {
      meat: !form.surprise && !form.meats.length ? "Choose at least one meat." : "",
      method: !form.surprise && !method ? "Type a cooking method, or pick one above." : "",
      spice: !form.spices.length ? "Add at least one spice." : "",
    };
    setErrors(found);
    const first = found.meat ? "meat" : found.method ? "custom-method" : found.spice ? "spice" : "";
    if (first) {
      const el = document.getElementById(first);
      el?.closest(".block")?.scrollIntoView({ block: "start" });
      // Focus the first choice, so phones don't cover it with the keyboard
      (el?.closest(".picker")?.querySelector(".jar, .word") || el)?.focus({ preventScroll: true });
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    const qty = form.meats.length ? form.qty : "";
    setFailure("");
    setWriting({ name: "", pct: 0 });
    if (screen.name !== "create" && screen.name !== "recipe") go("create");
    if (sound) startLoop();
    if (!seenIntro) dismissIntro();
    try {
      const data = await requestRecipe(
        buildPrompt({ ...form, method, flavorProfile: form.flavor, meatQty: qty, meatQtyUnit: form.unit }),
        { controller, onProgress: (p) => { if (!controller.signal.aborted) setWriting(p); } },
      );
      if (controller.signal.aborted) return;
      setRecipe({
        ...data,
        key: `r${Date.now()}`,
        meat: form.surprise ? data.chosen_protein || form.meats.join(" & ") : form.meats.join(" & "),
        method: form.surprise ? data.chosen_method : method,
        meatQty: Number(qty) > 0 ? `${qty} ${form.unit}` : null,
        amount: amountLabel(qty, form.unit),
        spices: [...form.spices], veggies: [...form.veggies], servings: form.servings,
      });
      if (screen.name !== "recipe") go("recipe");
      if (sound) playSuccessChime();
    } catch (err) {
      if (controller.signal.reason === "cancel") return;
      const text = controller.signal.reason === "timeout"
        ? "That took longer than a minute. Check your connection and try again."
        : plain(err?.message) === "Failed to fetch"
          ? "Couldn’t reach the kitchen. Check your connection and try again."
          : plain(err?.message) || "Something went wrong. Try again.";
      if (screen.name === "recipe") say(text, null, null, 6000); // the previous recipe is still here
      else setFailure(text);
    } finally {
      if (request.current === controller) { setWriting(null); stopLoop(); request.current = null; }
    }
  }
  function cancel() {
    request.current?.abort("cancel");
    request.current = null;
    setWriting(null);
    stopLoop();
  }
  // A clean form, back at the top, with the extras folded away again
  function startOver() {
    setForm({ ...EMPTY, surprise: form.surprise });
    setErrors({});
    setFailure("");
    setRound((n) => n + 1);
  }
  const leave = (name) => { if (writing) cancel(); if (screen.name !== name) go(name); };

  async function save() {
    if (!recipe || savedKey === recipe.key) return;
    setSavedKey(recipe.key);
    const entry = {
      ...recipe,
      id: Date.now(),
      savedAt: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      meatColor: "#12503f",
    };
    delete entry.key;
    await library.save(entry);
    say("Saved to My recipes", "View", () => go("library"));
  }
  async function share(r) {
    const text = recipeText(r);
    if (navigator.share) {
      try { await navigator.share({ title: r.recipe_name, text }); return; }
      catch (e) { if (e?.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); say("Recipe copied. Paste it anywhere."); }
    catch { say("Couldn’t copy the recipe on this browser."); }
  }
  function removeRecipe(id) {
    const undo = library.remove(id);
    say("Recipe deleted", "Undo", undo, library.UNDO_MS - 200);
  }
  async function install() {
    if (installPrompt) {
      installPrompt.prompt();
      await installPrompt.userChoice.catch(() => {});
      setInstallPrompt(null);
    } else setDialog("ios");
  }

  const saved = screen.id && library.recipes.find((r) => r.id === screen.id);
  const open = screen.id ? saved && { ...saved, key: `l${saved.id}`, amount: saved.amount || saved.meatQty } : recipe;
  const name = (screen.name === "recipe" || screen.name === "cook" || screen.name === "saved") && !open
    ? (screen.id ? "library" : "create") : screen.name;
  const cooking = name === "cook" && !writing;
  const welcoming = !seenIntro && name === "create" && !writing;
  const closeCook = useCallback(() => window.history.back(), []);

  const shareTool = open && <button type="button" className="btn" onClick={() => share(open)}><Icon name="share-2" />Share</button>;
  const shopTool = <button type="button" className="btn" onClick={() => setDialog("shop")}><Icon name="shopping-basket" />Shopping list</button>;
  const cookButton = open?.cooking_instructions?.length > 0 && (
    <button type="button" className="btn primary big grow" onClick={() => go("cook", screen.id ? { id: screen.id } : {})}><Icon name="chef-hat" />Start cooking</button>
  );

  return (
    <>
      {!cooking && <a className="skip" href="#main" onClick={(e) => { e.preventDefault(); document.querySelector("#main h1")?.focus(); }}>Skip to content</a>}
      {!cooking && !welcoming && (
        <Header split={name === "create" || !!writing} plain={!writing && (name === "recipe" || name === "saved")} tab={name === "library" || name === "saved" ? "library" : "create"} go={leave} count={library.recipes.length}
          timers={timers} user={account.user} dark={dark} setDark={changeTheme} sound={sound} setSound={setSound}
          onSignIn={() => setDialog("signin")} onSignOut={account.signOut} onDelete={() => setDialog("delete")} />
      )}

      {welcoming ? <Welcome onStart={dismissIntro} onSignIn={() => setDialog("signin")} signedIn={!!account.user} />
        : cooking ? <CookMode recipe={open} timers={timers} onClose={closeCook} /> : (
        <main id="main">
          {writing && <Writing name={writing.name} pct={writing.pct} spices={form.spices} onCancel={cancel} />}
          {!writing && name === "create" && (
            <CreateForm key={round} form={form} set={change} errors={errors} failure={failure} onGenerate={generate}
              onReset={startOver}
              install={!installed && (installPrompt || isIos) ? install : null} />
          )}
          {!writing && name === "recipe" && (
            <RecipeView key={recipe.key} fresh recipe={recipe} timers={timers} back={{ label: "Change ingredients", go: () => window.history.back() }}
              actions={{
                tools: <>{shopTool}{shareTool}<button type="button" className="btn" onClick={generate}><Icon name="rotate-ccw" />Try another version</button></>,
                dock: <>{cookButton}<button type="button" className="btn big" onClick={save} disabled={savedKey === recipe.key}>
                  <Icon name={savedKey === recipe.key ? "check" : "bookmark"} />{savedKey === recipe.key ? "Saved" : "Save"}</button></>,
              }} />
          )}
          {!writing && name === "saved" && (
            <RecipeView key={open.key} recipe={open} timers={timers} back={{ label: "My recipes", go: () => window.history.back() }}
              actions={{
                tools: <>{shopTool}{shareTool}<button type="button" className="btn" onClick={() => { removeRecipe(open.id); window.history.back(); }}><Icon name="trash-2" />Delete</button></>,
                dock: <>{cookButton}<button type="button" className="btn big made" aria-pressed={!!open.madeIt} onClick={() => library.toggleMadeIt(open.id)}>
                  <Icon name="heart" filled={!!open.madeIt} />Favorite</button></>,
              }} />
          )}
          {!writing && name === "library" && (
            <Library recipes={library.recipes} signedIn={!!account.user} onOpen={(id) => go("saved", { id })} onMadeIt={library.toggleMadeIt}
              onCreate={() => go("create")} onSignIn={() => setDialog("signin")} />
          )}
        </main>
      )}

      {timers.ringing && (
        <div className="alarm" role="alert">
          <Icon name="bell" /><p><b>Time’s up</b><span>{timers.ringing}</span></p>
          <button type="button" className="btn" onClick={timers.silence}>Stop alarm</button>
        </div>
      )}
      <div className="toasts" role="status">
        {toast && (
          <div className="toast">
            <p>{toast.text}</p>
            {toast.action && <button type="button" onClick={() => { toast.run(); setToast(null); }}>{toast.action}</button>}
          </div>
        )}
      </div>

      {dialog === "shop" && open && <ShoppingList recipe={open} onClose={() => setDialog(null)} />}
      {dialog === "signin" && !account.user && <SignIn onClose={() => setDialog(null)} />}
      {dialog === "delete" && account.user && <DeleteAccount onDelete={account.scheduleDeletion} onClose={() => setDialog(null)} />}
      {dialog === "ios" && <IosInstall onClose={() => setDialog(null)} />}
      {account.pendingDeletion && account.user && (
        <PendingDeletion purgeAt={account.pendingDeletion.purgeAt} onRestore={account.restoreAccount} onLeave={account.leavePending} />
      )}
    </>
  );
}
