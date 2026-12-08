/* =========================================================
 * Tests serveur : inscription (3 modes d'anonymat), connexion,
 * confidentialité, correction de vote, lancement automatique,
 * révélation, animateur, fichiers statiques.
 * ========================================================= */
const path = require('path');
const { createAuth } = require('../lib/auth');
const { createApi } = require('../lib/api');
const { createSettings, sanitize, wifiQrText } = require('../lib/settings');
const { createTickets } = require('../lib/tickets');
const { resolveStatic } = require('../lib/static');
const { pickHost } = require('../lib/network');

module.exports = (LHVC) => {
  const { describe, it, beforeEach, expect } = LHVC.Test;
  let auth, api, settings, tickets, clock;

  const fresh = (st = {}) => {
    LHVC.State.resetAll();
    clock = 1_000_000;
    auth = createAuth(null, { now: () => clock });
    settings = createSettings(null);
    settings.update({ anonMode: 'manuel', ...st });
    tickets = createTickets(null);
    api = createApi({ LHVC, auth, settings, tickets, now: () => clock });
  };
  const call = (m, u, body, token) => api.handle(m, u, body, token);
  const reg = (name, num, pin = '1234', x = {}) => call('POST', '/api/register', {
    name, bottleNum: num, pin, color: 'rouge', favColor: 'rouge',
    price: '9,50', degree: '13', shop: 'supermarche', origin: '', location: '', ...x,
  });
  const adminToken = () => call('POST', '/api/admin/login', { pin: LHVC.Config.ADMIN_PIN }).data.token;
  const me = t => call('GET', '/api/me', null, t).data;
  const V = { note: 12, degreeGuess: '13,5', priceGuess: '9' };
  const voteAs = (t, n, x = {}) => call('POST', '/api/vote', { bottleNum: n, ...V, ...x }, t);
  const tvTxt = () => JSON.stringify(call('GET', '/api/tv').data);

  describe('API › Inscription & connexion', () => {
    beforeEach(() => fresh());
    it('inscription → jeton valide + virgule acceptée dans le prix', () => {
      const r = reg('Alice', 1);
      expect(r.data).toBeOk();
      expect(me(r.data.token).me.name).toBe('Alice');
      expect(LHVC.State.get().bottles[1].price).toBe(9.5);
    });
    it('code à 4 chiffres obligatoire', () => expect(reg('Alice', 1, '12').data).toFailWith('4 chiffres'));
    it('code invalide → aucun membre créé', () => {
      reg('Alice', 1, 'abcd');
      expect(Object.keys(LHVC.State.get().members)).toHaveLength(0);
    });
    it('reconnexion avec NOM + code (plus besoin de retenir son numéro)', () => {
      reg('Alice', 1, '4321');
      expect(call('POST', '/api/login', { name: ' alice ', pin: '4321' }).data).toBeOk();
    });
    it('mauvais code refusé', () => {
      reg('Alice', 1, '4321');
      expect(call('POST', '/api/login', { name: 'Alice', pin: '0000' }).data).toFailWith('incorrect');
    });
    it('blocage après 5 erreurs, même avec le bon code', () => {
      reg('Alice', 1, '4321');
      for (let i = 0; i < 5; i++) call('POST', '/api/login', { name: 'Alice', pin: '0000' });
      expect(call('POST', '/api/login', { name: 'Alice', pin: '4321' }).data).toFailWith('Trop');
    });
    it('le blocage se lève après 60 s', () => {
      reg('Alice', 1, '4321');
      for (let i = 0; i < 5; i++) call('POST', '/api/login', { name: 'Alice', pin: '0000' });
      clock += 61_000;
      expect(call('POST', '/api/login', { name: 'Alice', pin: '4321' }).data).toBeOk();
    });
    it('code oublié : l’animateur débloque, le prochain code devient le nouveau', () => {
      const t = reg('Alice', 1, '4321').data.token;
      call('POST', '/api/admin/unlock', { key: 'alice' }, adminToken());
      expect(call('GET', '/api/me', null, t).status).toBe(401);
      const r = call('POST', '/api/login', { name: 'Alice', pin: '9999' }).data;
      expect(r.claimed).toBe(true);
      expect(call('POST', '/api/login', { name: 'Alice', pin: '9999' }).data).toBeOk();
      expect(call('POST', '/api/login', { name: 'Alice', pin: '4321' }).data).toFailWith('incorrect');
    });
    it('sans jeton → 401', () => expect(call('GET', '/api/me').status).toBe(401));
    it('déconnexion invalide le jeton', () => {
      const t = reg('Alice', 1).data.token;
      call('POST', '/api/logout', {}, t);
      expect(call('GET', '/api/me', null, t).status).toBe(401);
    });
    it('les sessions survivent à un redémarrage (même fichier)', () => {
      const fs = require('fs'), os = require('os');
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lhvc-')), 'auth.json');
      const a1 = createAuth(f); const tok = a1.newSession({ role: 'member', memberKey: 'x' });
      const a2 = createAuth(f);
      expect(a2.getSession(tok).memberKey).toBe('x');
    });
  });

  describe('Anonymat › mode tirage (le serveur tire le numéro)', () => {
    beforeEach(() => fresh({ anonMode: 'tirage', tirageMax: 10 }));
    it('un numéro est attribué sans le taper', () => {
      const r = reg('Alice', undefined).data;
      expect(r).toBeOk();
      expect(r.bottleNum).toBeBetween(1, 10);
    });
    it('le numéro envoyé par le téléphone est ignoré', () => {
      for (let i = 0; i < 5; i++) reg(`M${i}`, 99);
      expect(LHVC.State.get().bottles[99]).toBe(undefined);
    });
    it('10 membres → 10 numéros différents entre 1 et 10', () => {
      const nums = Array.from({ length: 10 }, (_, i) => reg(`M${i}`).data.bottleNum).sort((a, b) => a - b);
      expect(nums).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    });
    it('11e membre → numéro 11 (au-delà des sacs prévus)', () => {
      for (let i = 0; i < 10; i++) reg(`M${i}`);
      expect(reg('Onzième').data.bottleNum).toBe(11);
    });
    it('le numéro ne figure que dans la réponse du membre', () => {
      const r = reg('Alice').data;
      expect(me(r.token).me.bottleNum).toBe(r.bottleNum);
      expect(tvTxt().includes('bottleNum')).toBe(false);
    });
  });

  describe('Anonymat › mode tickets (QR imprimés dans l’urne)', () => {
    let list;
    beforeEach(() => {
      fresh({ anonMode: 'tickets' });
      call('POST', '/api/admin/tickets', { count: 4 }, adminToken());
      list = call('GET', '/api/admin/tickets', null, adminToken()).data.list;
    });
    it('4 tickets numérotés 1 à 4 avec des jetons différents', () => {
      expect(list.map(t => t.num)).toEqual([1, 2, 3, 4]);
      expect(new Set(list.map(t => t.token)).size).toBe(4);
    });
    it('inscription avec le ticket → bon numéro', () => {
      expect(reg('Alice', 99, '1234', { ticket: list[2].token }).data.bottleNum).toBe(3);
    });
    it('un ticket ne sert qu’une fois', () => {
      reg('Alice', 0, '1234', { ticket: list[0].token });
      expect(reg('Bob', 0, '1234', { ticket: list[0].token }).data).toFailWith('déjà servi');
    });
    it('sans ticket → refus clair', () => expect(reg('Alice', 1).data).toFailWith('ticket'));
    it('vérification d’un ticket (minuscules acceptées)', () => {
      const r = call('GET', '/api/ticket', { t: list[1].token.toLowerCase() }).data;
      expect(r.num).toBe(2); expect(r.used).toBe(false);
    });
    it('membre supprimé → son ticket redevient utilisable', () => {
      reg('Alice', 0, '1234', { ticket: list[0].token });
      call('POST', '/api/admin/remove', { key: 'alice' }, adminToken());
      expect(reg('Bob', 0, '1234', { ticket: list[0].token }).data).toBeOk();
    });
    it('réimpression refusée une fois la soirée commencée', () => {
      reg('Alice', 0, '1234', { ticket: list[0].token });
      expect(call('POST', '/api/admin/tickets', { count: 4 }, adminToken()).data).toFailWith('Nouvelle soirée');
    });
  });

  describe('API › Vote & confidentialité', () => {
    let tA, tB, tC, tAdmin;
    beforeEach(() => {
      fresh();
      tA = reg('Alice', 1).data.token;
      tB = reg('Bob', 2).data.token;
      tC = reg('Carla', 3).data.token;
      tAdmin = adminToken();
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
    });
    it('note sur 20 acceptée', () => expect(voteAs(tB, 1, { note: 18.5 }).data).toBeOk());
    it('note 21 refusée', () => expect(voteAs(tB, 1, { note: 21 }).data).toFailWith('Note'));
    it('le vote est attribué au jeton, pas au champ voterKey envoyé', () => {
      voteAs(tB, 1, { voterKey: 'carla' });
      expect(LHVC.State.get().votes[0].voterKey).toBe('bob');
    });
    it('bouteille changée entre-temps → refus', () => expect(voteAs(tB, 2).data).toFailWith('changé'));
    it('degré estimé vide → refus', () => expect(voteAs(tB, 1, { degreeGuess: '' }).data).toFailWith('Degré'));
    it('compétence charclage', () => {
      expect(voteAs(tB, 1, { skill: 'charcle:alice' }).data).toBeOk();
      expect(LHVC.State.get().members.bob.charclagesUsed).toBe(1);
    });
    it('compétence bouclier (propriétaire)', () => {
      expect(voteAs(tA, 1, { skill: 'shield:2' }).data).toBeOk();
      expect(me(tA).me.shieldsLeft).toBe(0);
    });
    it('bouclier refusé à un non-propriétaire', () => expect(voteAs(tB, 1, { skill: 'shield:1' }).data).toFailWith('Bouclier'));
    it('isOwner vrai seulement pour le propriétaire', () => {
      expect(me(tA).isOwner).toBe(true);
      expect(me(tB).isOwner).toBe(false);
    });
    it('corriger son vote : annuler puis revoter', () => {
      voteAs(tB, 1, { note: 5 });
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, tB).data).toBeOk();
      expect(me(tB).hasVoted).toBe(false);
      expect(voteAs(tB, 1, { note: 16 }).data).toBeOk();
      expect(me(tB).myVote.note).toBe(16);
    });
    it('trop tard pour corriger une bouteille passée', () => {
      voteAs(tB, 1);
      call('POST', '/api/admin/bottle', { num: 2 }, tAdmin);
      expect(call('POST', '/api/vote/retract', { bottleNum: 1 }, tB).data).toFailWith('Trop tard');
    });
    it('/api/me ne divulgue aucun propriétaire', () => {
      voteAs(tC, 1, { skill: 'charcle:alice' });
      const { myBottle, ...rest } = me(tB);                       // v2.4 : sa PROPRE bouteille est envoyée (pour la corriger), rien d'autre
      const txt = JSON.stringify(rest);
      ['ownerKey', '"bottles"', '"votes"', 'price"', 'labelVotes'].forEach(w => expect(txt.includes(w)).toBe(false));
      expect(Object.keys(myBottle).sort().join()).toBe('bulles,color,degree,editable,lat,locationKey,lon,origin,price,sansAlcool,shop');
    });
    it('/api/tv ne divulgue aucun propriétaire ni numéro de membre', () => {
      voteAs(tB, 1, { skill: 'charcle:alice' });
      const txt = tvTxt();
      ['ownerKey', 'bottleNum', 'charcle', 'shield', '"price"', 'favColor'].forEach(w => expect(txt.includes(w)).toBe(false));
    });
    it('la page animateur ne divulgue pas non plus qui a apporté quoi', () => {
      const txt = JSON.stringify(call('GET', '/api/admin/overview', null, tAdmin).data);
      ['ownerKey', '"bottleNum"', 'charcle', '"price"', 'favColor', 'degreeGuess'].forEach(w => expect(txt.includes(w)).toBe(false));
    });
    it('vote étiquette via API', () => {
      expect(call('POST', '/api/label', { bottleNum: 2 }, tA).data).toBeOk();
      expect(me(tA).hasLabelVoted).toBe(true);
    });
  });

  describe('API › Déroulé : phases et lancement automatique', () => {
    let tokens, tAdmin;
    beforeEach(() => {
      fresh();
      tokens = ['Marius', 'Fanny', 'César'].map((n, i) => reg(n, i + 1).data.token);
      tAdmin = adminToken();
    });
    const phase = () => call('GET', '/api/tv').data.phase;
    const allVote = n => tokens.forEach(t => voteAs(t, n));
    it('accueil → dégustation → pause → fin', () => {
      expect(phase()).toBe('accueil');
      const n1 = call('POST', '/api/admin/next', {}, tAdmin).data.num;
      expect(phase()).toBe('degustation');
      allVote(n1);
      expect(phase()).toBe('pause');
      const n2 = call('POST', '/api/admin/next', {}, tAdmin).data.num; allVote(n2);
      const n3 = call('POST', '/api/admin/next', {}, tAdmin).data.num; allVote(n3);
      expect(new Set([n1, n2, n3]).size).toBe(3);
      expect(phase()).toBe('fin');
      expect(call('POST', '/api/admin/next', {}, tAdmin).data).toFailWith('Toutes');
    });
    it('compteur de votes sur la télé', () => {
      const n = call('POST', '/api/admin/next', {}, tAdmin).data.num;
      voteAs(tokens[0], n);
      const d = call('GET', '/api/tv').data;
      expect(d.voted).toBe(1); expect(d.total).toBe(3);
      expect(d.members.filter(m => m.voted)).toHaveLength(1);
    });
    it('lancement auto 30 s après le dernier vote', () => {
      settings.update({ autoNextSec: 30 });
      const n1 = call('POST', '/api/admin/next', {}, tAdmin).data.num;
      allVote(n1);
      const d = call('GET', '/api/tv').data;
      expect(d.nextAt).toBe(clock + 30_000);
      clock += 29_000; expect(call('GET', '/api/tv').data.currentBottle).toBe(n1);
      clock += 2_000;  expect(call('GET', '/api/tv').data.currentBottle === n1).toBe(false);
      expect(phase()).toBe('degustation');
    });
    it('le compte à rebours s’annule si l’animateur rouvre une autre bouteille', () => {
      settings.update({ autoNextSec: 30 });
      const n1 = call('POST', '/api/admin/next', {}, tAdmin).data.num;
      allVote(n1);
      call('GET', '/api/tv');
      const other = [1, 2, 3].find(n => n !== n1);
      call('POST', '/api/admin/bottle', { num: other }, tAdmin);
      expect(call('GET', '/api/tv').data.nextAt).toBe(null);
    });
    it('quand tout le monde a voté, les votes sont verrouillés', () => {
      const n1 = call('POST', '/api/admin/next', {}, tAdmin).data.num;
      voteAs(tokens[0], n1); voteAs(tokens[1], n1);
      expect(me(tokens[0]).locked).toBe(false);
      voteAs(tokens[2], n1);
      expect(me(tokens[0]).locked).toBe(true);
      expect(call('POST', '/api/vote/retract', { bottleNum: n1 }, tokens[0]).data).toFailWith('verrouillés');
    });
  });

  describe('API › Lancement de la partie & retardataires', () => {
    let tAdmin;
    beforeEach(() => { fresh(); tAdmin = adminToken(); });
    const ov = () => call('GET', '/api/admin/overview', null, tAdmin).data;
    it('lancer la partie demande au moins 2 inscrits', () => {
      reg('Alice', 1);
      expect(call('POST', '/api/admin/start', {}, tAdmin).data).toFailWith('au moins 2');
    });
    it('partie lancée → phase « prêt » sur la télé', () => {
      reg('Alice', 1); reg('Bob', 2);
      expect(call('GET', '/api/tv').data.phase).toBe('accueil');
      expect(call('POST', '/api/admin/start', {}, tAdmin).data).toBeOk();
      expect(call('GET', '/api/tv').data.phase).toBe('pret');
      expect(ov().started).toBe(true);
    });
    it('lancer une bouteille précise : état « en cours », puis « dégustée »', () => {
      const t1 = reg('Alice', 1).data.token, t2 = reg('Bob', 2).data.token;
      call('POST', '/api/admin/start', {}, tAdmin);
      expect(call('POST', '/api/admin/bottle', { num: 2 }, tAdmin).data.num).toBe(2);
      expect(ov().bottles.find(b => b.num === 2).state).toBe('current');
      voteAs(t1, 2); voteAs(t2, 2);
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
      const b = ov().bottles;
      expect(b.find(x => x.num === 2).state).toBe('done');
      expect(b.find(x => x.num === 2).votes).toBe(2);
      expect(b.find(x => x.num === 1).state).toBe('current');
    });
    it('un retardataire s’inscrit en pleine dégustation et vote', () => {
      reg('Alice', 1); reg('Bob', 2);
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
      const tL = reg('Lucas', 3).data.token;
      expect(ov().members.find(m => m.key === 'lucas').late).toBe(true);
      expect(ov().members.find(m => m.key === 'alice').late).toBe(false);
      expect(call('GET', '/api/tv').data.total).toBe(3);
      expect(voteAs(tL, 1).data).toBeOk();
      expect(ov().bottles.find(b => b.num === 3).state).toBe('todo');   // sa bouteille rejoint la liste
    });
    it('inscription refusée après la révélation', () => {
      reg('Alice', 1); reg('Bob', 2);
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      expect(reg('Lucas', 3).data).toFailWith('terminée');
    });
    it('nouvelle soirée → partie non lancée', () => {
      reg('Alice', 1); reg('Bob', 2);
      call('POST', '/api/admin/start', {}, tAdmin);
      call('POST', '/api/admin/reset', { pin: LHVC.Config.ADMIN_PIN }, tAdmin);
      expect(ov().started).toBe(false);
      expect(call('GET', '/api/tv').data.phase).toBe('accueil');
    });
    it('la liste des bouteilles ne dit pas à qui elles appartiennent', () => {
      reg('Alice', 1); reg('Bob', 2);
      const txt = JSON.stringify(ov().bottles);
      ['alice', 'Alice', 'bob', 'owner'].forEach(w => expect(txt.includes(w)).toBe(false));
    });
  });

  describe('Sauvegarde & reprise de partie', () => {
    const fs = require('fs'), os = require('os');
    const { createBackups } = require('../lib/backup');
    let dir, bk, tAdmin, tA, tB;
    const make = () => createApi({ LHVC, auth, settings, tickets, now: () => clock, backups: bk });
    beforeEach(() => {
      fresh();
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lhvc-bk-'));
      bk = createBackups(dir, { now: () => new Date(clock) });
      api = make();
      tAdmin = adminToken();
      tA = reg('Alice', 1).data.token; tB = reg('Bob', 2).data.token;
      call('POST', '/api/admin/start', {}, tAdmin);
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
      voteAs(tB, 1, { note: 17 });
    });
    it('télécharger la sauvegarde : tout y est', () => {
      const d = call('GET', '/api/admin/backup', null, tAdmin).data;
      expect(d.name.startsWith('lhvc_sauvegarde_')).toBe(true);
      ['soiree', 'registry', 'auth', 'tickets', 'runtime', 'settings'].forEach(k => expect(k in d.data).toBe(true));
    });
    it('sauvegardes automatiques écrites sur le disque (lancement forcé)', () => {
      const names = call('GET', '/api/admin/backups', null, tAdmin).data.list.map(f => f.reason);
      expect(names).toContain('lancement');
    });
    it('plantage : on recharge le fichier et la partie reprend, téléphones toujours connectés', () => {
      const file = JSON.parse(JSON.stringify(call('GET', '/api/admin/backup', null, tAdmin).data.data));
      // Catastrophe : tout est effacé (nouvelle soirée par erreur, disque abîmé…)
      call('POST', '/api/admin/reset', { pin: LHVC.Config.ADMIN_PIN }, tAdmin);
      expect(call('GET', '/api/me', null, tA).status).toBe(401);
      const r = call('POST', '/api/admin/restore', { data: file }, tAdmin).data;
      expect(r).toBeOk();
      expect(r.restored.members).toBe(2);
      expect(me(tA).currentBottle).toBe(1);               // la session d'Alice remarche
      expect(me(tB).hasVoted).toBe(true);                 // le vote de Bob est revenu
      expect(voteAs(tA, 1).data).toBeOk();                // et on continue à voter
      expect(call('GET', '/api/tv').data.phase).toBe('pause');
    });
    it('l’animateur reste connecté après une restauration', () => {
      const file = call('GET', '/api/admin/backup', null, tAdmin).data.data;
      call('POST', '/api/admin/restore', { data: file }, tAdmin);
      expect(call('GET', '/api/admin/overview', null, tAdmin).status).toBe(200);
    });
    it('« Nouvelle soirée » par erreur : la sauvegarde « avant-reset » permet de revenir', () => {
      call('POST', '/api/admin/reset', { pin: LHVC.Config.ADMIN_PIN }, tAdmin);
      const f = call('GET', '/api/admin/backups', null, tAdmin).data.list.find(x => x.reason === 'avant-reset');
      expect(f.members).toBe(2);
      expect(call('POST', '/api/admin/restore', { name: f.name }, tAdmin).data).toBeOk();
      expect(Object.keys(LHVC.State.get().members)).toHaveLength(2);
    });
    it('une restauration garde une copie de l’état d’avant', () => {
      const file = call('GET', '/api/admin/backup', null, tAdmin).data.data;
      call('POST', '/api/admin/restore', { data: file }, tAdmin);
      expect(call('GET', '/api/admin/backups', null, tAdmin).data.list.map(f => f.reason)).toContain('avant-restauration');
    });
    it('ancienne sauvegarde v1 acceptée : chacun choisit un nouveau code', () => {
      const v1 = JSON.parse(LHVC.Storage.exportAll());
      call('POST', '/api/admin/reset', { pin: LHVC.Config.ADMIN_PIN }, tAdmin);
      expect(call('POST', '/api/admin/restore', { data: v1 }, tAdmin).data).toBeOk();
      expect(call('POST', '/api/login', { name: 'Alice', pin: '5555' }).data.claimed).toBe(true);
    });
    it('fichier quelconque refusé, rien n’est modifié', () => {
      const before = JSON.stringify(LHVC.State.get());
      expect(call('POST', '/api/admin/restore', { data: { hello: 1 } }, tAdmin).data).toFailWith('pas une sauvegarde');
      expect(JSON.stringify(LHVC.State.get())).toBe(before);
    });
    it('sauvegarde incohérente refusée', () => {
      const f = JSON.parse(JSON.stringify(call('GET', '/api/admin/backup', null, tAdmin).data.data));
      f.soiree.votes.push({ bottleNum: 99, voterKey: 'zorro', note: 3 });
      expect(call('POST', '/api/admin/restore', { data: f }, tAdmin).data).toFailWith('incohérente');
    });
    it('nom de fichier piégé refusé', () =>
      expect(call('POST', '/api/admin/restore', { name: '../auth.json' }, tAdmin).data).toFailWith('introuvable'));
    it('restauration réservée à l’animateur', () =>
      expect(call('POST', '/api/admin/restore', { data: {} }, tA).status).toBe(401));
  });

  describe('Annonces de charclage sur la télé', () => {
    let t, tAdmin;                       // Alice=1 (propriétaire de la n°1), Bob=2, Carla=3, Dédé=4
    beforeEach(() => {
      fresh(); tAdmin = adminToken();
      t = Object.fromEntries(['Alice', 'Bob', 'Carla', 'Dédé'].map((n, i) => [n, reg(n, i + 1).data.token]));
      call('POST', '/api/admin/bottle', { num: 1 }, tAdmin);
    });
    const ann = () => call('GET', '/api/tv').data.annonces;
    const finish = (skills = {}) => ['Alice', 'Bob', 'Carla', 'Dédé'].forEach(n => voteAs(t[n], 1, { skill: skills[n] || '' }));
    it('rien tant que tout le monde n’a pas voté (même un charclage réussi)', () => {
      voteAs(t.Bob, 1, { skill: 'charcle:alice' });
      expect(ann()).toBe(null);
    });
    it('réussi sans bouclier → charcleurs ET charclé', () => {
      finish({ Bob: 'charcle:alice', Carla: 'charcle:alice' });
      const e = ann().events;
      expect(e).toHaveLength(1);
      expect(e[0].type).toBe('reussi');
      expect(e[0].charcleurs).toEqual(['Bob', 'Carla']);
      expect(e[0].charcle).toBe('Alice');
      expect(e[0].malus).toBe(2);
    });
    it('réussi + bouclier qui annule tout → seulement le charcleur, le charclé reste caché', () => {
      finish({ Bob: 'charcle:alice', Alice: 'shield:2' });
      const a = ann(), e = a.events[0];
      expect(e.type).toBe('bloque');
      expect(e.charcleurs).toEqual(['Bob']);
      expect(JSON.stringify(a).includes('Alice')).toBe(false);
    });
    it('réussi + bouclier insuffisant → charcleurs ET charclé, malus restant', () => {
      finish({ Bob: 'charcle:alice', Alice: 'shield:1' });
      const e = ann().events[0];
      expect(e.type).toBe('perce');
      expect(e.charcle).toBe('Alice');
      expect(e.malus).toBe(0.5);
    });
    it('deux charcleurs, deux boucliers → percé (−2 + 1 = −1)', () => {
      finish({ Bob: 'charcle:alice', Carla: 'charcle:alice', Alice: 'shield:2' });
      expect(ann().events[0].type).toBe('perce');
      expect(ann().events[0].malus).toBe(1);
    });
    it('raté → seulement les charcleurs, jamais leur cible', () => {
      finish({ Bob: 'charcle:carla', Dédé: 'charcle:bob' });
      const a = ann(), e = a.events[0];
      expect(e.type).toBe('rate');
      expect(e.charcleurs).toEqual(['Bob', 'Dédé']);
      ['Alice', 'Carla'].forEach(n => expect(JSON.stringify(a).includes(n)).toBe(false));
    });
    it('réussi et raté sur la même bouteille → deux annonces', () => {
      finish({ Bob: 'charcle:alice', Carla: 'charcle:dédé' });
      expect(ann().events.map(e => e.type)).toEqual(['reussi', 'rate']);
    });
    it('bouclier posé sans charclage → aucune annonce (sinon il trahirait le propriétaire)', () => {
      finish({ Alice: 'shield:1' });
      expect(ann()).toBe(null);
    });
    it('l’annonce disparaît quand la bouteille suivante est lancée', () => {
      finish({ Bob: 'charcle:alice' });
      call('POST', '/api/admin/bottle', { num: 2 }, tAdmin);
      expect(ann()).toBe(null);
    });
  });

  describe('Page de test (démo)', () => {
    let tAdmin, tA;
    beforeEach(() => { fresh(); tAdmin = adminToken(); tA = reg('Alice', 1).data.token; reg('Bob', 2); });
    const demo = b => call('POST', '/api/admin/demo', b, tAdmin);
    const preview = () => call('GET', '/api/admin/tv-preview', null, tAdmin).data;
    it('scène inconnue refusée', () => expect(demo({ scene: 'zorro' }).data).toFailWith('inconnue'));
    it('changer la vitesse en cours de route garde le même moment de la partie', () => {
      demo({ scene: 'simulation', speed: 1 });
      const before = call('GET', '/api/admin/demo', null, tAdmin).data.sim;
      expect(call('POST', '/api/admin/demo/speed', { speed: 4 }, tAdmin).data).toBeOk();
      const after = call('GET', '/api/admin/demo', null, tAdmin).data.sim;
      expect(after.speed).toBe(4);
      expect(after.label).toBe(before.label);
      expect(after.total < before.total).toBe(true);
      expect(call('POST', '/api/admin/demo/speed', { speed: 2 }, tA).status).toBe(401);
    });
    it('changer la vitesse sans simulation est refusé', () => {
      call('POST', '/api/admin/demo/stop', {}, tAdmin);
      expect(call('POST', '/api/admin/demo/speed', { speed: 4 }, tAdmin).data).toFailWith('Aucune simulation');
    });
    it('aucune réinitialisation sans code de la vraie partie (le reset sans code ne touche que la démo)', () => {
      expect(call('POST', '/api/admin/test/reset', { mode: 'soiree' }, tAdmin).status).toBe(404);
      expect(call('POST', '/api/admin/reset', { mode: 'soiree' }, tAdmin).data).toFailWith('incorrect');
      demo({ scene: 'reussi' });
      expect(call('POST', '/api/admin/demo/stop', {}, tAdmin).data).toBeOk();
      expect(Object.keys(LHVC.State.get().members)).toHaveLength(2);
    });
    it('démo en aperçu seulement : la vraie télé n’est pas touchée', () => {
      demo({ scene: 'reussi' });
      expect(preview().demo.scene).toBe('reussi');
      expect(preview().annonces.events[0].charcle).toBe('Marius');
      expect(call('GET', '/api/tv').data.demo).toBe(undefined);
      expect(call('GET', '/api/tv').data.phase).toBe('accueil');
    });
    it('démo sur la vraie télé si demandé', () => {
      demo({ scene: 'bloque', onTv: true });
      expect(call('GET', '/api/tv').data.annonces.events[0].type).toBe('bloque');
    });
    it('chaque lancement a un identifiant différent (l’annonce se rejoue)', () => {
      const a = demo({ scene: 'rate' }).data.demo.id; clock += 1000;
      const b = demo({ scene: 'rate' }).data.demo.id;
      expect(a === b).toBe(false);
    });
    it('la démo s’arrête toute seule après la durée choisie', () => {
      demo({ scene: 'tous', onTv: true, seconds: 60 });
      clock += 61_000;
      expect(call('GET', '/api/tv').data.demo).toBe(undefined);
    });
    it('arrêter la démo → retour à la vraie partie', () => {
      demo({ scene: 'fin', onTv: true });
      call('POST', '/api/admin/demo/stop', {}, tAdmin);
      expect(call('GET', '/api/tv').data.phase).toBe('accueil');
      expect(preview().demo).toBe(undefined);
    });
    it('révélation de démo : toutes les diapos avec la fausse soirée', () => {
      const n = call('GET', '/api/admin/demo', null, tAdmin).data.slideCount;
      expect(n).toBe(8);
      demo({ scene: 'revelation', slide: 6 });
      expect(preview().slide.key).toBe('general');
      expect(preview().slide.rows).toHaveLength(8);
    });
    it('la démo ne modifie pas la vraie partie', () => {
      const before = JSON.stringify(LHVC.State.get());
      ['accueil', 'pret', 'vote', 'tous', 'fin', 'reussi', 'perce', 'bloque', 'rate', 'combo', 'trio'].forEach(sc => { demo({ scene: sc }); preview(); });
      demo({ scene: 'revelation', slide: 3 }); preview();
      expect(JSON.stringify(LHVC.State.get())).toBe(before);
      expect(me(tA).me.name).toBe('Alice');
    });
    it('simulation éclair : déroulé complet, lecture et pause', () => {
      const info = () => call('GET', '/api/admin/demo', null, tAdmin).data.sim;
      expect(demo({ scene: 'simulation', speed: 4 }).data).toBeOk();
      expect(preview().phase).toBe('accueil');
      clock += 30_000; const p1 = preview();
      expect(['degustation', 'pause', 'fin'].includes(p1.phase)).toBe(true);
      call('POST', '/api/admin/demo/pause', {}, tAdmin);
      const t = info().t; clock += 60_000;
      expect(info().t).toBe(t);                                // en pause, le temps ne bouge plus
      expect(info().paused).toBe(true);
      call('POST', '/api/admin/demo/pause', { play: true }, tAdmin);
      clock += 10 * 60_000;
      expect(info().done).toBe(true);
      expect(preview().phase).toBe('revelation');
      expect(preview().slideIndex).toBe(preview().slideCount - 1);
    });
    it('simulation : les 4 types d’annonces passent', () => {
      const { simTimeline } = require('../lib/demo');
      const types = simTimeline(LHVC, 4).steps.flatMap(s => s.frame.ann ? s.frame.ann.events.map(e => e.type) : []);
      ['reussi', 'perce', 'bloque', 'rate'].forEach(x => expect(types).toContain(x));
    });
    it('simulation rapide : moins de 2 min en ×4', () => {
      const { simTimeline } = require('../lib/demo');
      expect(simTimeline(LHVC, 4).total).toBeBetween(40, 120);
    });
    it('démo réservée à l’animateur', () => expect(call('POST', '/api/admin/demo', { scene: 'reussi' }, tA).status).toBe(401));
  });

  describe('API › Révélation', () => {
    let tokens, tAdmin;
    beforeEach(() => {
      fresh();
      tokens = ['Marius', 'Fanny', 'César', 'Panisse'].map((n, i) => reg(n, i + 1).data.token);
      tAdmin = adminToken();
      for (let b = 1; b <= 4; b++) {
        call('POST', '/api/admin/bottle', { num: b }, tAdmin);
        tokens.forEach((t, i) => voteAs(t, b, { note: 8 + 2 * i + b }));
      }
    });
    it('pas de diapo avant la révélation', () => {
      const d = call('GET', '/api/tv').data;
      expect(d.slide).toBe(null);
      expect(call('POST', '/api/admin/slide', { delta: 1 }, tAdmin).data).toFailWith('révélation');
    });
    it('révélation → diapo 0, puis navigation bornée', () => {
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      let d = call('GET', '/api/tv').data;
      expect(d.phase).toBe('revelation'); expect(d.slideIndex).toBe(0); expect(d.slide.type).toBe('intro');
      for (let i = 0; i < 20; i++) call('POST', '/api/admin/slide', { delta: 1 }, tAdmin);
      d = call('GET', '/api/tv').data;
      expect(d.slideIndex).toBe(d.slideCount - 1);
      call('POST', '/api/admin/slide', { index: -5 }, tAdmin);
      expect(call('GET', '/api/tv').data.slideIndex).toBe(0);
    });
    it('classement général : 4 bouteilles, rangs 1 à 4, propriétaires révélés', () => {
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      const slides = require('../lib/reveal').buildSlides(LHVC, LHVC.State.get());
      const g = slides.find(s => s.key === 'general');
      expect(g.rows).toHaveLength(4);
      expect(g.rows[0].rank).toBe(1);
      expect(g.rows[0].owner).toBe('Panisse');          // bouteille 4 : meilleures notes
      expect(g.max).toBe(20);
    });
    it('le téléphone connaît son classement après la révélation', () => {
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      const r = me(tokens[3]).myResult;
      expect(r.rank).toBe(1); expect(r.of).toBe(4);
    });
    it('vote refusé après la révélation', () => {
      call('POST', '/api/admin/reveal', { value: true }, tAdmin);
      expect(voteAs(tokens[0], 4).data).toFailWith('révélés');
    });
  });

  describe('API › Animateur', () => {
    beforeEach(() => fresh());
    it('routes animateur refusées sans jeton', () => expect(call('GET', '/api/admin/overview').status).toBe(401));
    it('jeton membre refusé sur route animateur', () => {
      const t = reg('Alice', 1).data.token;
      expect(call('GET', '/api/admin/overview', null, t).status).toBe(401);
    });
    it('mauvais code animateur refusé', () =>
      expect(call('POST', '/api/admin/login', { pin: 'nope' }).data).toFailWith('incorrect'));
    it('nouvelle soirée → sessions membres invalidées', () => {
      const tA = reg('Alice', 1).data.token;
      call('POST', '/api/admin/reset', { pin: LHVC.Config.ADMIN_PIN }, adminToken());
      expect(call('GET', '/api/me', null, tA).status).toBe(401);
    });
    it('réinitialisation refusée sans le bon code', () => {
      reg('Alice', 1);
      expect(call('POST', '/api/admin/reset', { pin: '0000' }, adminToken()).data).toFailWith('incorrect');
      expect(call('POST', '/api/admin/reset', {}, adminToken()).data).toFailWith('incorrect');
      expect(Object.keys(LHVC.State.get().members)).toHaveLength(1);
    });
    it('« recommencer la partie » garde les inscrits, leurs codes et leurs téléphones', () => {
      const t = adminToken();
      const tA = reg('Alice', 1).data.token; reg('Bob', 2);
      call('POST', '/api/admin/bottle', { num: 1 }, t); voteAs(tA, 1);
      expect(call('POST', '/api/admin/reset', { pin: LHVC.Config.ADMIN_PIN, mode: 'partie' }, t).data).toBeOk();
      expect(me(tA).me.name).toBe('Alice');
      expect(LHVC.State.get().votes).toHaveLength(0);
      expect(call('GET', '/api/tv').data.phase).toBe('accueil');
      expect(call('POST', '/api/login', { name: 'Alice', pin: '1234' }).data).toBeOk();
    });
    it('réglages : mode inconnu refusé, valeurs bornées', () => {
      const t = adminToken();
      expect(call('POST', '/api/admin/settings', { anonMode: 'zorro' }, t).data).toFailWith('inconnu');
      call('POST', '/api/admin/settings', { autoNextSec: 9999, tirageMax: 1 }, t);
      expect(settings.get().autoNextSec).toBe(600);
      expect(settings.get().tirageMax).toBe(2);
    });
    it('route inconnue → 404', () => expect(call('GET', '/api/nimporte').status).toBe(404));
  });

  describe('Réseau & QR Wi-Fi', () => {
    it('QR Wi-Fi standard, caractères spéciaux échappés', () =>
      expect(wifiQrText({ wifiSsid: 'Box;Ma', wifiPassword: 'a:b', wifiSecurity: 'WPA' })).toBe('WIFI:T:WPA;S:Box\\;Ma;P:a\\:b;;'));
    it('pas de Wi-Fi configuré → pas de QR', () => expect(wifiQrText({ wifiSsid: '' })).toBe(null));
    it('adresse : le point d’accès Windows est préféré à la box', () =>
      expect(pickHost({ publicHost: '' }, [{ ip: '192.168.1.20' }, { ip: '192.168.137.1' }])).toBe('192.168.137.1'));
    it('adresse : sans point d’accès, la box', () =>
      expect(pickHost({ publicHost: '' }, [{ ip: '172.17.0.1' }, { ip: '192.168.1.20' }])).toBe('192.168.1.20'));
    it('adresse : réglage manuel prioritaire', () =>
      expect(pickHost({ publicHost: '192.168.137.1' }, [{ ip: '192.168.1.20' }])).toBe('192.168.137.1'));
    it('adresse invalide refusée', () => expect(sanitize({ publicHost: 'a b' })).toFailWith('invalide'));
  });

  describe('Serveur › Fichiers statiques', () => {
    const root = path.resolve(__dirname, '..', '..');
    it('/ → page téléphone', () => expect(resolveStatic(root, '/').urlPath).toBe('/public/phone.html'));
    it('/t/<ticket> → page téléphone', () => expect(resolveStatic(root, '/t/ABCD2345').urlPath).toBe('/public/phone.html'));
    it('/test → page de test', () => expect(resolveStatic(root, '/test').urlPath).toBe('/public/test.html'));
    it('/affiche → affiche de l’isoloir', () => expect(resolveStatic(root, '/affiche').urlPath).toBe('/public/affiche.html'));
    it('/tv et /admin', () => {
      expect(resolveStatic(root, '/tv').urlPath).toBe('/public/tv.html');
      expect(resolveStatic(root, '/admin').urlPath).toBe('/public/admin.html');
    });
    it('logo servi', () => expect(resolveStatic(root, '/public/img/logo.jpg').type).toBe('image/jpeg'));
    it('données serveur inaccessibles', () => expect(resolveStatic(root, '/server/data/auth.json')).toBe(null));
    it('remontée de dossier bloquée', () => expect(resolveStatic(root, '/public/../server/data/auth.json')).toBe(null));
    it('js/state.js et js/config.js non servis', () => {
      expect(resolveStatic(root, '/js/state.js')).toBe(null);
      expect(resolveStatic(root, '/js/config.js')).toBe(null);
    });
  });
};
