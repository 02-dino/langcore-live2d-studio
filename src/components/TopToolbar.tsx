import React from 'react';
import {
  Camera,
  Grid3X3,
  MousePointer2,
  Moon,
  PictureInPicture2,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Video,
  Layers,
} from 'lucide-react';
import { STUDIO_CHARACTERS, type RenderOptions, type StudioCharacter, type TrackingMode } from '../types/live2d';
import { useI18n } from '../i18n/translations';
import { LanguageSwitcher } from './LanguageSwitcher';
import { BrandLinkWithGuide, GitHubLogoIcon, GITHUB_REPO_URL, XLogoIcon, X_POST_URL } from './BrandLinkWithGuide';

interface TopToolbarProps {
  activeCharacterId: StudioCharacter['id'];
  onSelectCharacter: (id: StudioCharacter['id']) => void;
  trackingMode: TrackingMode;
  onChangeMode: (mode: TrackingMode) => void;
  renderOptions: RenderOptions;
  onChangeRenderOptions: (patch: Partial<RenderOptions>) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSnapshot: () => void;
  faceDetected: boolean;
  petBridgeAvailable?: boolean;
  petOpen?: boolean;
  petBusy?: boolean;
  onTogglePet?: () => void;
  miniStageAvailable?: boolean;
  miniStageOpen?: boolean;
  miniStageBusy?: boolean;
  onToggleMiniStage?: () => void;
}

const MODE_ITEMS: Array<{ id: TrackingMode; label: string; icon: React.ReactNode }> = [
  { id: 'cursor', label: '光标跟随', icon: <MousePointer2 className="w-3.5 h-3.5" /> },
  { id: 'demo', label: '演示', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'webcam', label: '面捕', icon: <Video className="w-3.5 h-3.5" /> },
  { id: 'manual', label: '手动', icon: <SlidersHorizontal className="w-3.5 h-3.5" /> },
];

const BG_CYCLE: Array<{ id: RenderOptions['backgroundStyle']; label: string }> = [
  { id: 'studio', label: '网格' },
  { id: 'dark', label: '暗夜' },
  { id: 'transparent', label: '透明' },
  { id: 'chroma', label: '绿幕' },
];

