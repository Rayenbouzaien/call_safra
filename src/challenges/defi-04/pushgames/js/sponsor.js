const adOffers = [
  {
    id: "hourglass",
    title: "Le sablier perpétuel",
    copy: "Il mesure le temps qui passe. Le musée nie toute responsabilité.",
    icon: "⌛",
  },
  {
    id: "lucky-coin",
    title: "La pièce porte-bonheur",
    copy: "Chance incluse dans le prix. Résultats non garantis, évidemment.",
    icon: "◉",
  },
];

const rail = document.createElement("aside");
rail.className = "sponsor-rail";
rail.setAttribute("aria-label", "Publicités du musée");
rail.innerHTML = adOffers.map(ad => `
  <article class="sponsor-ad" data-ad-id="${ad.id}">
    <button type="button" class="sponsor-close" aria-label="Tenter de retirer cette publicité">×</button>
    <span class="sponsor-ad-label">PUBLICITÉ DU MUSÉE</span>
    <span class="sponsor-ad-icon" aria-hidden="true">${ad.icon}</span>
    <h2>${ad.title}</h2>
    <p>${ad.copy}</p>
    <span class="sponsor-ad-foot">Cliquez sur × pour tenter</span>
  </article>`).join("");

const dialog = document.createElement("dialog");
dialog.className = "sponsor-dialog";
dialog.setAttribute("aria-labelledby", "sponsor-dialog-title");
dialog.innerHTML = `
  <div class="sponsor-dialog-head">
    <h2 id="sponsor-dialog-title">La pièce décide</h2>
    <button type="button" class="sponsor-dialog-close" aria-label="Fermer">×</button>
  </div>
  <div class="sponsor-flip-coin" aria-hidden="true">?</div>
  <p class="sponsor-result" role="status">Pile retire la publicité. Face, elle reste.</p>
  <button type="button" class="btn-primary sponsor-claim" hidden>Retirer cette publicité</button>`;
document.body.append(rail, dialog);

const coin = dialog.querySelector(".sponsor-flip-coin");
const result = dialog.querySelector(".sponsor-result");
const claim = dialog.querySelector(".sponsor-claim");
let activeAd = null;
let tossTimer = 0;
let dismissTimer = 0;

function flipCoin() {
  window.clearTimeout(tossTimer);
  window.clearTimeout(dismissTimer);
  claim.hidden = true;
  result.textContent = "La pièce tourne. L’hibou prétend ne pas être investi dans le résultat.";
  coin.textContent = "✦";
  coin.classList.remove("is-flipping");
  void coin.offsetWidth;
  coin.classList.add("is-flipping");

  tossTimer = window.setTimeout(() => {
    coin.classList.remove("is-flipping");
    const won = Math.random() < 0.5;
    coin.textContent = won ? "PILE" : "FACE";
    if (won) {
      result.textContent = "Pile ! Vous pouvez maintenant retirer cette publicité.";
      claim.hidden = false;
    } else {
      result.textContent = "Face ! Raté. La publicité reste. L’hibou avait prévenu.";
      dismissTimer = window.setTimeout(() => {
        if (dialog.open) dialog.close();
      }, 1000);
    }
  }, 720);
}

rail.addEventListener("click", event => {
  const closeButton = event.target.closest(".sponsor-close");
  if (!closeButton) return;
  activeAd = closeButton.closest(".sponsor-ad");
  dialog.showModal();
  flipCoin();
});

dialog.querySelector(".sponsor-dialog-close").addEventListener("click", () => dialog.close());
claim.addEventListener("click", () => {
  activeAd?.remove();
  activeAd = null;
  dialog.close();
});
dialog.addEventListener("close", () => {
  window.clearTimeout(tossTimer);
  window.clearTimeout(dismissTimer);
});
dialog.addEventListener("click", event => {
  if (event.target === dialog) dialog.close();
});
