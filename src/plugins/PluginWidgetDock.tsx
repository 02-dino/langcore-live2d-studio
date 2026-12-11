import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Puzzle, X } from 'lucide-react';
import { useI18n } from '../i18n/translations';
import { resolveLocalizedText, type LoadedSandboxPlugin } from '../packages/packageProtocol';
import { EXTENSION_HUB_COPY } from '../packages/packageI18n';
import {
  PLUGIN_RPC_PROTOCOL,
  buildSandboxedPluginSrcdoc,
  createPluginRpcDispatcher,
  type PluginHostHandlers,
} from './pluginSandboxBridge';

export interface ActiveSandboxPluginInstance {
  plugin: LoadedSandboxPlugin;
  sourceCode: string;
}

interface SandboxPluginFrameProps {
  instance: ActiveSandboxPluginInstance;
  themeMode: 'light' | 'dark';
  handlers: PluginHostHandlers;
  onStop: (pluginKey: string) => void;
}

const SandboxPluginFrame: React.FC<SandboxPluginFrameProps> = ({
  instance,
  themeMode,
  handlers,
  onStop,
}) => {
  const { locale } = useI18n();
  const copy = EXTENSION_HUB_COPY[locale];
  const { plugin, sourceCode } = instance;
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [size, setSize] = useState({ width: plugin.widgetWidth, height: plugin.widgetHeight });

  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const srcdoc = useMemo(
    () => buildSandboxedPluginSrcdoc(sourceCode, plugin.entryPath, themeMode),
    [sourceCode, plugin.entryPath, themeMode]
  );

  useEffect(() => {
    const dispatcher = createPluginRpcDispatcher(plugin, {
      getParams: () => handlersRef.current.getParams(),
      setParams: (k, patch) => handlersRef.current.setParams(k, patch),
      clearParams: (k) => handlersRef.current.clearParams(k),
      triggerExpression: (exprId) => handlersRef.current.triggerExpression(exprId),
      playTimeline: (k, kfs, loop) => handlersRef.current.playTimeline(k, kfs, loop),
      resizeWidget: (_k, width, height) => setSize({ width, height }),
      storageGet: (prefix, key) => {
        try {
          return window.localStorage.getItem(`${prefix}${key}`);
        } catch {
          return null;
        }
      },
      storageSet: (prefix, key, value) => {
        try {
          if (value === null) window.localStorage.removeItem(`${prefix}${key}`);
          else window.localStorage.setItem(`${prefix}${key}`, value);
        } catch {
          // Ignore storage quota errors
        }
      },
    });

    const onMessage = (event: MessageEvent) => {
      const targetWin = iframeRef.current?.contentWindow;
      if (!targetWin || event.source !== targetWin) return;
      const response = dispatcher.handleMessage(event.data);
      if (response) {
        targetWin.postMessage(response, '*');
      }
    };

    window.addEventListener('message', onMessage);

    // Send throttled tick snapshot (10 Hz) only when params:read is granted
    let tickTimer: number | null = null;
    if (plugin.permissions.includes('params:read')) {
      tickTimer = window.setInterval(() => {
        const targetWin = iframeRef.current?.contentWindow;
        if (!targetWin) return;
        targetWin.postMessage(
          {
            protocol: PLUGIN_RPC_PROTOCOL,
            event: 'tick',
            payload: { t: performance.now() / 1000, params: handlersRef.current.getParams() },
          },
          '*'
        );
      }, 100);
    }

    return () => {
      window.removeEventListener('message', onMessage);
      if (tickTimer !== null) window.clearInterval(tickTimer);
      handlersRef.current.clearParams(plugin.key);
    };
  }, [plugin]);

  const displayName = resolveLocalizedText(plugin.name, plugin.names, locale);

  if (plugin.uiMode === 'headless') {
    return (
      <iframe
        ref={iframeRef}
        title={displayName}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={srcdoc}
        className="hidden"
      />
    );
  }

  return (
    <div
      className="pointer-events-auto rounded-[16px] overflow-hidden flex flex-col"
      style={{
        width: minimized ? 220 : size.width,
        background: 'var(--md-sys-color-surface-container-lowest)',
        border: '1px solid var(--md-sys-color-outline-variant)',
        boxShadow: 'var(--hig-shadow-lg)',
      }}
    >
      <div
        className="flex items-center justify-between gap-2 px-2.5 py-1.5 select-none"
        style={{
          background: 'var(--md-sys-color-surface-container)',
          borderBottom: minimized ? 'none' : '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Puzzle className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--md-sys-color-primary)' }} />
          <div className="min-w-0">
            <div className="text-[11.5px] font-semibold truncate" style={{ color: 'var(--md-sys-color-on-surface)' }}>
              {displayName}
            </div>
            <div className="text-[9.5px] truncate" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
              {copy.widgetBadge} · {plugin.repoSpec}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized((v) => !v)}
            aria-label={minimized ? copy.widgetExpand : copy.widgetMinimize}
            className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            {minimized ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onStop(plugin.key)}
            aria-label={copy.widgetStop}
            className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
            style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <iframe
        ref={iframeRef}
        title={displayName}
        sandbox="allow-scripts"
        referrerPolicy="no-referrer"
        srcDoc={srcdoc}
        style={{
          width: '100%',
          height: minimized ? 0 : size.height,
          border: 'none',
          display: minimized ? 'none' : 'block',
          background: 'transparent',
        }}
      />
    </div>
  );
};

interface PluginWidgetDockProps {
  instances: readonly ActiveSandboxPluginInstance[];
  themeMode: 'light' | 'dark';
  isMobile: boolean;
  handlers: PluginHostHandlers;
  onStopPlugin: (pluginKey: string) => void;
}

export const PluginWidgetDock: React.FC<PluginWidgetDockProps> = ({
  instances,
  themeMode,
  isMobile,
  handlers,
  onStopPlugin,
}) => {
  if (instances.length === 0) return null;
  return (
    <div
      className={`pointer-events-none fixed z-40 flex flex-col gap-2.5 ${
        isMobile ? 'left-3 bottom-[78px]' : 'left-[268px] bottom-5'
      }`}
    >
      {instances.map((inst) => (
        <SandboxPluginFrame
          key={inst.plugin.key}
          instance={inst}
          themeMode={themeMode}
          handlers={handlers}
          onStop={onStopPlugin}
        />
      ))}
    </div>
  );
};
