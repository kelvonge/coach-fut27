// Envoie la notification ntfy du rapport du soir.
// Lancé par GitHub Actions quand un nouveau rapport arrive dans le dépôt.
// Variables : NTFY_TOPIC (secret), APP_URL.
import { readFile } from "node:fs/promises";

const topic = process.env.NTFY_TOPIC;
if (!topic) { console.log("NTFY_TOPIC absent : pas de notification."); process.exit(0); }

const r = JSON.parse(await readFile(new URL("../app/data/report.json", import.meta.url), "utf8"));
const top = (r.classement || []).filter((s) => s.tier === "S" || s.tier === "A").slice(0, 3).map((s) => `${s.tier} · ${s.nom}`).join("\n");
const body = { topic, title: "Rapport FUT du soir", message: ([r.resume, top].filter(Boolean).join("\n") || "Nouveau rapport disponible.").slice(0, 1000), tags: ["soccer"] };
if (process.env.APP_URL) body.click = process.env.APP_URL;

const res = await fetch("https://ntfy.sh/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
console.log("ntfy :", res.status);
