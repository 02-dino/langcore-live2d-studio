import type { ParamId, ParamValues } from '../types/live2d.ts';
import type { AgentKeyframe } from '../types/agentDriver.ts';
import {
  PACKAGE_LIMITS,
  type LoadedSandboxPlugin,
  type PluginPermission,
} from '../packages/packageProtocol.ts';
import { sanitizeLive2DParamPatch } from './declarativePlugins.ts';

export const PLUGIN_RPC_PROTOCOL = 'langcore-plugin-rpc/v1';

export type PluginRpcMethod =
  | 'params.get'
  | 'params.set'
  | 'params.clear'
  | 'expression.trigger'
  | 'timeline.play'
  | 'storage.get'
  | 'storage.set'
  | 'ui.resize';

export interface PluginRpcRequest {
  protocol: typeof PLUGIN_RPC_PROTOCOL;
  id: string;
  method: PluginRpcMethod;
  payload?: unknown;
}

export interface PluginRpcResponse {
  protocol: typeof PLUGIN_RPC_PROTOCOL;
  id: string;
  ok: boolean;
  result?: unknown;
  error?: string;
}

const METHOD_PERMISSION: Record<PluginRpcMethod, PluginPermission | null> = {
  'params.get': 'params:read',
  'params.set': 'params:write',
  'params.clear': 'params:write',
  'expression.trigger': 'expressions:trigger',
  'timeline.play': 'timeline:play',
  'storage.get': 'storage:scoped',
  'storage.set': 'storage:scoped',
  'ui.resize': 'ui:widget',
};

/**
 * Strict Content Security Policy injected into every sandboxed plugin srcdoc.
 * - default-src 'none': blocks XHR, fetch, WebSocket, object, frame, form exfiltration
 * - script-src 'unsafe-inline': allows only the fetched & bundled inline plugin script
 * - style-src 'unsafe-inline': allows plugin styling
 * - img-src data: https://cdn.jsdelivr.net https://raw.githubusercontent.com: allows only safe images
 */
export const SANDBOX_PLUGIN_CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: https://cdn.jsdelivr.net https://raw.githubusercontent.com; font-src data:;";

const SDK_BOOTSTRAP_SCRIPT = `
(function() {
  const PROTOCOL = '${PLUGIN_RPC_PROTOCOL}';
  const pending = new Map();
  const listeners = new Set();
  let seq = 0;

  function call(method, payload) {
    return new Promise((resolve, reject) => {
      const id = 'rpc_' + (++seq) + '_' + Math.random().toString(36).slice(2, 8);
      pending.set(id, { resolve, reject });
      window.parent.postMessage({ protocol: PROTOCOL, id, method, payload }, '*');
    });
  }

  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== 'object' || msg.protocol !== PROTOCOL) return;
    if (msg.id && pending.has(msg.id)) {
      const entry = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.ok) entry.resolve(msg.result);
      else entry.reject(new Error(msg.error || 'RPC error'));
      return;
    }
    if (msg.event === 'tick') {
      for (const fn of listeners) {
        try { fn(msg.payload); } catch {}
      }
    }
  });

  window.LangCore = Object.freeze({
    getParams: () => call('params.get'),
    setParams: (patch) => call('params.set', { patch }),
    clearParams: () => call('params.clear'),
    triggerExpression: (expressionId) => call('expression.trigger', { expressionId }),
    playTimeline: (keyframes, loop) => call('timeline.play', { keyframes, loop: !!loop }),
    resizeWidget: (width, height) => call('ui.resize', { width, height }),
    storage: Object.freeze({
      get: (key) => call('storage.get', { key }),
      set: (key, value) => call('storage.set', { key, value }),
    }),
    onTick: (cb) => {
      if (typeof cb === 'function') listeners.add(cb);
      return () => listeners.delete(cb);
    },
  });
})();
`;

