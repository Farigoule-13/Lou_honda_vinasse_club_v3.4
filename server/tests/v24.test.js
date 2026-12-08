/* =========================================================
 * Tests v2.4 : bouteilles scellées (équité avec les retardataires),
 * anti-force brute par appareil, soirée sans télé (nouvelles et
 * révélation sur téléphone), correction de sa bouteille,
 * nettoyage à la suppression d'un membre, réseau.
 * ========================================================= */
const { createAuth } = require('../lib/auth');
const { createApi } = require('../lib/api');
const { createSettings } = require('../lib/settings');
const { createTickets } = require('../lib/tickets');
const { resolveStatic } = require('../lib/static');
const net = require('../lib/network');

module.exports = (LHVC) => {
  const { describe, it, beforeEach, expect } = LHVC.Test;
  let auth, api, settings, clock, tAdmin;

  const fresh = (st = {}) => {
    LHVC.State.resetAll();
    clock = 1_000_000;
    auth = createAuth(null, { now: () => clock });
    settings = createSettings(null);
    settings.update({ anonMode: 'manuel', ...st });
    api = createApi({ LHVC, auth, settings, tickets: createTickets(null), now: () => clock });
    tAdmin = api.handle('POST', '/api/admin/login', { pin: LHVC.Config.ADMIN_PIN }).data.token;
  };
  const call = (m, u, body, token, ctx) => api.handle(m, u, body, token, ctx);
  const reg = (name, num, x = {}) => call('POST', '/api/register', {
    name, bottleNum: num, pin: '1234', color: 'rouge', favColor: 'rouge',
    price: '9,50', degree: '13', shop: 'supermarche', origin: '', location: '', ...x,
  }).data.token;
  const me = t => call('GET', '/api/me', null, t).data;
  const V = { note: 12, degreeGuess: '13,5', priceGuess: '9' };
  const voteAs = (t, n, x = {}) => call('POST', '/api/vote', { bottleNum: n, ...V, ...x }, t);
  const bottle = n => call('POST', '/api/admin/bottle', { num: n }, tAdmin);
  const S = () => LHVC.State.get();

  /* Alice (1), Bob (2), Chloé (3). Bouteille 1 : Bob charcle Chloé (raté), tout le monde vote. */
  function playBottle1() {
    const t = { a: reg('Alice', 1), b: reg('Bob', 2), c: reg('Chloé', 3) };
    call('POST', '/api/admin/start', {}, tAdmin);
    bottle(1);
    voteAs(t.a, 1); voteAs(t.b, 1, { skill: 'charcle:chloé' }); voteAs(t.c, 1);
    return t;
  }

  describe('v2.4 › Bouteille scellée : un retardataire ne rouvre pas les votes', () => {
    beforeEach(() => fresh());
    it('après « tout le monde a voté », l’arrivée d’un retardataire ne déverrouille rien', () => {
      const t = playBottle1();
      expect(me(t.b).locked).toBe(true);
      reg('Dédé', 4);                                         // le total passe à 4 : 3/4 votes
      expect(call('GET', '/api/tv').data.voted).toBe(3);
      expect(me(t.b).locked).toBe(true);
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, t.b).data).toFailWith('verrouillés');
      expect(S().votes.find(v => v.voterKey === 'bob').charcleTarget).toBe('chloé');   // le charclage raté reste
    });
    it('le retardataire peut noter la bouteille déjà annoncée, mais sans charclage', () => {
      playBottle1();
      const d = reg('Dédé', 4);
      expect(me(d).noSkill).toBe(true);
      expect(voteAs(d, 1, { skill: 'charcle:alice' }).data).toFailWith('déjà été annoncée');
      expect(voteAs(d, 1).data).toBeOk();
      expect(S().members['dédé'].charclagesUsed).toBe(0);
    });
    it('bouteille rouverte plus tard pour un retardataire : toujours verrouillée pour les autres', () => {
      const t = playBottle1();
      bottle(2);
      const d = reg('Dédé', 4);
      bottle(1);                                              // ↻ Rouvrir
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, t.b).data).toFailWith('verrouillés');
      expect(voteAs(d, 1).data).toBeOk();
    });
    it('une bouteille pas encore complète reste modifiable', () => {
      const a = reg('Alice', 1), b = reg('Bob', 2);
      bottle(1); voteAs(a, 1);
      expect(me(a).locked).toBe(false);
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, a).data).toBeOk();
      expect(me(b).noSkill).toBe(false);
    });
    it('« recommencer la partie » enlève les scellés ; une sauvegarde les garde', () => {
      const t = playBottle1();
      const backup = structuredClone(api.collect());
      call('POST', '/api/admin/reset', { pin: LHVC.Config.ADMIN_PIN, mode: 'partie' }, tAdmin);
      bottle(1); voteAs(t.a, 1);
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, t.a).data).toBeOk();
      expect(call('POST', '/api/admin/restore', { data: backup }, tAdmin).data).toBeOk();
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, t.b).data).toFailWith('verrouillés');
    });
    it('ancienne sauvegarde sans scellés : ils sont reconstitués (bouteilles où tout le monde a voté)', () => {
      const t = playBottle1();
      const backup = structuredClone(api.collect());
      delete backup.runtime.sealed;
      call('POST', '/api/admin/restore', { data: backup }, tAdmin);
      reg('Dédé', 4);
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, t.b).data).toFailWith('verrouillés');
    });
  });

  describe('v2.4 › Anti-force brute par appareil', () => {
    beforeEach(() => fresh());
    const login = (pin, ip) => call('POST', '/api/admin/login', { pin }, null, { ip }).data;
    it('un farceur qui se trompe 5 fois ne bloque pas l’animateur sur un autre appareil', () => {
      for (let i = 0; i < 5; i++) login('0000', '192.168.137.50');
      expect(login(LHVC.Config.ADMIN_PIN, '192.168.137.50')).toFailWith('Trop');
      expect(login(LHVC.Config.ADMIN_PIN, '192.168.137.1')).toBeOk();
    });
    it('le blocage s’allonge à chaque récidive', () => {
      for (let i = 0; i < 5; i++) login('0000', 'x');
      clock += 61_000;
      expect(login('0000', 'x')).toFailWith('incorrect');      // 1 seul essai, puis re-blocage plus long
      clock += 61_000;
      expect(login(LHVC.Config.ADMIN_PIN, 'x')).toFailWith('Trop');
      clock += 61_000;
      expect(login(LHVC.Config.ADMIN_PIN, 'x')).toBeOk();
    });
    it('même protection pour le code d’un membre', () => {
      reg('Alice', 1);
      const l = (pin, ip) => call('POST', '/api/login', { name: 'Alice', pin }, null, { ip }).data;
      for (let i = 0; i < 5; i++) l('0000', 'farceur');
      expect(l('1234', 'farceur')).toFailWith('Trop');
      expect(l('1234', 'alice')).toBeOk();
    });
  });

  describe('v2.4 › Soirée sans télé : les nouvelles sur le téléphone', () => {
    beforeEach(() => fresh());
    it('les annonces de charclage arrivent sur les téléphones, seulement une fois la bouteille scellée', () => {
      const t = { a: reg('Alice', 1), b: reg('Bob', 2), c: reg('Chloé', 3) };
      bottle(1);
      voteAs(t.a, 1); voteAs(t.b, 1, { skill: 'charcle:chloé' });
      expect(me(t.a).news).toHaveLength(0);                    // pas avant le dernier vote
      voteAs(t.c, 1);
      const news = me(t.a).news;
      expect(news).toHaveLength(1);
      expect(news[0].bottle).toBe(1);
      expect(news[0].events[0].type).toBe('rate');
      expect(news[0].events[0].charcleurs.join()).toBe('Bob');
    });
    it('les nouvelles ne disent rien de plus que la télé (charclé caché si raté ou bloqué)', () => {
      const t = playBottle1();
      const txt = JSON.stringify(me(t.a).news);
      expect(txt.includes('Chloé')).toBe(false);               // cible d'un charclage raté : jamais dévoilée
      expect(txt.includes('ownerKey')).toBe(false);
    });
    it('les nouvelles restent après la bouteille suivante (journal de la soirée)', () => {
      const t = playBottle1();
      bottle(2);
      expect(me(t.c).news).toHaveLength(1);
    });
    it('révélation : par défaut le téléphone suit la diapo de l’animateur', () => {
      playBottle1();
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      const d = call('GET', '/api/tv', { slide: '3' }).data;
      expect(d.slideIndex).toBe(0);
      expect(d.solo).toBe(false);
    });
    it('réglage « sans télé » : chacun feuillette la révélation sur son téléphone', () => {
      fresh({ sansTele: true });
      playBottle1();
      expect(call('GET', '/api/tv', { slide: '3' }).data.slide).toBe(null);     // rien avant la révélation
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      const d = call('GET', '/api/tv', { slide: '3' }).data;
      expect(d.slideIndex).toBe(3);
      expect(d.solo).toBe(true);
      expect(call('GET', '/api/tv', { slide: '999' }).data.slideIndex).toBe(d.slideCount - 1);
      expect(call('GET', '/api/tv').data.slideIndex).toBe(0);                     // la télé, elle, suit l'animateur
    });
    it('le téléphone sait si la soirée est sans télé', () => {
      fresh({ sansTele: true });
      expect(me(reg('Alice', 1)).sansTele).toBe(true);
    });
  });

  describe('v2.4 › Corriger sa bouteille soi-même', () => {
    beforeEach(() => fresh());
    const fix = (t, x) => call('POST', '/api/bottle', { color: 'blanc', price: '12', degree: '12,5', shop: 'caviste', origin: 'Cassis', location: '', ...x }, t);
    it('je vois MA bouteille (et seulement la mienne) pour la corriger', () => {
      const a = reg('Alice', 1, { price: '7' }), b = reg('Bob', 2);
      expect(me(a).myBottle.price).toBe(7);
      expect(me(a).myBottle.editable).toBe(true);
      expect(JSON.stringify(me(b)).includes('"price":7')).toBe(false);
    });
    it('correction du prix, de la couleur… sans changer de numéro', () => {
      const a = reg('Alice', 1);
      expect(fix(a).data).toBeOk();
      const bt = S().bottles[1];
      expect([bt.price, bt.color, bt.shop, bt.origin, bt.ownerKey, bt.num].join()).toBe('12,blanc,caviste,Cassis,alice,1');
    });
    it('valeurs invalides refusées', () => {
      const a = reg('Alice', 1);
      expect(fix(a, { price: '-3' }).data).toFailWith('Prix');
      expect(fix(a, { color: 'rosé' }).data).toFailWith('Couleur');
      expect(S().bottles[1].price).toBe(9.5);
    });
    it('impossible une fois la bouteille en dégustation ou dégustée (personne ne triche après coup)', () => {
      const a = reg('Alice', 1), b = reg('Bob', 2);
      bottle(1);
      expect(me(a).myBottle.editable).toBe(false);
      expect(fix(a).data).toFailWith('Trop tard');
      voteAs(b, 1); bottle(2);
      expect(fix(a).data).toFailWith('Trop tard');
      expect(fix(b).data).toFailWith('Trop tard');
    });
    it('il faut être connecté', () => expect(fix(null).status).toBe(401));
  });

  describe('v2.4 › Suppression d’un membre : les comptes restent justes', () => {
    beforeEach(() => fresh());
    it('les charclages qui le visaient sont annulés et rendus (pas de malus fantôme)', () => {
      const t = { a: reg('Alice', 1), b: reg('Bob', 2), c: reg('Chloé', 3) };
      bottle(1);
      voteAs(t.b, 1, { skill: 'charcle:chloé' });
      call('POST', '/api/admin/remove', { key: 'chloé' }, tAdmin);
      const v = S().votes.find(x => x.voterKey === 'bob');
      expect(v.charcleTarget).toBe(null);
      expect(S().members.bob.charclagesUsed).toBe(0);
      expect(LHVC.Scoring.bottleBreakdown(S(), 2).charclageRate).toBe(0);
    });
    it('les boucliers posés sur sa bouteille (supprimée) ne sont pas perdus pour rien', () => {
      const a = reg('Alice', 1); reg('Bob', 2);
      bottle(1); voteAs(a, 1, { skill: 'shield:2' });
      expect(S().members.alice.shieldsUsed).toBe(2);
      call('POST', '/api/admin/remove', { key: 'alice' }, tAdmin);
      expect(S().votes).toHaveLength(0);
    });
  });

  describe('v2.4 › Réseau & application', () => {
    it('la détection d’adresse ne plante pas si le système refuse (Android)', () => {
      const os = require('os'), orig = os.networkInterfaces;
      os.networkInterfaces = () => { throw new Error('EACCES'); };
      try {
        expect(net.lanInterfaces()).toHaveLength(0);
        expect(net.pickHost({ publicHost: '' })).toBe('localhost');
      } finally { os.networkInterfaces = orig; }
    });
    it('point d’accès Android reconnu et préféré à la box', () => {
      const list = [{ ip: '192.168.1.20', name: 'wlan0' }, { ip: '192.168.43.1', name: 'ap0' }];
      expect(net.pickHost({ publicHost: '' }, list)).toBe('192.168.43.1');
    });
    it('le manifeste de l’application est servi', () => {
      expect(resolveStatic('/x', '/public/manifest.webmanifest').type).toBe('application/manifest+json');
    });
  });
};
