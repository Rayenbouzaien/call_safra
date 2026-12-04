const currentScript = document.currentScript;
const isPopupPage = new URL(location.href).searchParams.has("popup");
const isWelcomePage = document.body.classList.contains("admission");

if (!isPopupPage) {
  let quip;
  if (!isWelcomePage && !document.querySelector(".minerve-guide")) {
    const quips = [
      "Je surveille vos choix. Quelqu\u2019un doit bien garder un \u0153il sur vous.",
      "Votre strat\u00e9gie est audacieuse. Les probabilit\u00e9s ont demand\u00e9 une pause.",
      "Ne confondez pas chance et plan. Moi, je suis un hibou : je vois dans le noir.",
      "Je ne juge pas. Je prends juste des notes pour le rapport.",
      "Encore un bouton. Vous savez qu\u2019ils ne sont pas d\u00e9coratifs, j\u2019esp\u00e8re.",
    ];
    const guide = document.createElement("aside");
    guide.className = "minerve-guide";
    guide.setAttribute("aria-label", "Conseils de l\u2019hibou");
    guide.innerHTML = `
      <img class="minerve-avatar" alt="L\u2019hibou de la Salle de jeux 2046" width="64" height="64">
      <div class="minerve-panel"><p class="minerve-quip" role="status"></p></div>`;
    guide.querySelector(".minerve-avatar").src = new URL("../../assets/owl.png", currentScript.src).href;
    quip = guide.querySelector(".minerve-quip");
    quip.textContent = quips[Math.floor(Math.random() * quips.length)];
    document.body.append(guide);
  } else {
    quip = document.querySelector(".minerve-quip");
  }

  if (quip) {
    const greedQuips = [
      "Encore une mise ? La cupidit\u00e9 a vraiment trouv\u00e9 son hibou de compagnie.",
      "Tu en veux toujours plus\u2026 m\u00eame les pi\u00e8ces r\u00e9clament une pause.",
      "La prudence est partie; l\u2019avidit\u00e9, elle, a r\u00e9serv\u00e9 une table.",
      "Une mise de plus ne transforme pas la chance en strat\u00e9gie, tu sais.",
      "Je vois ton regard sur les pi\u00e8ces. Garde-en quelques-unes pour demain.",
    ];
    document.addEventListener("casino:gamble", () => {
      quip.textContent = greedQuips[Math.floor(Math.random() * greedQuips.length)];
    });

    document.addEventListener("click", event => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest("a.btn-lobby")) return;
      quip.textContent = "Je sors aussi. J\u2019ai besoin de me reposer.";
    }, true);
  }

  const ads = document.createElement("script");
  ads.src = new URL("sponsor.js", currentScript.src).href;
  document.body.append(ads);

  const portal = document.createElement("script");
  portal.src = new URL("portal-effects.js", currentScript.src).href;
  document.body.append(portal);
}
