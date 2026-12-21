// Mise à jour du soir de Coach FUT 27.
// Lancé par GitHub Actions (voir .github/workflows/update.yml).
// Utilise l'API Claude avec la recherche web, écrit app/data/report.json
// puis envoie une notification ntfy.
//
// Variables d'environnement :
//   ANTHROPIC_API_KEY  (obligatoire)  clé API Anthropic
//   NTFY_TOPIC         (facultatif)   nom secret du sujet ntfy
//   APP_URL            (facultatif)   adresse de l'app, ouverte en touchant la notification
//   MODEL              (facultatif)   modèle Claude, par défaut claude-sonnet-5-5
//   FULL=1             (facultatif)   force aussi la mise à jour méta + tactiques

import { readFile, writeFile } from "node:fs/promises";

const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.MODEL || "claude-sonnet-5-5";
const REPORT = new URL("../app/data/report.json", import.meta.url);
const DRY = process.argv.includes("--dry"); // test sans appel API

const todayCH = new Intl.DateTimeFormat("fr-CH", { timeZone: "Europe/Zurich", weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date());
const weekdayCH = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Zurich", weekday: "short" }).format(new Date());

const RULES = `Tu es un coach expert EA SPORTS FC 27 Ultimate Team pour Kelvin (Suisse), qui utilise l'app FC Enhancer comme solveur SBC.
Nous sommes le ${todayCH} (heure suisse). Le nouveau contenu FUT sort vers 19h heure suisse.
Règles : cherche toujours l'info à jour sur le web, ne donne jamais un prix ou une stat de mémoire, et si une info est introuvable écris « inconnu ».
Sources prioritaires : notes méta, tactiques méta, tactiques des pros, évolutions et chaînes d'évolution = EasySBC (easysbc.io) ; prix des joueurs = FUTBIN (futbin.com) ; puis X/Twitter des pros et créateurs FUT ; infos officielles = EA Pitch Notes.
FC 27 a des SBC simplifiés à points : chaque carte rapporte un score selon sa note et sa rareté ; le score à atteindre s'affiche avec une icône gemme.
Grind de Kelvin : Daily Bronze ×3, Daily Argent ×3, Daily Gold ×3 (30 Ors 75-82), puis le craft de l'évènement en cours (en ce moment Winter Wildcards Craft : 7 Ors → 5 Ors 79+), TOTW → 10×82+, sinon amélioration 85+, 84-86 → SBC IF. Ne jamais brûler un 87+, garder les récompenses de paliers pour TOTY.
Réglages FC Enhancer à donner sous la forme : « note min-max, prix max, non-éch. ON/OFF, raretés exclues ».
Réponds en français. Termine TOUJOURS ta réponse par le JSON demandé, seul, entre les balises <json> et </json>.`;

// ---------- appel API avec recherche web ----------
async function claude(prompt, maxUses = 12) {
  const messages = [{ role: "user", content: prompt }];
  const sources = new Map();
  let text = "";
  for (let turn = 0; turn < 6; turn++) {
    const res = await fetch((process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com") + "/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": KEY, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 12000,
        system: RULES,
        messages,
        tools: [{ type: "web_search_20250305", name: "web_search", max_uses: maxUses }],
      }),
    });
    if (!res.ok) throw new Error(`API ${res.status} : ${(await res.text()).slice(0, 400)}`);
    const data = await res.json();
    for (const b of data.content || []) {
      if (b.type === "text") {
        text += b.text;
        for (const c of b.citations || []) if (c.url) sources.set(c.url, c.title || c.url);
      }
    }
    if (data.stop_reason !== "pause_turn") break;
    // La recherche a été mise en pause : on renvoie la réponse telle quelle pour continuer.
    messages.push({ role: "assistant", content: data.content });
  }
  const m = text.match(/<json>([\s\S]*?)<\/json>/);
  if (!m) throw new Error("Pas de JSON dans la réponse : " + text.slice(-300));
  const json = JSON.parse(m[1].trim().replace(/^```(json)?|```$/g, ""));
  json._sources = [...sources].map(([url, title]) => ({ url, title }));
  return json;
}

// ---------- les trois recherches ----------
const askReport = () =>
  claude(`Prépare le rapport FUT du soir.
1. Liste les SBC actifs en ce moment dans FC 27 Ultimate Team (joueurs, packs, améliorations, picks) et les évolutions actives, en signalant ceux sortis aujourd'hui.
2. Classe-les par rapport qualité-prix en tiers S, A, B, C ou Skip : valeur = prix FUTBIN ou note méta EasySBC du joueur, ou valeur attendue du pack ; coût = score de gemmes ou crédits de fodder ; bonus si répétable, si méta, si la récompense nourrit d'autres SBC.
3. Construis le menu grind actuel pour recycler le club sans rien acheter : les améliorations répétables actives dans l'ordre où la sortie de l'une nourrit la suivante, avec réglage FC Enhancer de chaque étape.
4. Donne 1 à 3 actions prioritaires pour ce soir et un résumé en une phrase.
JSON attendu :
{"resume":"une phrase","a_faire":["action"],"classement":[{"nom":"","type":"joueur|pack|amélioration|pick|évolution","nouveau":true,"recompense":"","cout":"","expiration":"","tier":"S|A|B|C|Skip","verdict":"À faire|Si fodder gratuit|Skip","raison":"une phrase"}],"grind":{"chaine":["étape courte"],"etapes":[{"nom":"","entree":"","sortie":"","repetitions":"","reglage":""}],"garder":""}}
Classement trié du meilleur au pire, 20 éléments maximum.`, 15);

