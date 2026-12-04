// Guided tour: dims the page, cuts a lit hole around one element and explains it.
import { $ } from "./util.js";

const KEY = "ndi2026.biblio.tuto";

export const STEPS = [
  { target: null, title: "Bienvenue en 2006", text: "Tu es dans la bibliothèque de Minerve. Ta mission : apprendre à distinguer l'info de l'intox, avec des maths et une IA qu'on surveille." },
  { target: "#obj-loupe", title: "La fonction principale : la loupe", text: "Apporte un texte au pupitre de recherche. Minerve le passe à six registres et calcule un indice de fiabilité sur 100, avec une marge d'incertitude. Verdict : les Rayons du Savoir, la Réserve, ou l'Enfer." },
  { target: "#obj-loupe", title: "Les maths, visibles", text: "Sous chaque verdict, le cahier de calculs montre toutes les formules avec les nombres du texte : lois Beta, poids AHP, 20 000 tirages de Monte-Carlo, règle de décision, régression logistique, table de vérité. Le laboratoire des maths te laisse changer les entrées." },
  { target: "#btn-verifier", title: "Le raccourci", text: "Pressé ? Ce bouton ouvre directement la loupe : colle un article, un post ou une rumeur, et lance la vérification." },
  { target: ".book", title: "Tout ce qui scintille ✦ est interactif", text: "Les livres lumineux, l'ordinateur, les journaux, la lanterne, la cheminée… Survole pour lire le nom, clique pour explorer. Dans un livre ou un journal, « Porter à la loupe » envoie le texte à vérifier." },
  { target: "#obj-minerve", title: "Minerve", text: "Clique sur la chouette pour lui parler : elle te dit quoi faire, explique sa méthode ou raconte l'histoire du savoir." },
  { target: "#dialogue", title: "Ce qu'elle dit", text: "Ses paroles s'affichent ici. Clique, appuie sur Entrée ou sur « Continuer » pour avancer." },
  { target: "#objective", title: "Ton objectif", text: "Ici, ce qu'il reste à faire, et le nombre de visions du futur que Minerve a eues. Explore les cinq lieux clés, trouve la clé du tiroir fermé et résous le mystère pour voyager vers 2016." },
  { target: "#btn-aide", title: "Besoin d'aide ?", text: "Ce bouton relance ce guide à tout moment. Chaque texte vérifié te rapporte des sabliers, la monnaie du musée." },
];

export function seen() {
  try { return localStorage.getItem(KEY) === "1"; } catch (_) { return false; }
}

export function runTutorial() {
  const root = $("#tuto"), hole = $("#tuto-hole"), bubble = $("#tuto-bubble");
  const step = $("#tuto-step"), title = $("#tuto-title"), text = $("#tuto-text");
  const next = $("#tuto-next"), skip = $("#tuto-skip");
  let i = 0;

  return new Promise((resolve) => {
    const visible = (sel) => {
      const el = sel && [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && getComputedStyle(e).display !== "none");
      return el || null;
    };

    const place = () => {
      const s = STEPS[i];
      const el = visible(s.target);
      step.textContent = `Guide · ${i + 1} / ${STEPS.length}`;
      title.textContent = s.title;
      text.textContent = s.text;
      next.textContent = i === STEPS.length - 1 ? "À toi de jouer" : "Suivant";
      const bw = bubble.offsetWidth, bh = bubble.offsetHeight, vw = innerWidth, vh = innerHeight;
      if (!el) {
        Object.assign(hole.style, { left: `${vw / 2}px`, top: `${vh / 2}px`, width: "0px", height: "0px" });
        Object.assign(bubble.style, { left: `${(vw - bw) / 2}px`, top: `${(vh - bh) / 2}px` });
        return;
      }
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
      const r = el.getBoundingClientRect(), pad = 8;
      Object.assign(hole.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + 2 * pad}px`, height: `${r.height + 2 * pad}px` });
      let top = r.bottom + 16;
      if (top + bh > vh - 8) top = r.top - bh - 16;
      if (top < 8) top = Math.min(vh - bh - 8, Math.max(8, r.top + r.height / 2 - bh / 2));
      let left = r.left + r.width / 2 - bw / 2;
      if (r.width > vw * 0.6 && top >= r.top && top <= r.bottom) left = 12;
      left = Math.max(12, Math.min(vw - bw - 12, left));
      Object.assign(bubble.style, { left: `${left}px`, top: `${top}px` });
    };

    const finish = () => {
      root.hidden = true;
      try { localStorage.setItem(KEY, "1"); } catch (_) { /* private mode */ }
      removeEventListener("resize", place);
      document.removeEventListener("keydown", onKey, true);
      next.onclick = skip.onclick = null;
      resolve();
    };
    const go = () => { i += 1; if (i >= STEPS.length) finish(); else place(); };
    const onKey = (e) => {
      if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish(); }
      else if (e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); e.stopPropagation(); go(); }
    };

    next.onclick = go;
    skip.onclick = finish;
    addEventListener("resize", place);
    document.addEventListener("keydown", onKey, true);
    root.hidden = false;
    place();
    next.focus({ preventScroll: true });
  });
}
