/* =========================================================
 * UI REGISTRATION — Arrivée d'un membre (isoloir)
 * ========================================================= */
LHVC.UI.Registration = (() => {
  const { esc, toast, formData, radios } = LHVC.UI.Common;
  let root;

  const template = () => `
    <div class="card">
      <h2>📝 Enregistrement</h2>
      <p class="hint">Tu es dans l'isoloir : garde ton numéro secret 🤫</p>
      <form id="reg-form" autocomplete="off">
        <div class="row">
          <label>Nom <input name="name" required></label>
          <label>Numéro pioché <input name="bottleNum" type="number" min="1" step="1" required></label>
        </div>
        <fieldset><legend>Couleur du vin apporté</legend>${radios('color', ['rouge', 'blanc'])}</fieldset>
        <div class="row">
          <label>Prix (€) <input name="price" type="number" min="0.01" step="0.01" required></label>
          <label>Degré (% vol.) <input name="degree" type="number" min="1" max="25" step="0.1" required></label>
          <label>Acheté chez
            <select name="shop"><option value="supermarche">Supermarché</option><option value="caviste">Caviste</option></select>
          </label>
        </div>
        <label>Provenance (cépage, appellation, région…) <input name="origin" placeholder="ex : Syrah – Côtes-du-Rhône"></label>
        <label>Zone géographique (bonus distance) <select name="location">${LHVC.Geo.options()}</select></label>
        <div id="custom-coords" class="row hidden">
          <label>Latitude <input name="lat" type="number" step="any"></label>
          <label>Longitude <input name="lon" type="number" step="any"></label>
        </div>
        <fieldset><legend>Ta couleur de vin préférée</legend>${radios('favColor', ['rouge', 'blanc'])}</fieldset>
        <button type="submit" class="primary">Valider et rejoindre le salon 🍷</button>
      </form>
    </div>`;

  const successTemplate = (name, { giveCard, participations }) => `
    <div class="card success">
      <div class="big">🥂</div>
      <h2>Bienvenue ${esc(name)} !</h2>
      <p>Participation n°${participations}. Tu peux rejoindre le salon.</p>
      ${giveCard ? `<p class="secret">🎉 2e participation : <strong>remettez-lui sa carte de membre !</strong></p>` : ''}
      <button class="primary" data-action="next">Membre suivant</button>
    </div>`;

  function onSubmit(e) {
    e.preventDefault();
    const f = formData(e.target);
    const loc = LHVC.Geo.resolve(f.location, f.lat, f.lon);
    const res = LHVC.State.registerMember({
      name: f.name, bottleNum: f.bottleNum, color: f.color, favColor: f.favColor,
      price: parseFloat(f.price), degree: parseFloat(f.degree), shop: f.shop,
      origin: (f.origin || '').trim(), locationKey: f.location, lat: loc.lat, lon: loc.lon,
    });
    if (!res.ok) return toast(res.error, 'error');
    root.innerHTML = successTemplate(f.name, res.data);
    root.querySelector('[data-action=next]').onclick = render;
  }

  function render() {
    root.innerHTML = template();
    const form = root.querySelector('#reg-form');
    form.addEventListener('submit', onSubmit);
    form.location.addEventListener('change', e =>
      root.querySelector('#custom-coords').classList.toggle('hidden', e.target.value !== 'custom'));
  }

  return { init: el => { root = el; }, render };
})();