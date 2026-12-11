import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Copy, X } from 'lucide-react';
import yoloester114 from '../../docs/workshop/yoloester114.jpg';
import zhu12588768 from '../../docs/workshop/zhu12588768.jpg';
import bei351009016 from '../../docs/workshop/bei351009016.jpg';
import bv1gnczzsenb from '../../docs/workshop/bv1gnczzsenb.jpg';
import bv19ucezeecp from '../../docs/workshop/bv19ucezeecp.jpg';
import bv1jechzqejp from '../../docs/workshop/bv1jechzqejp.jpg';
import bv193cpzleaz from '../../docs/workshop/bv193cpzleaz.jpg';
import bv1hmcjzdeyg from '../../docs/workshop/bv1hmcjzdeyg.jpg';
import bv1z7chzpee9 from '../../docs/workshop/bv1z7chzpee9.jpg';
import molinzzjSunconure from '../../docs/workshop/molinzzj-sunconure.jpg';
import { useI18n, type Locale } from '../i18n/translations';
import { copyWorkshopPrompt } from '../workshop/antigravityPrompt';
import { AntigravityCopiedDialog } from './AntigravityCopiedDialog';
import { BILIBILI_URL, X_POST_URL } from './BrandLinkWithGuide';

const WORKSHOP_URL = 'https://github.com/Misakago/langcore-live2d-studio/discussions/49';

type Copy = {
  title: string;
  hint: string;
  submit: string;
  biliComment: string;
  xComment: string;
  all: string;
  close: string;
  copyPrompt: string;
};

const COPY: Record<Locale, Copy> = {
  'zh-CN': {
    title: '创意工坊',
    hint: '用这个仓库做出的角色',
    submit: '投稿：把视频或图片发到 B 站或 X，在评论区 @ 作者',
    biliComment: 'B站评论区',
    xComment: 'X 评论区',
    all: '讨论帖里的全部作品',
    close: '收起',
    copyPrompt: '复制 Prompt 到 Antigravity',
  },
  'zh-TW': {
    title: '創意工坊',
    hint: '用這個倉庫做出的角色',
    submit: '投稿：把影片或圖片發到 B 站或 X，在留言區 @ 作者',
    biliComment: 'B站留言區',
    xComment: 'X 留言區',
    all: '討論串裡的全部作品',
    close: '收起',
    copyPrompt: '複製 Prompt 到 Antigravity',
  },
  en: {
    title: 'Workshop',
    hint: 'Characters made with this repo',
    submit: 'Post a video or image on Bilibili or X, and @ the author in the comments',
    biliComment: 'Bilibili comments',
    xComment: 'X comments',
    all: 'Every work in the thread',
    close: 'Close',
    copyPrompt: 'Copy prompt for Antigravity',
  },
  ja: {
    title: '工房',
    hint: 'このリポジトリで作られたキャラクター',
    submit: '動画か画像を Bilibili か X に投稿し、コメントで作者を @',
    biliComment: 'Bilibili のコメント',
    xComment: 'X のコメント',
    all: 'スレッドの全作品',
    close: '閉じる',
    copyPrompt: 'Antigravity 用プロンプトをコピー',
  },
  ko: {
    title: '공방',
    hint: '이 저장소로 만든 캐릭터',
    submit: '영상이나 이미지를 빌리빌리 또는 X에 올리고, 댓글에서 작성자를 @',
    biliComment: '빌리빌리 댓글',
    xComment: 'X 댓글',
    all: '스레드의 전체 작품',
    close: '닫기',
    copyPrompt: 'Antigravity용 프롬프트 복사',
  },
};

type Piece = {
  src: string;
  href: string;
  author: string;
  title: Record<Locale, string>;
};

