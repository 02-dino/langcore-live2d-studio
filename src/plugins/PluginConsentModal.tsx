import React from 'react';
import { ExternalLink, ShieldAlert, X } from 'lucide-react';
import { useI18n } from '../i18n/translations';
import { resolveLocalizedText, type LoadedSandboxPlugin } from '../packages/packageProtocol';
import { EXTENSION_HUB_COPY } from '../packages/packageI18n';

interface PluginConsentModalProps {
  plugin: LoadedSandboxPlugin | null;
  onApprove: (plugin: LoadedSandboxPlugin) => void;
  onCancel: () => void;
}

export const PluginConsentModal: React.FC<PluginConsentModalProps> = ({
  plugin,
  onApprove,
  onCancel,
}) => {
  const { locale } = useI18n();
  if (!plugin) return null;
  const copy = EXTENSION_HUB_COPY[locale];
  const displayName = resolveLocalizedText(plugin.name, plugin.names, locale);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={copy.consentTitle}
    >
      <div
        className="w-full max-w-[440px] rounded-[22px] p-5 flex flex-col gap-3.5"
        style={{
          background: 'var(--md-sys-color-surface-container-lowest)',
          border: '1px solid var(--md-sys-color-outline-variant)',
          boxShadow: 'var(--hig-shadow-lg)',
          color: 'var(--md-sys-color-on-surface)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
              style={{
                background: 'var(--md-sys-color-primary-container)',
                color: 'var(--md-sys-color-on-primary-container)',
              }}
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-[14.5px] font-semibold truncate">{copy.consentTitle}</h3>
              <p className="text-[11.5px] truncate" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                {displayName} · {plugin.repoSpec}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={copy.close}
            className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p
          className="text-[12px] leading-relaxed rounded-[12px] px-3 py-2.5"
          style={{
            background: 'var(--md-sys-color-surface-container-high)',
            color: 'var(--md-sys-color-on-surface-variant)',
          }}
        >
          {copy.consentWarning}
        </p>

        <div className="flex flex-col gap-1.5">
          <div className="text-[12px] font-semibold">
            {plugin.permissions.length > 0 ? copy.consentPermissions : copy.consentNoPermissions}
          </div>
          {plugin.permissions.length > 0 && (
            <ul className="flex flex-col gap-1 text-[11.5px] pl-1">
              {plugin.permissions.map((perm) => (
                <li
                  key={perm}
                  className="flex items-start gap-2"
                  style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
                >
                  <span
                    className="font-mono text-[10px] px-1.5 py-0.5 rounded-md shrink-0 mt-0.5"
                    style={{
                      background: 'var(--md-sys-color-surface-container)',
                      color: 'var(--md-sys-color-primary)',
                    }}
                  >
                    {perm}
                  </span>
                  <span>{copy.permissions[perm]}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <a
          href={plugin.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[11.5px] font-medium hover:underline w-fit"
          style={{ color: 'var(--md-sys-color-primary)' }}
        >
          <span>
            {copy.viewSource}: {plugin.entryPath}
          </span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="md3-interactive h-9 px-4 rounded-full text-[12px] font-medium cursor-pointer"
            style={{
              background: 'var(--md-sys-color-surface-container)',
              color: 'var(--md-sys-color-on-surface)',
            }}
          >
            {copy.consentCancel}
          </button>
          <button
            type="button"
            onClick={() => onApprove(plugin)}
            className="md3-interactive h-9 px-4 rounded-full text-[12px] font-semibold cursor-pointer"
            style={{
              background: 'var(--md-sys-color-primary)',
              color: 'var(--md-sys-color-on-primary)',
            }}
          >
            {copy.consentConfirm}
          </button>
        </div>
      </div>
    </div>
  );
};
