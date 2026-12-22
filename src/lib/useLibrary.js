import { useEffect, useRef, useState } from "react";
import { supabase } from "./client.js";

const KEY = "spicesight-favorites";
const readLocal = () => {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch { return []; }
};
const writeLocal = (list) => {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage full or blocked */ }
};
const UNDO_MS = 6000;

// Saved recipes: in the cloud when signed in, on this device when not.
export function useLibrary(user) {
  const [recipes, setRecipes] = useState([]);
  const userId = user?.id;
  const removed = useRef(new Map()); // id -> {timer, commit}

  useEffect(() => {
    let live = true;
    (async () => {
      if (!userId) { setRecipes(readLocal()); return; }
      try {
        // Move any recipes saved on this device up to the account (one time)
        const local = readLocal();
        if (local.length > 0) {
          const { error } = await supabase.from("recipes").insert(
            local.map((f) => ({ user_id: userId, recipe_data: f }))
          );
          if (!error) localStorage.removeItem(KEY);
        }
        const { data, error } = await supabase.from("recipes")
          .select("id,recipe_data").order("created_at", { ascending: false });
        if (live && !error && data) {
          setRecipes(data.map((r) => ({ ...r.recipe_data, _dbId: r.id })).filter((r) => !removed.current.has(r.id)));
        }
      } catch { /* offline: keep whatever is showing */ }
    })();
    return () => { live = false; };
  }, [userId]);

  async function save(entry) {
    let stored = entry;
    if (userId) {
      // Cloud save: get the row id back so we can update or delete it later
      try {
        const { data, error } = await supabase.from("recipes")
          .insert({ user_id: userId, recipe_data: entry }).select("id").single();
        if (!error && data) stored = { ...entry, _dbId: data.id };
      } catch { /* falls through to the local copy */ }
    }
    const updated = [stored, ...recipes];
    setRecipes(updated);
    // Keep a local copy when signed out OR when the cloud write failed,
    // so a network blip never silently loses a recipe
    if (!stored._dbId) writeLocal(updated.filter((f) => !f._dbId));
  }

  // Hides the recipe now and deletes it for good once the undo window closes.
  function remove(id) {
    const at = recipes.findIndex((f) => f.id === id);
    const recipe = recipes[at];
    if (!recipe) return () => {};
    const updated = recipes.filter((f) => f.id !== id);
    setRecipes(updated);
    if (!recipe._dbId) writeLocal(updated.filter((f) => !f._dbId));
    const timer = setTimeout(async () => {
      if (recipe._dbId) await supabase.from("recipes").delete().eq("id", recipe._dbId);
      removed.current.delete(id);
    }, UNDO_MS);
    removed.current.set(id, timer);
    return () => {
      clearTimeout(timer);
      removed.current.delete(id);
      setRecipes((now) => {
        const next = [...now];
        next.splice(Math.min(at, next.length), 0, recipe);
        if (!recipe._dbId) writeLocal(next.filter((f) => !f._dbId));
        return next;
      });
    };
  }

  async function toggleMadeIt(id) {
    const fav = recipes.find((f) => f.id === id);
    if (!fav) return;
    const madeIt = !fav.madeIt;
    const updated = recipes.map((f) => (f.id === id ? { ...f, madeIt } : f));
    setRecipes(updated);
    if (fav._dbId) {
      const recipeData = { ...fav, madeIt };
      delete recipeData._dbId;
      await supabase.from("recipes").update({ recipe_data: recipeData }).eq("id", fav._dbId);
    } else writeLocal(updated.filter((f) => !f._dbId));
  }

  return { recipes, save, remove, toggleMadeIt, UNDO_MS };
}
