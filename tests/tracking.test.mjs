import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import './resolve-ts.mjs';

const HADES = 'https://store.steampowered.com/app/1145360/Hades/';
const STARDEW = 'https://store.steampowered.com/app/413150/';

let effects;
globalThis.window = {
  location: { pathname: '/library/home' },
  addEventListener: () => {},
  removeEventListener: () => {},
  // Just enough React to run one hook
  SP_REACT: {
    useState: () => [window.state ?? null, update => { window.state = typeof update === 'function' ? update(window.state ?? null) : update; }],
    useEffect: effect => { effects.push(effect); }
  }
};
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem: () => {} }, configurable: true });

const { Cache, CACHE } = await import('../src/utils/Cache.ts').then(module => {
  module.Cache.init().destroy();
  return module;
});
const { patchStore } = await import('../src/patches/StorePatch.ts');
const { usePlayerCount } = await import('../src/hooks/usePlayerCount.ts');

const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
const wait = async ms => { mock.timers.tick(ms); await settle(); };
const createHistory = () => {
  const listeners = new Set();
  return {
    listeners,
    listen: listener => { listeners.add(listener); return () => listeners.delete(listener); },
    go: async info => { window.location.pathname = info?.pathname ?? '/'; listeners.forEach(listener => listener(info)); await settle(); }
  };
};
const openStore = (history, url) => { storeUrl = url; return history.go({ pathname: '/steamweb', state: { url } }); };
const getAppId = () => CACHE.loadValue('APP_ID');

let storeUrl, checks;
beforeEach(() => {
  mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  effects = [];
  checks = 0;
  window.state = null;
  window.location.pathname = '/library/home';
  globalThis.decky = {
    findModuleChild: () => undefined,
    fetchNoCors: async () => { checks++; return { text: async () => JSON.stringify([{ url: storeUrl }]) }; }
  };
});
afterEach(() => mock.timers.reset());

test('the store game is found through the main window of new Steam versions', async () => {
  const history = createHistory();
  decky.WindowStore = { GamepadUIMainWindowInstance: { m_history: history } };
  const stop = patchStore();
  await openStore(history, HADES);
  assert.equal(await getAppId(), '1145360');
  await openStore(history, STARDEW);
  assert.equal(await getAppId(), '413150');
  await history.go({ pathname: '/library/home' });
  assert.equal(await getAppId(), '');
  stop();
  assert.equal(history.listeners.size, 0);
});

test('the store game is found in old Steam versions, and when the main window opens late', async () => {
  const oldHistory = createHistory();
  decky.findModuleChild = find => find({ x: { m_history: oldHistory } });
  let stop = patchStore();
  await openStore(oldHistory, HADES);
  assert.equal(await getAppId(), '1145360');
  stop();

  window.location.pathname = '/library/home';
  decky.findModuleChild = () => undefined;
  stop = patchStore();
  const history = createHistory();
  decky.WindowStore = { GamepadUIMainWindowInstance: { m_history: history } };
  await wait(5000);
  await openStore(history, STARDEW);
  assert.equal(await getAppId(), '413150');
  stop();
});

test('clearing the cache keeps the store game', async () => {
  const history = createHistory();
  decky.WindowStore = { GamepadUIMainWindowInstance: { m_history: history } };
  const stop = patchStore();
  await openStore(history, HADES);
  CACHE.clear();
  assert.equal(await getAppId(), null);
  await wait(1500);
  assert.equal(await getAppId(), '1145360');
  stop();
});

test('repeated events cause one check, and unknown events no error', async () => {
  const history = createHistory();
  decky.WindowStore = { GamepadUIMainWindowInstance: { m_history: history } };
  const stop = patchStore();
  for (let i = 0; i < 5; i++) await openStore(history, HADES);
  assert.equal(checks, 1);
  for (const info of [undefined, {}, { location: {}, action: 'POP' }]) await history.go(info);
  stop();
});

const reply = (result, player_count) => ({ text: async () => JSON.stringify({ response: { result, player_count } }) });

test('a slow reply never replaces a newer count', async () => {
  const pending = [];
  decky.fetchNoCors = () => new Promise(resolve => pending.push(resolve));
  usePlayerCount('10', true);
  const stop = effects[0]();
  await wait(30000);
  pending[1](reply(1, 200));
  await settle();
  pending[0](reply(1, 100));
  await settle();
  assert.equal(usePlayerCount('10', true).formatted, '200');
  stop();
});

test('an app without a count is checked again after 5 minutes', async () => {
  let requests = 0;
  decky.fetchNoCors = async () => (++requests === 1 ? reply(42) : reply(1, 50));
  usePlayerCount('10', true);
  const stop = effects[0]();
  await settle();
  assert.equal(usePlayerCount('10', true).status, 'no-data');
  await wait(299000);
  assert.equal(requests, 1);
  await wait(1000);
  assert.equal(usePlayerCount('10', true).formatted, '50');
  await wait(30000);
  assert.equal(requests, 3);
  stop();
});