export const TopToolbar: React.FC<TopToolbarProps> = ({
  activeCharacterId,
  onSelectCharacter,
  trackingMode,
  onChangeMode,
  renderOptions,
  onChangeRenderOptions,
  theme,
  onToggleTheme,
  onSnapshot,
  faceDetected,
  petBridgeAvailable = false,
  petOpen = false,
  petBusy = false,
  onTogglePet,
  miniStageAvailable = false,
  miniStageOpen = false,
  miniStageBusy = false,
  onToggleMiniStage,
}) => {
  const { t, getBgLabel, getModeLabel } = useI18n();
  const currentBgIdx = BG_CYCLE.findIndex((b) => b.id === renderOptions.backgroundStyle);
  const nextBg = BG_CYCLE[(currentBgIdx + 1) % BG_CYCLE.length];
  const activeCharMeta = t.charNames[activeCharacterId];

  return (
    <header className="fixed top-3 left-3 right-3 z-30 h-13 px-3 rounded-[18px] hig-material flex items-center justify-between gap-3">
      {/* Left: Minimal Studio Title with blue LangCore link & first-visit guide */}
      <div className="flex items-center min-w-0 pl-1">
        <BrandLinkWithGuide suffix={activeCharMeta.studioTitle.replace(/^LangCore\s*/i, '')} />
      </div>

      {/* Center: Segmented Mode Switcher */}
      <nav
        aria-label="Mode"
        className="flex items-center p-1 rounded-full gap-0.5"
        style={{
          background: 'var(--md-sys-color-surface-container-high)',
          border: '1px solid var(--md-sys-color-outline-variant)',
        }}
      >
        {MODE_ITEMS.map((item) => {
          const active = trackingMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeMode(item.id)}
              className="md3-interactive relative flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer whitespace-nowrap"
              style={{
                background: active ? 'var(--md-sys-color-primary)' : 'transparent',
                color: active
                  ? 'var(--md-sys-color-on-primary)'
                  : 'var(--md-sys-color-on-surface-variant)',
                boxShadow: active ? 'var(--hig-shadow-sm)' : 'none',
              }}
            >
              {item.icon}
              <span>{getModeLabel(item.id)}</span>
              {item.id === 'webcam' && faceDetected && (
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ background: active ? '#6EF24C' : '#238626' }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Right: Stage Actions + Language Switcher */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() =>
            onChangeRenderOptions({ showMeshWireframe: !renderOptions.showMeshWireframe })
          }
          className="md3-interactive flex items-center gap-1.5 h-8.5 px-3 rounded-full text-[12px] font-medium cursor-pointer"
          style={{
            background: renderOptions.showMeshWireframe
              ? 'var(--md-sys-color-secondary-container)'
              : 'var(--md-sys-color-surface-container)',
            color: renderOptions.showMeshWireframe
              ? 'var(--md-sys-color-on-secondary-container)'
              : 'var(--md-sys-color-on-surface-variant)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
          title={t.wireframe}
        >
          <Grid3X3 className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{t.wireframe}</span>
        </button>

        <button
          type="button"
          onClick={() => onChangeRenderOptions({ backgroundStyle: nextBg.id })}
          className="md3-interactive flex items-center gap-1.5 h-8.5 px-3 rounded-full text-[12px] font-medium cursor-pointer"
          style={{
            background: 'var(--md-sys-color-surface-container)',
            color: 'var(--md-sys-color-on-surface-variant)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
          title={t.switchBg}
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden lg:inline">{getBgLabel(renderOptions.backgroundStyle)}</span>
        </button>

        <button
          type="button"
          onClick={onSnapshot}
          className="md3-interactive flex items-center gap-1.5 h-8.5 px-3 rounded-full text-[12px] font-medium cursor-pointer"
          style={{
            background: 'var(--md-sys-color-primary-container)',
            color: 'var(--md-sys-color-on-primary-container)',
          }}
          title={t.snapshot}
        >
          <Camera className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{t.snapshot}</span>
        </button>

        {petBridgeAvailable && onTogglePet ? (
          <button
            type="button"
            disabled={petBusy}
            onClick={onTogglePet}
            className="md3-interactive flex items-center gap-1.5 h-8.5 px-3 rounded-full text-[12px] font-medium cursor-pointer disabled:opacity-60 whitespace-nowrap"
            style={{
              background: petOpen
                ? 'var(--md-sys-color-primary)'
                : 'var(--md-sys-color-secondary-container)',
              color: petOpen
                ? 'var(--md-sys-color-on-primary)'
                : 'var(--md-sys-color-on-secondary-container)',
              boxShadow: petOpen ? 'var(--hig-shadow-sm)' : 'none',
            }}
            title={petOpen ? t.petRecall : t.petMode}
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{petOpen ? t.petRunning : t.petMode}</span>
            {petOpen && (
              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#6EF24C' }} />
            )}
          </button>
        ) : (
          miniStageAvailable &&
          onToggleMiniStage && (
            <button
              type="button"
              disabled={miniStageBusy}
              onClick={onToggleMiniStage}
              className="md3-interactive flex items-center gap-1.5 h-8.5 px-3 rounded-full text-[12px] font-medium cursor-pointer disabled:opacity-60 whitespace-nowrap"
              style={{
                background: miniStageOpen
                  ? 'var(--md-sys-color-primary)'
                  : 'var(--md-sys-color-secondary-container)',
                color: miniStageOpen
                  ? 'var(--md-sys-color-on-primary)'
                  : 'var(--md-sys-color-on-secondary-container)',
                boxShadow: miniStageOpen ? 'var(--hig-shadow-sm)' : 'none',
              }}
              title={miniStageOpen ? t.miniStageRecall : t.miniStageTooltip}
            >
              <PictureInPicture2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {miniStageOpen ? t.miniStageRunning : t.miniStageMode}
              </span>
              {miniStageOpen && (
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: '#6EF24C' }} />
              )}
            </button>
          )
        )}

        <a
          href={GITHUB_REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.githubTooltip}
          title={t.githubTooltip}
          className="md3-interactive w-8.5 h-8.5 rounded-full flex items-center justify-center cursor-pointer"
          style={{
            background: 'var(--md-sys-color-surface-container)',
            color: 'var(--md-sys-color-on-surface)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          <GitHubLogoIcon className="w-4 h-4" />
        </a>

        <a
          href={X_POST_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.xPostTooltip}
          title={t.xPostTooltip}
          className="md3-interactive w-8.5 h-8.5 rounded-full flex items-center justify-center cursor-pointer"
          style={{
            background: 'var(--md-sys-color-surface-container)',
            color: 'var(--md-sys-color-on-surface)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          <XLogoIcon className="w-3.5 h-3.5" />
        </a>

        <LanguageSwitcher />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={t.toggleTheme}
          className="md3-interactive w-8.5 h-8.5 rounded-full flex items-center justify-center cursor-pointer"
          style={{
            background: 'var(--md-sys-color-surface-container)',
            color: 'var(--md-sys-color-on-surface)',
            border: '1px solid var(--md-sys-color-outline-variant)',
          }}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
};