/**
 * Wraps raw plugin HTML or JS into an isolated srcdoc document with strict CSP + window.LangCore SDK.
 * Any user-provided <meta http-equiv="Content-Security-Policy"> or <base> tag is stripped first.
 */
export function buildSandboxedPluginSrcdoc(
  rawSource: string,
  entryPath: string,
  themeMode: 'light' | 'dark' = 'light'
): string {
  if (rawSource.length > PACKAGE_LIMITS.maxSandboxCodeBytes) {
    throw new Error(`Plugin source exceeds ${PACKAGE_LIMITS.maxSandboxCodeBytes} byte limit`);
  }

  const headInject = `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${SANDBOX_PLUGIN_CSP}"><style>:root{color-scheme:${themeMode};}html,body{margin:0;padding:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;}</style><script>${SDK_BOOTSTRAP_SCRIPT}</script>`;

  const isJsOnly = /\.m?js$/i.test(entryPath);
  if (isJsOnly) {
    const safeJs = rawSource.replace(/<\/script/gi, '<\\/script');
    return `<!doctype html><html><head>${headInject}</head><body><script>${safeJs}</script></body></html>`;
  }

  // Strip any competing CSP meta or <base> tags from HTML plugins before injecting our strict CSP first.
  const cleaned = rawSource
    .replace(/<meta[^>]+http-equiv\s*=\s*["']?content-security-policy["']?[^>]*>/gi, '')
    .replace(/<base\b[^>]*>/gi, '');

  if (/<head\b[^>]*>/i.test(cleaned)) {
    return cleaned.replace(/<head\b[^>]*>/i, (m) => `${m}${headInject}`);
  }
  return `<!doctype html><html><head>${headInject}</head><body>${cleaned}</body></html>`;
}

export interface PluginHostHandlers {
  getParams: () => Partial<ParamValues>;
  setParams: (pluginKey: string, patch: Partial<Record<ParamId, number>>) => void;
  clearParams: (pluginKey: string) => void;
  triggerExpression: (expressionId: string) => boolean;
  playTimeline: (pluginKey: string, keyframes: AgentKeyframe[], loop: boolean) => void;
  resizeWidget?: (pluginKey: string, width: number, height: number) => void;
  storageGet?: (storagePrefix: string, key: string) => string | null;
  storageSet?: (storagePrefix: string, key: string, value: string | null) => void;
}

export interface PluginRpcDispatcher {
  handleMessage: (data: unknown, nowMs?: number) => PluginRpcResponse | null;
}

/** Creates a permission-enforced, rate-limited JSON-RPC dispatcher for one approved sandbox plugin. */
export function createPluginRpcDispatcher(
  plugin: Pick<LoadedSandboxPlugin, 'key' | 'repoSpec' | 'id' | 'permissions'>,
  handlers: PluginHostHandlers
): PluginRpcDispatcher {
  const granted = new Set<PluginPermission>(plugin.permissions);
  const storagePrefix = `langcore:plugin:${plugin.repoSpec}:${plugin.id}:`;
  let windowStartMs = 0;
  let callsInWindow = 0;

  return {
    handleMessage(data: unknown, nowMs = Date.now()): PluginRpcResponse | null {
      if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
      const req = data as Partial<PluginRpcRequest>;
      if (req.protocol !== PLUGIN_RPC_PROTOCOL) return null;
      const id = typeof req.id === 'string' ? req.id.slice(0, 64) : '';
      const method = req.method as PluginRpcMethod;
      if (!id || !(method in METHOD_PERMISSION)) {
        return { protocol: PLUGIN_RPC_PROTOCOL, id: id || 'unknown', ok: false, error: 'Unknown RPC method' };
      }

      // Rate limit per second
      if (nowMs - windowStartMs >= 1000) {
        windowStartMs = nowMs;
        callsInWindow = 0;
      }
      callsInWindow += 1;
      if (callsInWindow > PACKAGE_LIMITS.maxRpcCallsPerSec) {
        return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: false, error: 'Rate limit exceeded' };
      }

      const requiredPerm = METHOD_PERMISSION[method];
      if (requiredPerm && !granted.has(requiredPerm)) {
        return {
          protocol: PLUGIN_RPC_PROTOCOL,
          id,
          ok: false,
          error: `Permission denied: requires "${requiredPerm}"`,
        };
      }

      const payload =
        typeof req.payload === 'object' && req.payload !== null && !Array.isArray(req.payload)
          ? (req.payload as Record<string, unknown>)
          : {};

      try {
        switch (method) {
          case 'params.get':
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: true, result: handlers.getParams() };
          case 'params.set': {
            const patch = sanitizeLive2DParamPatch(payload.patch);
            handlers.setParams(plugin.key, patch);
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: true, result: patch };
          }
          case 'params.clear':
            handlers.clearParams(plugin.key);
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: true, result: true };
          case 'expression.trigger': {
            const exprId = typeof payload.expressionId === 'string' ? payload.expressionId.trim().slice(0, 64) : '';
            if (!exprId) throw new Error('Missing expressionId');
            const applied = handlers.triggerExpression(exprId);
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: applied, result: applied, error: applied ? undefined : 'Unknown expression' };
          }
          case 'timeline.play': {
            const rawKfs = Array.isArray(payload.keyframes) ? payload.keyframes : [];
            const kfs: AgentKeyframe[] = [];
            for (const entry of rawKfs) {
              if (kfs.length >= PACKAGE_LIMITS.maxMotionKeyframes) break;
              if (typeof entry !== 'object' || entry === null) continue;
              const rec = entry as Record<string, unknown>;
              if (typeof rec.t !== 'number' || !Number.isFinite(rec.t) || rec.t < 0 || rec.t > PACKAGE_LIMITS.maxMotionDurationSec) continue;
              const params = sanitizeLive2DParamPatch(rec.params);
              if (Object.keys(params).length === 0) continue;
              const ease = rec.ease === 'linear' || rec.ease === 'easeIn' || rec.ease === 'easeOut' ? rec.ease : 'easeInOut';
              kfs.push({ t: rec.t, params, ease });
            }
            if (kfs.length === 0) throw new Error('No valid keyframes');
            handlers.playTimeline(plugin.key, kfs, payload.loop === true);
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: true, result: { count: kfs.length } };
          }
          case 'ui.resize': {
            const w = typeof payload.width === 'number' && Number.isFinite(payload.width)
              ? Math.max(160, Math.min(PACKAGE_LIMITS.maxWidgetWidth, Math.round(payload.width)))
              : 280;
            const h = typeof payload.height === 'number' && Number.isFinite(payload.height)
              ? Math.max(80, Math.min(PACKAGE_LIMITS.maxWidgetHeight, Math.round(payload.height)))
              : 180;
            handlers.resizeWidget?.(plugin.key, w, h);
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: true, result: { width: w, height: h } };
          }
          case 'storage.get': {
            const key = typeof payload.key === 'string' ? payload.key.trim().slice(0, 64) : '';
            if (!key) throw new Error('Missing storage key');
            const val = handlers.storageGet ? handlers.storageGet(storagePrefix, key) : null;
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: true, result: val };
          }
          case 'storage.set': {
            const key = typeof payload.key === 'string' ? payload.key.trim().slice(0, 64) : '';
            if (!key) throw new Error('Missing storage key');
            const val = payload.value === null || payload.value === undefined ? null : String(payload.value);
            if (val && val.length > PACKAGE_LIMITS.maxPluginStorageBytes) {
              throw new Error('Storage value exceeds 64 KB cap');
            }
            handlers.storageSet?.(storagePrefix, key, val);
            return { protocol: PLUGIN_RPC_PROTOCOL, id, ok: true, result: true };
          }
        }
      } catch (err) {
        return {
          protocol: PLUGIN_RPC_PROTOCOL,
          id,
          ok: false,
          error: err instanceof Error ? err.message : 'Plugin RPC failed',
        };
      }
    },
  };
}
