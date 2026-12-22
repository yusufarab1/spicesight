import { IS_NATIVE, apiUrl } from "./client.js";
import { FLAVOR_PROFILES } from "./data.js";

// Builds the instruction sent to the AI from what the cook picked.
export function buildPrompt({ surprise, meats, method, spices, veggies, veggieStyle, flavorProfile, diets, servings, meatQty, meatQtyUnit }) {
    const meatLabel = meats.join(" & ");
    const veggieNote=veggies.length>0?`\nVegetables: ${veggies.join(", ")} — cook ${veggieStyle==="with"?"WITH the meat":"separately ON THE SIDE"}.`:"";
    const veggieJsonField=veggies.length>0?`,"veggie_prep":{"style":"${veggieStyle==="with"?"With the Meat":"On the Side"}","instructions":["Step 1","Step 2","Step 3"],"tip":"One veggie tip"}`:"";

    const fp = FLAVOR_PROFILES.find(f=>f.id===flavorProfile);
    const flavorNote = fp ? `\nFlavor direction: ${fp.keywords}` : "";

    // Dietary requirements — hard constraints the recipe MUST satisfy
    let dietNote = "";
    if(diets.length>0){
      const rules = {
        "Vegan":"100% vegan — absolutely no meat, fish, dairy, eggs, or any animal products. If a protein was mentioned, replace it with a plant-based protein (tofu, tempeh, legumes, etc.) and adjust the recipe name accordingly.",
        "Keto":"keto-friendly — very low carb (under ~10g net carbs per serving), high healthy fat. No sugar, grains, or starchy vegetables.",
        "Gluten-Free":"completely gluten-free — no wheat, barley, rye, gluten-containing soy sauce, or any gluten ingredient.",
        "Low-Sodium":"low-sodium — minimal added salt; lean on herbs and spices for flavor instead.",
      };
      const active = diets.map(d=>rules[d]).filter(Boolean);
      dietNote = `\n\nDIETARY REQUIREMENTS (strict — the recipe MUST comply): ${active.join(" ")}`;
    }

    // Meat quantity: convert whatever unit they chose into grams for the AI
    let qtyNote = "";
    if(Number(meatQty)>0){
      const q = Number(meatQty);
      let grams;
      if(meatQtyUnit==="oz") grams = Math.round(q*28.35);
      else if(meatQtyUnit==="g") grams = Math.round(q);
      else grams = Math.round(q*142); // pieces → ~142g each estimate
      const ozVal = (grams/28.35).toFixed(1);
      const pieceNote = meatQtyUnit==="pieces" ? ` (about ${q} pieces)` : "";
      qtyNote = `\nMeat quantity available: ${grams} g / ${ozVal} oz${pieceNote}. Scale ALL spice amounts, marinade, and cooking times to this exact quantity of meat, and base the nutrition on this amount.`;
    }

    let prompt;
    if(surprise){
      const proteinHint=meatLabel?`The user has this protein available: ${meatLabel}. Use it.`:`Choose the healthiest protein that pairs best with these spices.`;
      prompt=`You are an expert culinary nutritionist and chef. ${proteinHint}
Available spices: ${spices.join(", ")}${veggieNote}${flavorNote}${qtyNote}${dietNote}
Servings: ${servings} people — scale all ingredient amounts accordingly.
Based ONLY on these spices, decide the best protein and cooking method to create the healthiest, most delicious meal possible.
Return ONLY valid JSON:
{"recipe_name":"Creative name","chosen_protein":"e.g. Chicken Thighs","chosen_method":"e.g. Pan-Fry","ai_reasoning":"2 sentences explaining WHY you chose this protein and method based on the spices.","health_score":85,"health_notes":"2 sentences about health benefits.","nutrition":{"calories":420,"protein":38,"carbs":12,"fat":18,"fiber":4},"spice_mix":[{"spice":"name","amount":"1 tsp","role":"role in 5 words"}],"marinate_time":"30 minutes","cooking_instructions":["Step 1","Step 2","Step 3","Step 4","Step 5"]${veggieJsonField},"pro_tip":"One chef tip.","flavor_profile":"e.g. Smoky & Earthy"}
Only use spices from the provided list. Prioritize health and flavor synergy.${veggies.length>0?" Provide detailed veggie prep.":""}`;
    } else {
      prompt=`You are an expert culinary nutritionist and chef. Season ${meatLabel} using ${method} method.${meats.length>1?` This is a multi-protein dish combining ${meatLabel} — create a unified recipe that works for all.`:""}
Available spices: ${spices.join(", ")}${veggieNote}${flavorNote}${qtyNote}${dietNote}
Servings: ${servings} people — scale all ingredient amounts accordingly.
Return ONLY valid JSON:
{"recipe_name":"Creative name","health_score":85,"health_notes":"2 sentences about health benefits.","nutrition":{"calories":420,"protein":38,"carbs":12,"fat":18,"fiber":4},"spice_mix":[{"spice":"name","amount":"1 tsp","role":"role in 5 words"}],"marinate_time":"30 minutes","cooking_instructions":["Step 1","Step 2","Step 3","Step 4","Step 5"]${veggieJsonField},"pro_tip":"One chef tip.","flavor_profile":"e.g. Smoky & Earthy"}
Only use spices from provided list. Prioritize health.${veggies.length>0?" Provide detailed veggie prep.":""}${meats.length>1?" Acknowledge the multi-protein combination in the recipe name.":""}`;
    }
    return prompt;
}

