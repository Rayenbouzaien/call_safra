if (!new URL(location.href).searchParams.has("popup") && !document.querySelector(".minerve-guide")) {
  const quips = [
    "Je surveille vos choix. Quelqu’un doit bien garder un œil sur vous.",
    "Votre stratégie est audacieuse. Les probabilités ont demandé une pause.",
    "Ne confondez pas chance et plan. Moi, je suis un hibou : je vois dans le noir.",
    "Je ne juge pas. Je prends juste des notes pour le rapport.",
    "Encore un bouton. Vous savez qu’ils ne sont pas décoratifs, j’espère.",
  ];
  const script = document.currentScript;
  const guide = document.createElement("aside");
  guide.className = "minerve-guide";
  guide.setAttribute("aria-label", "Conseils de l’hibou");
  guide.innerHTML = `
    <img class="minerve-avatar" alt="L’hibou du Casino 2046" width="64" height="64">
    <div class="minerve-panel">
      <p class="minerve-quip" role="status"></p>
    </div>`;
  guide.querySelector(".minerve-avatar").src = new URL("../../assets/owl.png", script.src).href;
  guide.querySelector(".minerve-quip").textContent = quips[Math.floor(Math.random() * quips.length)];
  document.body.append(guide);

  const ads = document.createElement("script");
  ads.src = new URL("sponsor.js", script.src).href;
  document.body.append(ads);

  const portal = document.createElement("script");
  portal.src = new URL("portal-effects.js", script.src).href;
  document.body.append(portal);
}