const askMeta = () =>
  claude(`Établis la liste des joueurs méta actuels de FC 27 Ultimate Team, par poste : Buteur (BU), Ailier (AG/AD), Meneur (MOC), Milieu (MC), Sentinelle (MDC), Latéral (DG/DD), Défenseur central (DC), Gardien (G).
Pour chaque poste, 6 joueurs répartis dans les budgets « Moins de 50K », « 50K à 150K », « 150K à 500K », « Plus de 500K » (au moins un par budget si possible), avec notes méta EasySBC et prix FUTBIN.
Pour chaque poste, ajoute aussi le meilleur body type et pourquoi.
JSON attendu :
{"postes":[{"poste":"Buteur (BU)","joueurs":[{"nom":"","carte":"version/promo","note":"","meta":"note méta EasySBC","prix":"","budget":"Moins de 50K|50K à 150K|150K à 500K|Plus de 500K","acceleration":"","body":"body type et taille","playstyles":"PlayStyles+","pourquoi":"une phrase"}]}],"body_types":[{"poste":"Buteur (BU)","conseil":"une ou deux phrases"}]}`, 20);

const askTactics = () =>
  claude(`Relève les meilleures tactiques personnalisées FC 27 actuelles, en priorité sur EasySBC (page tactiques : tactiques des pros avec code, popularité, défense, construction, hauteur de ligne), puis sur X des pros.
Donne 12 à 15 tactiques triées par popularité, et pour chacune le style de jeu auquel elle convient le mieux (Possession, Contre-attaque, Pressing haut, Défensif, Centres).
JSON attendu :
{"liste":[{"nom":"","createur":"","role":"Pro|Rank 1 Creator|Community","formation":"","code":"code d'import","popularite":9.5,"defense":"","construction":"","ligne":"","style":""}]}`, 12);

// ---------- nettoyage ----------
const TIERS = new Set(["S", "A", "B", "C", "Skip"]);
const str = (v, n = 300) => (v == null ? "" : String(v)).slice(0, n);
function cleanReport(j) {
  return {
    resume: str(j.resume, 400),
    a_faire: (j.a_faire || []).slice(0, 3).map((s) => str(s, 200)),
    classement: (j.classement || []).slice(0, 20).map((s) => ({
      nom: str(s.nom, 120), type: str(s.type, 30), nouveau: !!s.nouveau, recompense: str(s.recompense, 200), cout: str(s.cout, 100),
      expiration: str(s.expiration, 60), tier: TIERS.has(s.tier) ? s.tier : "C", verdict: str(s.verdict, 40), raison: str(s.raison, 300),
    })),
    grind: {
      chaine: (j.grind?.chaine || []).slice(0, 8).map((s) => str(s, 60)),
      etapes: (j.grind?.etapes || []).slice(0, 10).map((s) => ({ nom: str(s.nom, 80), entree: str(s.entree, 120), sortie: str(s.sortie, 120), repetitions: str(s.repetitions, 60), reglage: str(s.reglage, 200) })),
      garder: str(j.grind?.garder, 300),
    },
  };
}

// ---------- notification ----------
async function notify(title, message) {
  const topic = process.env.NTFY_TOPIC;
  if (!topic) return;
  const body = { topic, title, message: message.slice(0, 1000), tags: ["soccer"] };
  if (process.env.APP_URL) body.click = process.env.APP_URL;
  const r = await fetch("https://ntfy.sh/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  console.log("ntfy :", r.status);
}

// ---------- programme ----------
const prev = JSON.parse(await readFile(REPORT, "utf8"));
if (DRY) { console.log("Test : rapport actuel lisible,", prev.classement.length, "SBC,", prev.tactiques.liste.length, "tactiques."); process.exit(0); }
if (!KEY) { console.error("ANTHROPIC_API_KEY manquante"); process.exit(1); }

const now = new Date().toISOString();
const full = process.env.FULL === "1" || weekdayCH === "Fri" || !prev.meta?.postes?.length;
const out = { ...prev };
const errors = [];
let sources = [];

try {
  const j = await askReport();
  Object.assign(out, cleanReport(j), { updated: now });
  sources.push(...j._sources);
} catch (e) { errors.push("rapport : " + e.message); }

if (full) {
  try {
    const j = await askMeta();
    out.meta = { updated: now, postes: (j.postes || []).slice(0, 10), body_types: (j.body_types || []).slice(0, 10) };
    sources.push(...j._sources);
  } catch (e) { errors.push("méta : " + e.message); }
  try {
    const j = await askTactics();
    if ((j.liste || []).length >= 5) out.tactiques = { updated: now, liste: j.liste.slice(0, 15) };
    sources.push(...j._sources);
  } catch (e) { errors.push("tactiques : " + e.message); }
}

const seen = new Set();
out.sources = sources.filter((s) => s.url?.startsWith("https://") && !seen.has(s.url) && seen.add(s.url)).slice(0, 12);
if (!out.sources.length) out.sources = prev.sources || [];
if (errors.length) out.erreurs = errors; else delete out.erreurs;

await writeFile(REPORT, JSON.stringify(out, null, 1) + "\n");
console.log(errors.length ? "Terminé avec erreurs :\n" + errors.join("\n") : "Rapport mis à jour.");

const top = (out.classement || []).filter((s) => s.tier === "S" || s.tier === "A").slice(0, 3).map((s) => `${s.tier} · ${s.nom}`).join("\n");
if (out.updated === now) await notify("Rapport FUT du soir", [out.resume, top].filter(Boolean).join("\n"));
else await notify("Rapport FUT : échec", "La mise à jour de ce soir n'a pas abouti. Le dernier rapport reste affiché.");

if (out.updated !== now) process.exit(1);
