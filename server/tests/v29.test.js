/* =========================================================
 * Tests v2.9 : un seul projet, une interface commune.
 * Le site du club (dossier docs/) est servi par le jeu sur /club/
 * et publié tel quel sur GitHub Pages (dossier /docs).
 * ========================================================= */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { resolveStatic } = require('../lib/static');
const { ficheOf } = require('../lib/decouvert');

const ROOT = path.join(__dirname, '..', '..');
const DOCS = path.join(ROOT, 'docs');

/* Charge les scripts du site comme le ferait un navigateur (sans réseau ni page) */
function loadSite() {
  const ctx = { console };
  ctx.window = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of ['data/regles.js', 'data/geo.js', 'data/scoring.js', 'data/fiches.js', 'data/exposants.js', 'data/monde.js', 'data/savoirs.js'])
    vm.runInContext(fs.readFileSync(path.join(DOCS, f), 'utf8'), ctx, { filename: f });
  return ctx;
}

module.exports = (LHVC) => {
  const { describe, it, expect } = LHVC.Test;

  describe('v2.9 › Le site du club servi par le jeu (/club/)', () => {
    it('/club/ → docs/index.html, /club/<fichier> → docs/<fichier>', () => {
      expect(resolveStatic(ROOT, '/club/').file).toBe(path.join(DOCS, 'index.html'));
      expect(resolveStatic(ROOT, '/club/data/monde.js').file).toBe(path.join(DOCS, 'data', 'monde.js'));
      expect(resolveStatic(ROOT, '/club/img/logo.jpg').type).toBe('image/jpeg');
    });
    it('rien d’autre n’est accessible par /club/', () => {
      ['/club/../js/config.js', '/club/../server/server.js', '/club/PUBLIER_SUR_GITHUB.md', '/club/..%2fjs/config.js', '/docs/../js/state.js']
        .forEach(u => expect(resolveStatic(ROOT, u)).toBe(null));
    });
    it('chaque fichier appelé par la page existe', () => {
      const html = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
      const refs = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
      expect(refs.length > 8).toBe(true);
      refs.forEach(r => { if (!fs.existsSync(path.join(DOCS, r))) throw new Error(`manque docs/${r}`); });
    });
    it('chaque fichier gardé hors connexion (sw.js) existe', () => {
      const sw = fs.readFileSync(path.join(DOCS, 'sw.js'), 'utf8');
      const files = JSON.parse(sw.match(/const FILES = (\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
      files.filter(f => f !== './').forEach(f => { if (!fs.existsSync(path.join(DOCS, f))) throw new Error(`sw.js : manque ${f}`); });
    });
  });

  describe('v2.9 › Le site est public : ni secret, ni règles périmées', () => {
    it('pas de code animateur dans le site', () => {
      const ctx = loadSite();
      expect('ADMIN_PIN' in ctx.LHVC.Config).toBe(false);
      expect(fs.readFileSync(path.join(DOCS, 'data', 'regles.js'), 'utf8').includes('ADMIN_PIN')).toBe(false);
    });
    it('les règles du site = celles du jeu (sinon : node tools/build_site.js)', () => {
      const { ADMIN_PIN, TEST_MODE, STORAGE_KEYS, ...rules } = LHVC.Config;
      expect(JSON.stringify(loadSite().LHVC.Config)).toBe(JSON.stringify(rules));
    });
    it('même version que le jeu', () => {
      expect(loadSite().LHVC.VERSION).toBe(fs.readFileSync(path.join(ROOT, 'VERSION'), 'utf8').trim());
    });
    it('les fiches du site = celles du jeu', () => {
      expect(fs.readFileSync(path.join(DOCS, 'data', 'fiches.js'), 'utf8'))
        .toBe(fs.readFileSync(path.join(ROOT, 'public', 'salon', 'data', 'fiches.js'), 'utf8'));
    });
    it('le calcul des bonus du site donne les mêmes chiffres que le jeu', () => {
      const S = loadSite().LHVC.Scoring;
      [3, 7.5, 10, 12, 16.9, 40].forEach(p => expect(S.priceBonus(p)).toBe(LHVC.Scoring.priceBonus(p)));
      expect(S.distanceBonus(-32.89, -68.83)).toBe(LHVC.Scoring.distanceBonus(-32.89, -68.83));
    });
  });

  describe('v2.9 › Vins du monde', () => {
    const ctx = loadSite();
    const M = ctx.LHVC_SITE, F = ctx.LHVC_SALON.Fiches;
    it('chaque cépage cité par un pays a sa fiche', () => {
      M.PAYS.forEach(p => p.cepages.forEach(id => {
        if (!F.CEPAGES[id] && !M.CEPAGES_PLUS[id]) throw new Error(`${p.id} : cépage ${id} sans fiche`);
      }));
    });
    it('pas de doublon avec les fiches du SAVIM, identifiants de pays uniques', () => {
      Object.keys(M.CEPAGES_PLUS).forEach(id => expect(F.CEPAGES[id]).toBe(undefined));
      expect(new Set(M.PAYS.map(p => p.id)).size).toBe(M.PAYS.length);
    });
    it('chaque zone de distance existe dans la géographie du jeu', () => {
      M.PAYS.filter(p => p.geo).forEach(p => expect(ctx.LHVC.Geo.resolve(p.geo).lat != null).toBe(true));
    });
    it('fiches complètes (résumé, régions, particularités, à goûter)', () => {
      M.PAYS.forEach(p => {
        if (!p.resume || !p.regions.length || p.faits.length < 2 || !p.gouter) throw new Error(`fiche ${p.id} incomplète`);
      });
    });
  });

  describe('v3.0 › Les savoirs (grands domaines, vocabulaire, à table…)', () => {
    const ctx = loadSite();
    const M = ctx.LHVC_SITE, F = ctx.LHVC_SALON.Fiches;
    const cep = id => F.CEPAGES[id] || M.CEPAGES_PLUS[id];
    it('chaque grand domaine pointe vers une région ou un pays qui existe, et des cépages qui ont leur fiche', () => {
      M.DOMAINES.forEach(d => {
        if (!(d.region && F.REGIONS[d.region]) && !(d.pays && M.PAYS.some(p => p.id === d.pays))) throw new Error(`${d.id} : ni région ni pays connus`);
        (d.cepages || []).forEach(c => { if (!cep(c)) throw new Error(`${d.id} : cépage ${c} sans fiche`); });
        if (!d.faits.length) throw new Error(`${d.id} : aucune anecdote`);
      });
      expect(new Set(M.DOMAINES.map(d => d.id)).size).toBe(M.DOMAINES.length);
    });
    it('chaque plat renvoie à une région qui existe', () => {
      M.PLATS.forEach(x => { if (x.region && !F.REGIONS[x.region]) throw new Error(`${x.plat} : région ${x.region} inconnue`); });
    });
    it('assez de contenu pour le quiz (4 réponses différentes possibles)', () => {
      expect(M.DOMAINES.length >= 4 && M.GLOSSAIRE.length >= 4 && M.PLATS.length >= 4 && M.HISTOIRE.length >= 4).toBe(true);
      expect(new Set(M.PLATS.map(x => x.region)).size >= 4).toBe(true);
    });
    it('🫧 bulles et 🌸 rosé : régions et cépages cités existent', () => {
      M.BULLES.cremants.forEach(([n, , r]) => { if (!F.REGIONS[r]) throw new Error(`${n} : région ${r} inconnue`); });
      M.ROSE.styles.forEach(x => { if (x.region && !F.REGIONS[x.region]) throw new Error(`${x.nom} : région ${x.region} inconnue`); });
      M.ROSE.cepages.forEach(id => { if (!cep(id)) throw new Error(`rosé : cépage ${id} sans fiche`); });
      ['glera', 'xarello', 'lambrusco', 'meunier', 'macabeu', 'muscat'].forEach(id => { if (!cep(id)) throw new Error(`cépage ${id} sans fiche`); });
      expect(M.BULLES.cremants.length).toBe(8);
      expect(M.BULLES.methodes.length >= 4 && M.BULLES.dosages.length >= 4 && M.ROSE.styles.length >= 4).toBe(true);
    });
    it('la frise de l’histoire est dans l’ordre', () => {
      const y = d => (/−(\d+)/.test(d) ? -Number(d.match(/−(\d+)/)[1]) : /Antiquité/.test(d) ? 0 : /(\w+)e siècle/.test(d)
        ? ({ XII: 1100, XIV: 1300, XVII: 1600 })[d.match(/^(\w+)e/)[1]] : Number(d.match(/\d{4}/)[0]));
      const ys = M.HISTOIRE.map(h => y(h[0]));
      ys.forEach((v, i) => { if (i && v < ys[i - 1]) throw new Error(`frise : ${M.HISTOIRE[i][0]} après ${M.HISTOIRE[i - 1][0]}`); });
    });
    it('rien de vide', () => {
      M.GLOSSAIRE.forEach(([m, d]) => { if (!m || !d) throw new Error('mot vide'); });
      [...M.CLASSEMENTS, ...M.SERVICE].forEach(c => { if (!c.titre || !c.txt) throw new Error('fiche vide'); });
      M.DEFAUTS.forEach(c => { if (!c.signe || !c.cause || !c.quoi) throw new Error(`défaut ${c.nom} incomplet`); });
    });
  });

  describe('v2.9 › Du jeu vers le site', () => {
    it('la fiche d’une bouteille donne l’identifiant du cépage (lien vers /club/#/cepage/…)', () => {
      const f = ficheOf({ num: 1, origin: 'Syrah', locationKey: 'rhone' });
      expect(f.cepages[0].id).toBe('syrah');
      expect(fs.existsSync(path.join(DOCS, 'index.html'))).toBe(true);
    });
  });
};