function parseRecipe(buffer) {
  // Extract the recipe JSON. Greedy match first; if that fails (extra text
  // around the JSON), fall back to a balanced-brace scan for the first
  // complete object.
  let parsed=null;
  const greedy=buffer.match(/\{[\s\S]*\}/);
  if(greedy){ try{ parsed=JSON.parse(greedy[0]); }catch{ /* keep looking */ } }
  if(!parsed){
    const start=buffer.indexOf("{");
    if(start!==-1){
      let depth=0,inStr=false,esc=false;
      for(let i=start;i<buffer.length;i++){
        const ch=buffer[i];
        if(esc){esc=false;continue;}
        if(ch==="\\"){esc=true;continue;}
        if(ch==='"'){inStr=!inStr;continue;}
        if(inStr)continue;
        if(ch==="{")depth++;
        else if(ch==="}"){depth--;if(depth===0){try{parsed=JSON.parse(buffer.slice(start,i+1));}catch{ /* keep looking */ }break;}}
      }
    }
  }
  if(!parsed || !parsed.recipe_name) throw new Error("The recipe came back garbled. Try again.");
  return parsed;
}

// Asks the server for a recipe. onProgress gets {name, pct} as text streams in.
export async function requestRecipe(prompt, { controller, onProgress }) {
  // Timeout guard: a phone with flaky signal shouldn't wait forever
  const timeout=setTimeout(()=>controller.abort("timeout"),60000);
  let buffer="";
  try {
    if(IS_NATIVE){
      // Native app: route through Capacitor's native HTTP layer. The Android
      // WebView's own fetch() is unreliable for external POSTs (the old
      // "failed to fetch" cause). This returns the full body at once.
      const { CapacitorHttp } = window.Capacitor.Plugins;
      const resp = await CapacitorHttp.post({
        url: apiUrl("/api/generate"),
        headers: { "Content-Type": "application/json" },
        data: { prompt },
        readTimeout: 60000,
        connectTimeout: 60000,
      });
      if(resp.status<200||resp.status>=300){
        throw new Error((typeof resp.data==="object" && resp.data?.error) || `Request failed (${resp.status})`);
      }
      buffer = typeof resp.data==="string" ? resp.data : JSON.stringify(resp.data);
    } else {
      const res=await fetch(apiUrl("/api/generate"),{
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body:JSON.stringify({prompt}),
        signal:controller.signal,
      });
      clearTimeout(timeout);
      if(!res.ok){
        const data=await res.json().catch(()=>({}));
        throw new Error(data?.error||`Request failed (${res.status})`);
      }
      const reader=res.body?.getReader();
      if(!reader){
        buffer = await res.text();
      } else {
        const decoder=new TextDecoder();
        const EXPECTED_CHARS=2600;
        while(true){
          const {done,value}=await reader.read();
          if(done) break;
          buffer+=decoder.decode(value,{stream:true});
          const name=buffer.match(/"recipe_name"\s*:\s*"([^"]*)"/)?.[1]||"";
          onProgress({ name, pct: Math.min(Math.round((buffer.length/EXPECTED_CHARS)*100),95) });
        }
      }
    }
  } finally { clearTimeout(timeout); }
  return parseRecipe(buffer);
}

export function recipeText(r) {
  return [
    r.recipe_name,
    [r.meat, r.method, `Serves ${r.servings}`].filter(Boolean).join(", "),
    `Health score: ${r.health_score}/100`,
    "",
    "Spice mix",
    ...(r.spice_mix||[]).map(s=>`- ${s.amount} ${s.spice}`),
    "",
    "Instructions",
    ...(r.cooking_instructions||[]).map((s,i)=>`${i+1}. ${s}`),
    ...(r.veggie_prep?.instructions?.length ? ["", "Vegetables", ...r.veggie_prep.instructions.map((s,i)=>`${i+1}. ${s}`)] : []),
    ...(r.pro_tip ? ["", `Tip: ${r.pro_tip}`] : []),
    "",
    "Made with SpiceSight, spicesight.app",
  ].join("\n");
}