const PIECES: Piece[] = [
  {
    src: yoloester114,
    href: 'https://x.com/YoloEster114/status/2130903344223048012',
    author: '@YoloEster114',
    title: {
      'zh-CN': '唐奶蛙',
      'zh-TW': '唐奶蛙',
      en: 'Tang Naiwa',
      ja: '唐奶蛙',
      ko: '탕나이와',
    },
  },
  {
    src: zhu12588768,
    href: 'https://x.com/zhu12588768/status/2130926710745079858',
    author: '@zhu12588768',
    title: {
      'zh-CN': '一张设定图',
      'zh-TW': '一張設定圖',
      en: 'One-sheet rig',
      ja: '一枚絵リグ',
      ko: '한 장 리그',
    },
  },
  {
    src: bei351009016,
    href: 'https://x.com/bei351009016/status/2130868098966380893',
    author: '@bei351009016',
    title: {
      'zh-CN': '本地 Qwen',
      'zh-TW': '本地 Qwen',
      en: 'Local Qwen',
      ja: 'ローカル Qwen',
      ko: '로컬 Qwen',
    },
  },
  {
    src: bv1gnczzsenb,
    href: 'https://www.bilibili.com/video/BV1GNCzzsEnb/',
    author: 'BV1GNCzzsEnb',
    title: {
      'zh-CN': '制作过程',
      'zh-TW': '製作過程',
      en: 'Walkthrough',
      ja: '制作過程',
      ko: '제작 과정',
    },
  },
  {
    src: bv19ucezeecp,
    href: 'https://www.bilibili.com/video/BV19UCEzeEcp/',
    author: '银河系第三旋臂交通委',
    title: {
      'zh-CN': '直出大肥鱼',
      'zh-TW': '直出大肥魚',
      en: 'Dafeiyu rig',
      ja: '大肥魚',
      ko: '다페이위',
    },
  },
  {
    src: bv1jechzqejp,
    href: 'https://www.bilibili.com/video/BV1JECHzQEjp/',
    author: 'Viderkiher1124',
    title: {
      'zh-CN': '双子座',
      'zh-TW': '雙子座',
      en: 'Gemini',
      ja: 'ふたご座',
      ko: '쌍둥이자리',
    },
  },
  {
    src: bv193cpzleaz,
    href: 'https://www.bilibili.com/video/BV193CpzLEaZ/',
    author: '刀鸽',
    title: {
      'zh-CN': '诗音 Sion',
      'zh-TW': '詩音 Sion',
      en: 'Sion (42-part)',
      ja: '詩音 Sion',
      ko: '시온 Sion',
    },
  },
  {
    src: bv1z7chzpee9,
    href: 'https://www.bilibili.com/video/BV1z7CHzpEe9/',
    author: '梦凛Estrella',
    title: {
      'zh-CN': '星月魔女',
      'zh-TW': '星月魔女',
      en: 'Starlight Witch',
      ja: '星月魔女',
      ko: '별달 마녀',
    },
  },
  {
    src: bv1hmcjzdeyg,
    href: 'https://www.bilibili.com/video/BV1HMCJzDEyG/',
    author: '奶茶味的香草',
    title: {
      'zh-CN': '大肥鱼 WebGL2',
      'zh-TW': '大肥魚 WebGL2',
      en: 'Dafeiyu WebGL2',
      ja: '大肥魚 WebGL2',
      ko: '다페이위 WebGL2',
    },
  },
  {
    src: molinzzjSunconure,
    href: 'https://github.com/Molinzzj/langcore-live2d-studio',
    author: '@Molinzzj',
    title: {
      'zh-CN': '小太阳 2K',
      'zh-TW': '小太陽 2K',
      en: 'Sun Conure 2K',
      ja: 'サンコニュア 2K',
      ko: '썬코뉴어 2K',
    },
  },
];

interface WorkshopShelfProps {
  placement: 'desktop' | 'mobile';
  onOpenChange?: (open: boolean) => void;
}

