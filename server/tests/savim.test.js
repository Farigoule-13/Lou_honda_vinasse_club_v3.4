/* Tests du mode SAVIM (serveur sur le téléphone de l'hôte) */
const { isSavim, applyDefaults, SAVIM } = require('../lib/savim');
const net = require('../lib/network');
const { createSettings } = require('../lib/settings');
const { createAuth } = require('../lib/auth');
const { createApi } = require('../lib/api');
const { createTickets } = require('../lib/tickets');
const { resolveStatic } = require('../lib/static');

module.exports = (LHVC) => {
  const { describe, it, expect } = LHVC.Test;

  describe('SAVIM › Activation et réglages', () => {
    it('activé par LHVC_MODE=savim ou --savim', () => {
      expect(isSavim({ LHVC_MODE: 'savim' }, [])).toBe(true);
      expect(isSavim({ LHVC_MODE: 'SAVIM' }, [])).toBe(true);
      expect(isSavim({}, ['node', 'server.js', '--savim'])).toBe(true);
      expect(isSavim({}, ['node', 'server.js'])).toBe(false);
    });
    it('1er démarrage : soirée sans télé et tirage du numéro', () => {
      const st = createSettings(null);
      st.update({ ...st.get(), anonMode: 'manuel', sansTele: false });
      expect(applyDefaults(st, 0)).toBe(true);
      expect(st.get().sansTele).toBe(true);
      expect(st.get().anonMode).toBe(SAVIM.defaults.anonMode);
    });
    it('soirée déjà commencée : on ne touche plus aux réglages de l’animateur', () => {
      const st = createSettings(null);
      st.update({ ...st.get(), sansTele: false });
      expect(applyDefaults(st, 3)).toBe(false);
      expect(st.get().sansTele).toBe(false);
    });
    it('le mode est annoncé aux pages', () => {
      LHVC.State.resetAll();
      const api = createApi({ LHVC, auth: createAuth(null), settings: createSettings(null), tickets: createTickets(null), mode: 'savim' });
      expect(api.handle('GET', '/api/meta').data.mode).toBe('savim');
      const normal = createApi({ LHVC, auth: createAuth(null), settings: createSettings(null), tickets: createTickets(null) });
      expect(normal.handle('GET', '/api/meta').data.mode).toBe('pc');
    });
    it('page de l’hôte servie sur /savim', () => expect(resolveStatic('/x', '/savim').file.endsWith('savim.html')).toBe(true));
  });

  describe('SAVIM › Adresse du partage de connexion (Termux)', () => {
    it('lit la sortie de ifconfig (Android)', () => {
      const txt = 'lo: flags=73<UP>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0\n' +
        'wlan0: flags=4163<UP>  mtu 1500\n        inet 192.168.1.34  netmask 255.255.255.0\n' +
        'ap0: flags=4163<UP>  mtu 1500\n        inet 192.168.92.71  netmask 255.255.255.0\n';
      const l = net.parseIfconfig(txt);
      expect(l.map(i => i.name + '=' + i.ip).join()).toBe('wlan0=192.168.1.34,ap0=192.168.92.71');
      expect(net.pickHost({ publicHost: '' }, l)).toBe('192.168.92.71');
    });
    it('lit la sortie de « ip -4 -o addr »', () => {
      const txt = '1: lo    inet 127.0.0.1/8 scope host lo\n24: swlan0    inet 10.140.27.1/24 brd 10.140.27.255 scope global swlan0\n';
      expect(net.parseIpAddr(txt).map(i => i.name + '=' + i.ip).join()).toBe('swlan0=10.140.27.1');
    });
    it('aucune commande disponible : liste vide, pas de plantage', () => {
      expect(net.fromCommands(() => { throw new Error('ENOENT'); })).toHaveLength(0);
    });
    it('essaie « ip » si ifconfig ne donne rien', () => {
      const run = cmd => (cmd === 'ifconfig' ? '' : '3: ap0    inet 192.168.43.1/24 scope global ap0\n');
      expect(net.fromCommands(run)[0].ip).toBe('192.168.43.1');
    });
  });
};
