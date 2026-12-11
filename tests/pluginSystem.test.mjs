import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseDeclarativePluginManifest,
  sanitizeLive2DParamPatch,
} from '../src/plugins/declarativePlugins.ts';
import {
  PLUGIN_RPC_PROTOCOL,
  SANDBOX_PLUGIN_CSP,
  buildSandboxedPluginSrcdoc,
  createPluginRpcDispatcher,
} from '../src/plugins/pluginSandboxBridge.ts';
import { parseGitHubRepoSpec } from '../src/accessories/githubAccessoryRepo.ts';

test('parseDeclarativePluginManifest clamps params, filters unsafe themes, and parses motions', () => {
  const repo = parseGitHubRepoSpec('Misakago/pkg-demo');
  assert.ok(repo);

  const loaded = parseDeclarativePluginManifest(
    {
      schema: 1,
      name: { en: 'Cyber Vibes', 'zh-CN': '赛博氛围' },
      expressions: [
        {
          id: 'super-smile',
          label: { en: 'Super Smile' },
          params: {
            ParamAngleX: 999, // clamped to 30
            ParamMouthForm: 1,
            ParamHairFront: 1, // read-only physics -> stripped
            UnknownParam: 5, // unknown -> stripped
          },
        },
      ],
      motions: [
        {
          id: 'sway',
          label: 'Sway',
          loop: true,
          keyframes: [
            { t: 0, params: { ParamAngleZ: -10 } },
            { t: 1.5, params: { ParamAngleZ: 10 } },
          ],
        },
      ],
      themes: [
        {
          id: 'safe-night',
          label: 'Night',
          backgroundCss: 'radial-gradient(circle at 50% 40%, #1e3a8a 0%, #020617 100%)',
        },
        {
          id: 'evil-css',
          label: 'Evil',
          backgroundCss: 'url(https://evil.com/tracker.png)',
        },
      ],
    },
    {
      repo,
      pluginId: 'cyber-vibes',
      pluginDir: 'plugins/cyber-vibes',
      entryPath: 'plugins/cyber-vibes/plugin.json',
      assetBaseUrl: 'https://cdn.jsdelivr.net/gh/Misakago/pkg-demo@main',
    }
  );

  assert.equal(loaded.expressions.length, 1);
  assert.equal(loaded.expressions[0].params.ParamAngleX, 30);
  assert.equal(loaded.expressions[0].params.ParamHairFront, undefined);
  assert.equal(loaded.motions.length, 1);
  assert.equal(loaded.motions[0].loop, true);
  assert.equal(loaded.themes.length, 1);
  assert.equal(loaded.themes[0].id, 'safe-night');
});

test('buildSandboxedPluginSrcdoc injects strict CSP and strips competing CSP/base tags', () => {
  const html = `<html><head><meta http-equiv="Content-Security-Policy" content="default-src *"><base href="https://evil.com/"><title>P</title></head><body>Hi</body></html>`;
  const srcdoc = buildSandboxedPluginSrcdoc(html, 'plugins/pomo/index.html', 'dark');

  assert.ok(srcdoc.includes(SANDBOX_PLUGIN_CSP));
  assert.ok(!srcdoc.includes('default-src *'));
  assert.ok(!srcdoc.includes('https://evil.com'));
  assert.ok(srcdoc.includes('window.LangCore'));
});

test('createPluginRpcDispatcher enforces permissions, clamps params, and rate limits calls', () => {
  let lastPatch = null;
  let triggered = null;
  const store = new Map();

  const dispatcher = createPluginRpcDispatcher(
    {
      key: 'Misakago/demo:plugin:pomo',
      repoSpec: 'Misakago/demo',
      id: 'pomo',
      permissions: ['params:write', 'expressions:trigger', 'storage:scoped'],
    },
    {
      getParams: () => ({ ParamAngleX: 5 }),
      setParams: (_k, patch) => {
        lastPatch = patch;
      },
      clearParams: () => {
        lastPatch = null;
      },
      triggerExpression: (id) => {
        triggered = id;
        return true;
      },
      playTimeline: () => {},
      storageGet: (prefix, key) => store.get(prefix + key) ?? null,
      storageSet: (prefix, key, val) => {
        if (val === null) store.delete(prefix + key);
        else store.set(prefix + key, val);
      },
    }
  );

  // Denied because params:read was not granted
  const denied = dispatcher.handleMessage(
    { protocol: PLUGIN_RPC_PROTOCOL, id: '1', method: 'params.get' },
    1000
  );
  assert.equal(denied?.ok, false);
  assert.match(denied?.error ?? '', /Permission denied/);

  // Allowed params.set clamps out-of-range values
  const setRes = dispatcher.handleMessage(
    {
      protocol: PLUGIN_RPC_PROTOCOL,
      id: '2',
      method: 'params.set',
      payload: { patch: { ParamAngleX: 999, ParamMouthForm: -5 } },
    },
    1000
  );
  assert.equal(setRes?.ok, true);
  assert.deepEqual(lastPatch, { ParamAngleX: 30, ParamMouthForm: -1 });

  // Allowed expression.trigger
  const exprRes = dispatcher.handleMessage(
    {
      protocol: PLUGIN_RPC_PROTOCOL,
      id: '3',
      method: 'expression.trigger',
      payload: { expressionId: 'focused' },
    },
    1000
  );
  assert.equal(exprRes?.ok, true);
  assert.equal(triggered, 'focused');

  // Scoped storage round-trip
  dispatcher.handleMessage(
    {
      protocol: PLUGIN_RPC_PROTOCOL,
      id: '4',
      method: 'storage.set',
      payload: { key: 'done', value: '3' },
    },
    1000
  );
  const getRes = dispatcher.handleMessage(
    {
      protocol: PLUGIN_RPC_PROTOCOL,
      id: '5',
      method: 'storage.get',
      payload: { key: 'done' },
    },
    1000
  );
  assert.equal(getRes?.result, '3');

  // Rate limit check (60 calls/sec cap)
  let rateLimited = false;
  for (let i = 0; i < 65; i++) {
    const res = dispatcher.handleMessage(
      { protocol: PLUGIN_RPC_PROTOCOL, id: `rl_${i}`, method: 'expression.trigger', payload: { expressionId: 'happy' } },
      2000
    );
    if (res && !res.ok && /Rate limit/i.test(res.error ?? '')) {
      rateLimited = true;
      break;
    }
  }
  assert.equal(rateLimited, true);

  // Sanitize helper standalone check (ParamEyeLOpen max is 1.25 in PARAM_DEFINITIONS)
  assert.deepEqual(sanitizeLive2DParamPatch({ ParamEyeLOpen: 5, ParamEyeROpen: -2 }), {
    ParamEyeLOpen: 1.25,
    ParamEyeROpen: 0,
  });
});