export const WorkshopShelf: React.FC<WorkshopShelfProps> = ({ placement, onOpenChange }) => {
  const { locale } = useI18n();
  const copy = COPY[locale];
  const [open, setOpen] = useState(false);
  const [promptOpen, setPromptOpen] = useState(false);
  const pillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  const copyPrompt = async (): Promise<void> => {
    const ok = await copyWorkshopPrompt(locale);
    if (!ok) return;
    setPromptOpen(true);
  };

  useLayoutEffect(() => {
    if (placement !== 'desktop' || open) return;
    const el = pillRef.current;
    if (!el) return;
    const write = () => {
      document.documentElement.style.setProperty(
        '--workshop-pill-right',
        `${Math.ceil(el.getBoundingClientRect().right)}px`,
      );
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(el);
    window.addEventListener('resize', write);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', write);
    };
  }, [placement, open, locale, copy.hint, copy.title]);

  const mobileBottom = 'calc(max(10px, env(safe-area-inset-bottom)) + 124px)';

  if (!open) {
    return (
      <div
        ref={pillRef}
        data-tour="workshop"
        className={placement === 'desktop' ? 'pointer-events-auto fixed bottom-4 left-3 z-40' : 'pointer-events-auto fixed left-2.5 z-40'}
        style={placement === 'mobile' ? { bottom: mobileBottom } : undefined}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={false}
          aria-label={`${copy.title}. ${copy.hint}`}
          className={`md3-interactive rounded-full flex items-center cursor-pointer max-w-[calc(100vw-20px)] ${
            placement === 'mobile' ? 'h-11 pl-1 pr-3.5 gap-2' : 'h-12 pl-1.5 pr-4 gap-2.5'
          }`}
          style={{
            background: 'var(--md-sys-color-primary)',
            color: 'var(--md-sys-color-on-primary)',
            boxShadow: '0 10px 28px color-mix(in srgb, var(--md-sys-color-primary) 42%, transparent)',
          }}
        >
          <span className="flex items-center shrink-0">
            {PIECES.slice(-6).map((piece, index) => (
              <img
                key={piece.href}
                src={piece.src}
                alt=""
                className={`rounded-full object-cover ${placement === 'mobile' ? 'w-7 h-7' : 'w-8 h-8'}`}
                style={{
                  marginLeft: index === 0 ? 0 : placement === 'mobile' ? -8 : -10,
                  boxShadow: '0 0 0 2px var(--md-sys-color-primary)',
                }}
                draggable={false}
              />
            ))}
          </span>
          <span className="text-left leading-tight min-w-0">
            <span className="block text-[13px] font-semibold tracking-[-0.01em] truncate">{copy.title}</span>
            {placement === 'desktop' && (
              <span className="block text-[10.5px] font-medium opacity-80 truncate">{copy.hint}</span>
            )}
          </span>
        </button>
      </div>
    );
  }

  return (
    <>
    <section
      data-tour="workshop"
      aria-label={copy.title}
      className={`pointer-events-auto fixed z-40 hig-material-elevated rounded-[20px] p-3 flex flex-col gap-2.5 ${
        placement === 'desktop'
          ? 'bottom-4 left-[288px] w-[min(640px,calc(100vw-620px))]'
          : 'left-2.5 right-2.5'
      }`}
      style={{
        ...(placement === 'mobile' ? { bottom: mobileBottom, maxHeight: 'min(68dvh, 520px)' } : {}),
        border: '1px solid var(--md-sys-color-primary)',
      }}
    >
      <div className="flex items-start justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold leading-tight" style={{ color: 'var(--md-sys-color-on-surface)' }}>
            {copy.title}
          </h2>
          <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            {copy.hint}
          </p>
          <p className="text-[11px] mt-1 leading-snug" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            {copy.submit}
          </p>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <a
              href={BILIBILI_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11.5px] font-medium underline-offset-2 hover:underline"
              style={{ color: 'var(--md-sys-color-primary)' }}
            >
              {copy.biliComment}
            </a>
            <a
              href={X_POST_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11.5px] font-medium underline-offset-2 hover:underline"
              style={{ color: 'var(--md-sys-color-primary)' }}
            >
              {copy.xComment}
            </a>
          </span>
          <button
            type="button"
            onClick={() => void copyPrompt()}
            className="md3-interactive mt-2 h-8 px-3 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              background: 'var(--md-sys-color-primary)',
              color: 'var(--md-sys-color-on-primary)',
            }}
          >
            <Copy className="w-3.5 h-3.5" />
            {copy.copyPrompt}
          </button>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={copy.close}
          className="md3-interactive w-7 h-7 rounded-full flex items-center justify-center cursor-pointer shrink-0 hover:bg-black/5 dark:hover:bg-white/10"
          style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div
        className={`grid gap-2 overflow-y-auto min-h-0 content-start items-start ${
          placement === 'desktop' ? 'grid-cols-5' : 'grid-cols-2'
        }`}
      >
        {PIECES.map((piece) => (
          <a
            key={piece.href}
            href={piece.href}
            target="_blank"
            rel="noopener noreferrer"
            className="md3-interactive group min-w-0 self-start rounded-[12px] overflow-hidden flex flex-col"
            style={{ background: 'var(--md-sys-color-surface-container)' }}
          >
            <span className="relative block w-full aspect-[16/9] overflow-hidden shrink-0">
              <img
                src={piece.src}
                alt={piece.title[locale]}
                className="absolute inset-0 w-full h-full object-cover object-center"
                draggable={false}
              />
            </span>
            <span className="block px-1.5 py-1 min-w-0">
              <span className="block text-[11px] font-medium truncate" style={{ color: 'var(--md-sys-color-on-surface)' }}>
                {piece.title[locale]}
              </span>
              <span className="block text-[10px] truncate" style={{ color: 'var(--md-sys-color-primary)' }}>
                {piece.author}
              </span>
            </span>
          </a>
        ))}
      </div>

      <a
        href={WORKSHOP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="shrink-0 text-[11.5px] font-medium underline-offset-2 hover:underline"
        style={{ color: 'var(--md-sys-color-primary)' }}
      >
        {copy.all}
      </a>
    </section>
    <AntigravityCopiedDialog
      variant="workshop"
      open={promptOpen}
      onClose={() => setPromptOpen(false)}
    />
    </>
  );
};
