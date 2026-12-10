import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type {
  Live2DPartMeta,
  ParamGroupId,
  ParamId,
  RenderOptions,
  StudioCharacter,
  TrackingMode,
} from '../types/live2d';

export type Locale = 'zh-CN' | 'zh-TW' | 'en' | 'ja' | 'ko';

export interface LocaleMeta {
  id: Locale;
  nativeName: string;
  shortCode: string;
  htmlLang: string;
}

export const LOCALES: LocaleMeta[] = [
  { id: 'zh-CN', nativeName: '简体中文', shortCode: '简', htmlLang: 'zh-CN' },
  { id: 'zh-TW', nativeName: '繁體中文', shortCode: '繁', htmlLang: 'zh-TW' },
  { id: 'en', nativeName: 'English', shortCode: 'EN', htmlLang: 'en' },
  { id: 'ja', nativeName: '日本語', shortCode: '日', htmlLang: 'ja' },
  { id: 'ko', nativeName: '한국어', shortCode: '한', htmlLang: 'ko' },
];

const STORAGE_KEY = 'live2d-studio-locale';

export function detectInitialLocale(): Locale {
  if (typeof window === 'undefined') return 'zh-CN';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY) as Locale | null;
    if (saved && LOCALES.some((l) => l.id === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  const nav = (navigator.language || 'zh-CN').toLowerCase();
  if (nav.startsWith('zh-tw') || nav.startsWith('zh-hk') || nav.startsWith('zh-hant')) return 'zh-TW';
  if (nav.startsWith('zh')) return 'zh-CN';
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('ko')) return 'ko';
  return 'en';
}

export interface TranslationDict {
  // Modes
  trackingMode: string;
  modeCursor: string;
  modeCursorShort: string;
  modeDemo: string;
  modeWebcam: string;
  modeManual: string;
  // Top bar & tools
  wireframe: string;
  snapshot: string;
  toggleTheme: string;
  switchLanguage: string;
  bgStudio: string;
  bgDark: string;
  bgTransparent: string;
  bgChroma: string;
  switchBg: string;
  recenter: string;
  zoomIn: string;
  zoomOut: string;
  mobileToolbar: string;
  // Expressions & vowels
  expressions: string;
  expressionsTitle: string;
  vowels: string;
  vowelsAiueo: string;
  vowelRest: string;
  // Tracking
  tracking: string;
  liveTracking: string;
  cameraOff: string;
  cameraOffShort: string;
  startingCamera: string;
  startTracking: string;
  startFrontTracking: string;
  stopTracking: string;
  captured: string;
  waitingFace: string;
  privacy: string;
  privacyLandmarksOnly: string;
  calibrate: string;
  mirror: string;
  audioLipSync: string;
  sensitivity: string;
  landmarks: string;
  smoothing: string;
  headGain: string;
  exprGain: string;
  // Inspector tabs & labels
  controlPanel: string;
  closePanel: string;
  tabParams: string;
  tabParts: string;
  tabPhysics: string;
  doubleClickReset: string;
  sliderPhysicsTip: string;
  sliderResetTip: string;
  reset: string;
  exportJson: string;
  exportRigJson: string;
  layersCount: string;
  filterAll: string;
  filterFace: string;
  filterHair: string;
  filterBody: string;
  filterAccessory: string;
  // Physics
  physicsEngine: string;
  autoBreath: string;
  autoBlink: string;
  ledGlow: string;
  hairStiffness: string;
  hairDamping: string;
  eyeJelly: string;
  clothIntensity: string;
  earBounce: string;
  breathSpeed: string;
  blinkInterval: string;
  maskBadge: string;
  // Loading / errors / toasts
  loadingModel: string;
  loadFailed: string;
  cameraUnsupported: string;
  toastTrackingOn: string;
  toastCameraFailed: string;
  toastTrackingOff: string;
  toastCalibrated: string;
  toastAudioOn: string;
  toastAudioOff: string;
  toastMicDenied: string;
  toastParamsReset: string;
  toastSnapshotSaved: string;
  toastExported: string;
  toastViewReset: string;
  // First-visit brand guide
  guideTitle: string;
  guideDesc: string;
  guideCta: string;
  guideDismiss: string;
  xPostLabel: string;
  xPostTooltip: string;
  githubTooltip: string;
  previewLayer: string;
  previewBackdrop: string;
  downloadPng: string;
  fitView: string;
  // Desktop Pet mode
  petMode: string;
  petRunning: string;
  petStageTitle: string;
  petStageDesc: string;
  petRecall: string;
  petShow: string;
  petHide: string;
  petLock: string;
  petUnlock: string;
  petResetSize: string;
  petSwitchChar: string;
  petResizeHint: string;
  petTrackingActive: string;
  petLockedBadge: string;
  petHiddenBadge: string;
  toastPetOpened: string;
  toastPetClosed: string;
  toastPetFailed: string;
  toastPetElectronMissing: string;
  // Web Document PiP Mini Stage
  miniStageMode: string;
  miniStageRunning: string;
  miniStageTooltip: string;
  miniStageStageTitle: string;
  miniStageStageDesc: string;
  miniStageLimitNote: string;
  miniStageRecall: string;
  miniStageBgTheme: string;
  miniStageBgDark: string;
  miniStageBgChroma: string;
  miniStageResetView: string;
  toastMiniStageOpened: string;
  toastMiniStageClosed: string;
  toastMiniStageFailed: string;
  // Param groups
  paramGroups: Record<ParamGroupId, string>;
  // Expressions
  exprNames: Record<string, string>;
  // Characters
  charNames: Record<StudioCharacter['id'], { name: string; studioTitle: string }>;
  // Params
  paramLabels: Record<ParamId, string>;
}

const ZH_CN: TranslationDict = {
  trackingMode: '追踪模式',
  modeCursor: '光标跟随',
  modeCursorShort: '跟随',
  modeDemo: '演示',
  modeWebcam: '面捕',
  modeManual: '手动',
  wireframe: '线框',
  snapshot: '快照',
  toggleTheme: '切换明暗主题',
  switchLanguage: '切换语言',
  bgStudio: '网格',
  bgDark: '暗夜',
  bgTransparent: '透明',
  bgChroma: '绿幕',
  switchBg: '切换背景',
  recenter: '居中',
  zoomIn: '放大画布',
  zoomOut: '缩小画布',
  mobileToolbar: '移动端工具栏',
  expressions: '表情',
  expressionsTitle: '表情与口型',
  vowels: '口型',
  vowelsAiueo: '口型 (AIUEO)',
  vowelRest: '闭',
  tracking: '面捕',
  liveTracking: '实时面捕',
  cameraOff: '未开启摄像头',
  cameraOffShort: '未开启',
  startingCamera: '正在启动...',
  startTracking: '开启面捕',
  startFrontTracking: '开启前置面捕',
  stopTracking: '停止面捕',
  captured: '已捕捉',
  waitingFace: '等待人脸',
  privacy: '隐私',
  privacyLandmarksOnly: '仅捕捉点',
  calibrate: '校准',
  mirror: '镜像',
  audioLipSync: '音捕',
  sensitivity: '灵敏度',
  landmarks: '点云',
  smoothing: '平滑度',
  headGain: '头部增益',
  exprGain: '表情增益',
  controlPanel: '控制面板',
  closePanel: '收起面板',
  tabParams: '参数',
  tabParts: '图层',
  tabPhysics: '物理',
  doubleClickReset: '双击滑块重置单项',
  sliderPhysicsTip: '物理引擎实时解算输出',
  sliderResetTip: '双击重置为默认值',
  reset: '重置',
  exportJson: '导出',
  exportRigJson: '导出 rig.json',
  layersCount: '图层',
  filterAll: '全部',
  filterFace: '面部',
  filterHair: '头发',
  filterBody: '身体',
  filterAccessory: '配饰',
  physicsEngine: '物理引擎',
  autoBreath: '自然呼吸',
  autoBlink: '自动眨眼',
  ledGlow: '霓虹脉动',
  hairStiffness: '发丝弹性',
  hairDamping: '阻尼系数',
  eyeJelly: '果冻眼',
  clothIntensity: '布料裙摆',
  earBounce: '头饰弹性',
  breathSpeed: '呼吸速率',
  blinkInterval: '眨眼间隔',
  maskBadge: '蒙版',
  loadingModel: '正在加载模型...',
  loadFailed: '模型加载失败',
  cameraUnsupported: '当前浏览器环境不支持摄像头访问（需要 HTTPS 或 localhost）',
  toastTrackingOn: '面捕已开启',
  toastCameraFailed: '摄像头启动失败',
  toastTrackingOff: '已关闭面捕',
  toastCalibrated: '已校准',
  toastAudioOn: '音频口型已开启',
  toastAudioOff: '已关闭音频口型',
  toastMicDenied: '无法访问麦克风',
  toastParamsReset: '参数已重置',
  toastSnapshotSaved: '快照已保存',
  toastExported: '已导出 rig.json',
  toastViewReset: '视角已居中',
  guideTitle: '探索 LangCore 语核',
  guideDesc: '了解语核酱背后的 AI 生态与产品',
  guideCta: '去看看',
  guideDismiss: '关闭引导',
  xPostLabel: '推文',
  xPostTooltip: '前往 X (Twitter) 查看讨论',
  githubTooltip: '查看 GitHub 开源仓库',
  previewLayer: '放大预览图层',
  previewBackdrop: '切换底色',
  downloadPng: '下载 PNG',
  fitView: '适配',
  petMode: '桌宠',
  petRunning: '桌宠运行中',
  petStageTitle: '桌宠正在桌面运行',
  petStageDesc: '左侧面捕、表情、语音和右侧参数面板仍可实时遥控桌宠，主画布已暂停以节省显卡占用。',
  petRecall: '召回主舞台',
  petShow: '显示桌宠',
  petHide: '隐藏桌宠',
  petLock: '锁定鼠标穿透',
  petUnlock: '解锁穿透',
  petResetSize: '重置位置与大小',
  petSwitchChar: '切换角色',
  petResizeHint: '拖动等比调整大小（也可滚轮缩放）',
  petTrackingActive: '桌宠端面捕中',
  petLockedBadge: '已锁定穿透',
  petHiddenBadge: '已隐藏',
  toastPetOpened: '桌宠已弹出到桌面',
  toastPetClosed: '桌宠已召回主舞台',
  toastPetFailed: '桌宠启动失败',
  toastPetElectronMissing: '未检测到本地 Electron 运行时，请先执行 npm install',
  miniStageMode: '置顶小窗',
  miniStageRunning: '小窗运行中',
  miniStageTooltip: '弹出浏览器置顶小窗（Chrome/Edge Document PiP，带系统标题栏且不透明）',
  miniStageStageTitle: '置顶小窗正在运行',
  miniStageStageDesc: '主画布已暂停渲染以节省显卡占用，左侧表情、面捕、语音和右侧参数面板仍可实时同步控制小窗。',
  miniStageLimitNote: '浏览器置顶小窗带系统标题栏、矩形不透明，不支持鼠标穿透或预设屏幕坐标；关闭当前标签页会同时关闭小窗。',
  miniStageRecall: '召回主舞台',
  miniStageBgTheme: '随主题',
  miniStageBgDark: '暗夜',
  miniStageBgChroma: '绿幕',
  miniStageResetView: '居中视角（双击画布）',
  toastMiniStageOpened: '置顶小窗已弹出',
  toastMiniStageClosed: '置顶小窗已召回主舞台',
  toastMiniStageFailed: '无法打开置顶小窗',
  paramGroups: {
    head: '头部',
    eyes: '眼部',
    mouth: '口部',
    brows: '眉毛',
    body: '身体',
    physics: '物理输出',
  },
  exprNames: {
    default: '默认',
    happy: '开心',
    focused: '专注',
    amused: '俏皮眨眼',
    sleepy: '困倦',
    shy: '鼓腮害羞',
    surprised: '星芒惊喜',
    smug: '得意坏笑',
  },
  charNames: {
    langcore: { name: '语核酱', studioTitle: '语核酱 Studio' },
  },
  paramLabels: {
    ParamAngleX: '左右转 (X)',
    ParamAngleY: '上下抬 (Y)',
    ParamAngleZ: '倾斜 (Z)',
    ParamEyeLOpen: '左眼开合',
    ParamEyeROpen: '右眼开合',
    ParamEyeLSmile: '左眼微笑',
    ParamEyeRSmile: '右眼微笑',
    ParamEyeBallX: '视线水平',
    ParamEyeBallY: '视线垂直',
    ParamEyeStarry: '星星眼',
    ParamBrowLY: '左眉上下',
    ParamBrowRY: '右眉上下',
    ParamBrowLAngle: '左眉角度',
    ParamBrowRAngle: '右眉角度',
    ParamBrowLForm: '左眉弯曲',
    ParamBrowRForm: '右眉弯曲',
    ParamMouthOpenY: '张口幅度',
    ParamMouthForm: '微笑 / 嘟嘴',
    ParamMouthFunnel: '圆唇 (O)',
    ParamMouthPucker: '撅嘴 (U)',
    ParamMouthX: '嘴角歪斜',
    ParamCheek: '脸颊泛红',
    ParamCheekPuff: '脸颊鼓腮',
    ParamBodyAngleX: '身体左右',
    ParamBodyAngleY: '身体前后',
    ParamBodyAngleZ: '身体侧倾',
    ParamBreath: '呼吸起伏',
    ParamArmL: '左臂摆动',
    ParamArmR: '右臂摆动',
    ParamHairFront: '刘海摆动',
    ParamHairSide1: '侧发中段',
    ParamHairSide2: '侧发尾段',
    ParamHairBack1: '后发中段',
    ParamHairBack2: '后发尾段',
    ParamAhoge: '呆毛弹性',
    ParamCatEarBounce: '头饰弹跳',
    ParamCatEarGlow: '高光脉冲',
    ParamEyeJellyX: '果冻眼 X',
    ParamEyeJellyY: '果冻眼 Y',
    ParamLashWiggle: '睫毛微颤',
    ParamSkirtSway: '裙摆物理',
    ParamRibbonSway: '飘带物理',
  },
};

const ZH_TW: TranslationDict = {
  trackingMode: '追蹤模式',
  modeCursor: '游標跟隨',
  modeCursorShort: '跟隨',
  modeDemo: '展示',
  modeWebcam: '面捕',
  modeManual: '手動',
  wireframe: '線框',
  snapshot: '快照',
  toggleTheme: '切換明暗主題',
  switchLanguage: '切換語言',
  bgStudio: '網格',
  bgDark: '暗夜',
  bgTransparent: '透明',
  bgChroma: '綠幕',
  switchBg: '切換背景',
  recenter: '置中',
  zoomIn: '放大畫布',
  zoomOut: '縮小畫布',
  mobileToolbar: '行動版工具列',
  expressions: '表情',
  expressionsTitle: '表情與口型',
  vowels: '口型',
  vowelsAiueo: '口型 (AIUEO)',
  vowelRest: '閉',
  tracking: '面捕',
  liveTracking: '即時面捕',
  cameraOff: '未開啟攝影機',
  cameraOffShort: '未開啟',
  startingCamera: '啟動中...',
  startTracking: '開啟面捕',
  startFrontTracking: '開啟前置面捕',
  stopTracking: '停止面捕',
  captured: '已捕捉',
  waitingFace: '等待人臉',
  privacy: '隱私',
  privacyLandmarksOnly: '僅捕捉點',
  calibrate: '校準',
  mirror: '鏡像',
  audioLipSync: '音捕',
  sensitivity: '靈敏度',
  landmarks: '點雲',
  smoothing: '平滑度',
  headGain: '頭部增益',
  exprGain: '表情增益',
  controlPanel: '控制面板',
  closePanel: '收合面板',
  tabParams: '參數',
  tabParts: '圖層',
  tabPhysics: '物理',
  doubleClickReset: '連點滑桿重設單項',
  sliderPhysicsTip: '物理引擎即時輸出',
  sliderResetTip: '按兩下重設為預設值',
  reset: '重設',
  exportJson: '匯出',
  exportRigJson: '匯出 rig.json',
  layersCount: '圖層',
  filterAll: '全部',
  filterFace: '臉部',
  filterHair: '頭髮',
  filterBody: '身體',
  filterAccessory: '配飾',
  physicsEngine: '物理引擎',
  autoBreath: '自然呼吸',
  autoBlink: '自動眨眼',
  ledGlow: '霓虹脈動',
  hairStiffness: '髮絲彈性',
  hairDamping: '阻尼係數',
  eyeJelly: '果凍眼',
  clothIntensity: '布料裙襬',
  earBounce: '頭飾彈性',
  breathSpeed: '呼吸速率',
  blinkInterval: '眨眼間隔',
  maskBadge: '遮罩',
  loadingModel: '正在載入模型...',
  loadFailed: '模型載入失敗',
  cameraUnsupported: '目前的瀏覽器環境不支援存取攝影機（需要 HTTPS 或 localhost）',
  toastTrackingOn: '面捕已開啟',
  toastCameraFailed: '攝影機啟動失敗',
  toastTrackingOff: '已關閉面捕',
  toastCalibrated: '已校準',
  toastAudioOn: '音訊口型已開啟',
  toastAudioOff: '已關閉音訊口型',
  toastMicDenied: '無法存取麥克風',
  toastParamsReset: '參數已重設',
  toastSnapshotSaved: '快照已儲存',
  toastExported: '已匯出 rig.json',
  toastViewReset: '視角已置中',
  guideTitle: '探索 LangCore 語核',
  guideDesc: '了解語核醬背後的 AI 生態與產品',
  guideCta: '去看看',
  guideDismiss: '關閉引導',
  xPostLabel: '貼文',
  xPostTooltip: '前往 X (Twitter) 查看討論',
  githubTooltip: '查看 GitHub 開源倉庫',
  previewLayer: '放大預覽圖層',
  previewBackdrop: '切換底色',
  downloadPng: '下載 PNG',
  fitView: '適配',
  petMode: '桌寵',
  petRunning: '桌寵執行中',
  petStageTitle: '桌寵正在桌面執行',
  petStageDesc: '左側表情、面捕、語音與右側參數面板仍可即時遙控桌寵，主畫布已暫停以節省顯示卡資源。',
  petRecall: '召回主舞台',
  petShow: '顯示桌寵',
  petHide: '隱藏桌寵',
  petLock: '鎖定滑鼠穿透',
  petUnlock: '解鎖穿透',
  petResetSize: '重設位置與大小',
  petSwitchChar: '切換角色',
  petResizeHint: '拖曳等比縮放（亦支援滾輪縮放）',
  petTrackingActive: '桌寵端面捕中',
  petLockedBadge: '已鎖定穿透',
  petHiddenBadge: '已隱藏',
  toastPetOpened: '桌寵已彈出至桌面',
  toastPetClosed: '桌寵已召回主舞台',
  toastPetFailed: '桌寵啟動失敗',
  toastPetElectronMissing: '未偵測到本機 Electron 執行環境，請先執行 npm install',
  miniStageMode: '置頂小窗',
  miniStageRunning: '小窗執行中',
  miniStageTooltip: '彈出瀏覽器置頂小窗（Chrome/Edge Document PiP，含系統標題列且不透明）',
  miniStageStageTitle: '置頂小窗正在執行',
  miniStageStageDesc: '主畫布已暫停算圖以節省顯示卡資源，左側表情、面捕、語音與右側參數面板仍可即時同步控制小窗。',
  miniStageLimitNote: '瀏覽器置頂小窗帶有系統標題列、矩形不透明，不支援滑鼠穿透或指定螢幕座標；關閉目前分頁將同時關閉小窗。',
  miniStageRecall: '召回主舞台',
  miniStageBgTheme: '隨主題',
  miniStageBgDark: '暗夜',
  miniStageBgChroma: '綠幕',
  miniStageResetView: '置中視角（連點畫布）',
  toastMiniStageOpened: '置頂小窗已彈出',
  toastMiniStageClosed: '置頂小窗已召回主舞台',
  toastMiniStageFailed: '無法開啟置頂小窗',
  paramGroups: {
    head: '頭部',
    eyes: '眼部',
    mouth: '口部',
    brows: '眉毛',
    body: '身體',
    physics: '物理輸出',
  },
  exprNames: {
    default: '預設',
    happy: '開心',
    focused: '專注',
    amused: '俏皮眨眼',
    sleepy: '睏倦',
    shy: '鼓腮害羞',
    surprised: '星芒驚喜',
    smug: '得意壞笑',
  },
  charNames: {
    langcore: { name: '語核醬', studioTitle: '語核醬 Studio' },
  },
  paramLabels: {
    ParamAngleX: '左右轉 (X)',
    ParamAngleY: '上下抬 (Y)',
    ParamAngleZ: '傾斜 (Z)',
    ParamEyeLOpen: '左眼開合',
    ParamEyeROpen: '右眼開合',
    ParamEyeLSmile: '左眼微笑',
    ParamEyeRSmile: '右眼微笑',
    ParamEyeBallX: '視線水平',
    ParamEyeBallY: '視線垂直',
    ParamEyeStarry: '星星眼',
    ParamBrowLY: '左眉上下',
    ParamBrowRY: '右眉上下',
    ParamBrowLAngle: '左眉角度',
    ParamBrowRAngle: '右眉角度',
    ParamBrowLForm: '左眉彎曲',
    ParamBrowRForm: '右眉彎曲',
    ParamMouthOpenY: '張口幅度',
    ParamMouthForm: '微笑 / 嘟嘴',
    ParamMouthFunnel: '圓唇 (O)',
    ParamMouthPucker: '撅嘴 (U)',
    ParamMouthX: '嘴角歪斜',
    ParamCheek: '臉頰泛紅',
    ParamCheekPuff: '臉頰鼓腮',
    ParamBodyAngleX: '身體左右',
    ParamBodyAngleY: '身體前後',
    ParamBodyAngleZ: '身體側傾',
    ParamBreath: '呼吸起伏',
    ParamArmL: '左臂擺動',
    ParamArmR: '右臂擺動',
    ParamHairFront: '瀏海擺動',
    ParamHairSide1: '側髮中段',
    ParamHairSide2: '側髮尾段',
    ParamHairBack1: '後髮中段',
    ParamHairBack2: '後髮尾段',
    ParamAhoge: '呆毛彈性',
    ParamCatEarBounce: '頭飾彈跳',
    ParamCatEarGlow: '高光脈衝',
    ParamEyeJellyX: '果凍眼 X',
    ParamEyeJellyY: '果凍眼 Y',
    ParamLashWiggle: '睫毛微顫',
    ParamSkirtSway: '裙襬物理',
    ParamRibbonSway: '飄帶物理',
  },
};

const EN: TranslationDict = {
  trackingMode: 'Tracking mode',
  modeCursor: 'Follow',
  modeCursorShort: 'Follow',
  modeDemo: 'Demo',
  modeWebcam: 'Track',
  modeManual: 'Manual',
  wireframe: 'Mesh',
  snapshot: 'Snap',
  toggleTheme: 'Toggle theme',
  switchLanguage: 'Language',
  bgStudio: 'Grid',
  bgDark: 'Dark',
  bgTransparent: 'Alpha',
  bgChroma: 'Green',
  switchBg: 'Background',
  recenter: 'Reset',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  mobileToolbar: 'Mobile toolbar',
  expressions: 'Expressions',
  expressionsTitle: 'Expressions & Lips',
  vowels: 'Vowels',
  vowelsAiueo: 'Vowels (AIUEO)',
  vowelRest: 'Rest',
  tracking: 'Face Track',
  liveTracking: 'Live Tracking',
  cameraOff: 'Camera off',
  cameraOffShort: 'Off',
  startingCamera: 'Starting...',
  startTracking: 'Start Tracking',
  startFrontTracking: 'Start Front Camera',
  stopTracking: 'Stop Tracking',
  captured: 'Locked',
  waitingFace: 'No Face',
  privacy: 'Privacy',
  privacyLandmarksOnly: 'Mesh Only',
  calibrate: 'Zero',
  mirror: 'Mirror',
  audioLipSync: 'Audio',
  sensitivity: 'Sensitivity',
  landmarks: 'Points',
  smoothing: 'Smoothing',
  headGain: 'Head Gain',
  exprGain: 'Expr Gain',
  controlPanel: 'Control panel',
  closePanel: 'Close panel',
  tabParams: 'Params',
  tabParts: 'Layers',
  tabPhysics: 'Physics',
  doubleClickReset: 'Double-click slider to reset',
  sliderPhysicsTip: 'Live physics engine output',
  sliderResetTip: 'Double-click to reset to default',
  reset: 'Reset',
  exportJson: 'Export',
  exportRigJson: 'Export rig.json',
  layersCount: 'Layers',
  filterAll: 'All',
  filterFace: 'Face',
  filterHair: 'Hair',
  filterBody: 'Body',
  filterAccessory: 'Acc',
  physicsEngine: 'Physics',
  autoBreath: 'Breathing',
  autoBlink: 'Auto Blink',
  ledGlow: 'Glow Pulse',
  hairStiffness: 'Hair Spring',
  hairDamping: 'Damping',
  eyeJelly: 'Eye Jelly',
  clothIntensity: 'Cloth Sway',
  earBounce: 'Acc Bounce',
  breathSpeed: 'Breath Rate',
  blinkInterval: 'Blink Interval',
  maskBadge: 'Mask',
  loadingModel: 'Loading model...',
  loadFailed: 'Failed to load model',
  cameraUnsupported: 'Camera access is unavailable in this browser context. Use HTTPS or localhost.',
  toastTrackingOn: 'Face tracking active',
  toastCameraFailed: 'Camera failed to start',
  toastTrackingOff: 'Tracking stopped',
  toastCalibrated: 'Calibrated',
  toastAudioOn: 'Audio lip-sync on',
  toastAudioOff: 'Audio lip-sync off',
  toastMicDenied: 'Microphone unavailable',
  toastParamsReset: 'Parameters reset',
  toastSnapshotSaved: 'Snapshot saved',
  toastExported: 'Exported rig.json',
  toastViewReset: 'View recentered',
  guideTitle: 'Discover LangCore',
  guideDesc: 'Explore the AI ecosystem behind her',
  guideCta: 'Visit',
  guideDismiss: 'Dismiss',
  xPostLabel: 'X Post',
  xPostTooltip: 'View post on X (Twitter)',
  githubTooltip: 'View GitHub Repository',
  previewLayer: 'Inspect Layer',
  previewBackdrop: 'Backdrop',
  downloadPng: 'Download PNG',
  fitView: 'Fit',
  petMode: 'Desktop Pet',
  petRunning: 'Pet Active',
  petStageTitle: 'Desktop Pet Is Running',
  petStageDesc: 'Studio rendering is paused to save GPU. Expressions, tracking, speech, and sliders still control the floating pet live.',
  petRecall: 'Recall to Studio',
  petShow: 'Show Pet',
  petHide: 'Hide Pet',
  petLock: 'Lock Click-Through',
  petUnlock: 'Unlock Passthrough',
  petResetSize: 'Reset Size & Position',
  petSwitchChar: 'Switch Character',
  petResizeHint: 'Drag to resize proportionally (or scroll wheel)',
  petTrackingActive: 'Pet Face Tracking Active',
  petLockedBadge: 'Click-Through Locked',
  petHiddenBadge: 'Hidden',
  toastPetOpened: 'Desktop Pet launched',
  toastPetClosed: 'Desktop Pet recalled to Studio',
  toastPetFailed: 'Failed to launch Desktop Pet',
  toastPetElectronMissing: 'Local Electron runtime not found. Please run npm install.',
  miniStageMode: 'Mini Stage',
  miniStageRunning: 'Mini Active',
  miniStageTooltip: 'Pop out an always-on-top Mini Stage (Chrome/Edge Document PiP with standard opaque window frame)',
  miniStageStageTitle: 'Mini Stage Is Running',
  miniStageStageDesc: 'Main stage rendering is paused to save GPU. Expressions, face tracking, speech, and sliders still sync to the Mini Stage live.',
  miniStageLimitNote: 'Browser PiP windows use a standard opaque title bar and do not support click-through or preset screen coordinates. Closing this tab will also close the Mini Stage.',
  miniStageRecall: 'Recall to Studio',
  miniStageBgTheme: 'Theme',
  miniStageBgDark: 'Dark',
  miniStageBgChroma: 'Chroma',
  miniStageResetView: 'Recenter view (double-click)',
  toastMiniStageOpened: 'Mini Stage opened',
  toastMiniStageClosed: 'Mini Stage recalled to Studio',
  toastMiniStageFailed: 'Failed to open Mini Stage',
  paramGroups: {
    head: 'Head',
    eyes: 'Eyes',
    mouth: 'Mouth',
    brows: 'Brows',
    body: 'Body',
    physics: 'Physics Output',
  },
  exprNames: {
    default: 'Neutral',
    happy: 'Happy',
    focused: 'Focused',
    amused: 'Wink',
    sleepy: 'Sleepy',
    shy: 'Shy Pout',
    surprised: 'Starry',
    smug: 'Smug',
  },
  charNames: {
    langcore: { name: 'LangCore', studioTitle: 'LangCore Studio' },
  },
  paramLabels: {
    ParamAngleX: 'Head Yaw (X)',
    ParamAngleY: 'Head Pitch (Y)',
    ParamAngleZ: 'Head Roll (Z)',
    ParamEyeLOpen: 'Left Eye Open',
    ParamEyeROpen: 'Right Eye Open',
    ParamEyeLSmile: 'Left Eye Smile',
    ParamEyeRSmile: 'Right Eye Smile',
    ParamEyeBallX: 'Gaze X',
    ParamEyeBallY: 'Gaze Y',
    ParamEyeStarry: 'Starry Eyes',
    ParamBrowLY: 'Left Brow Y',
    ParamBrowRY: 'Right Brow Y',
    ParamBrowLAngle: 'Left Brow Angle',
    ParamBrowRAngle: 'Right Brow Angle',
    ParamBrowLForm: 'Left Brow Form',
    ParamBrowRForm: 'Right Brow Form',
    ParamMouthOpenY: 'Mouth Open',
    ParamMouthForm: 'Smile / Pout',
    ParamMouthFunnel: 'Funnel (O)',
    ParamMouthPucker: 'Pucker (U)',
    ParamMouthX: 'Mouth Shift X',
    ParamCheek: 'Cheek Blush',
    ParamCheekPuff: 'Cheek Puff',
    ParamBodyAngleX: 'Body Yaw',
    ParamBodyAngleY: 'Body Pitch',
    ParamBodyAngleZ: 'Body Roll',
    ParamBreath: 'Breathing',
    ParamArmL: 'Left Arm',
    ParamArmR: 'Right Arm',
    ParamHairFront: 'Bangs Sway',
    ParamHairSide1: 'Side Hair Mid',
    ParamHairSide2: 'Side Hair Tip',
    ParamHairBack1: 'Back Hair Mid',
    ParamHairBack2: 'Back Hair Tip',
    ParamAhoge: 'Ahoge Bounce',
    ParamCatEarBounce: 'Acc Bounce',
    ParamCatEarGlow: 'Glow Pulse',
    ParamEyeJellyX: 'Eye Jelly X',
    ParamEyeJellyY: 'Eye Jelly Y',
    ParamLashWiggle: 'Lash Wiggle',
    ParamSkirtSway: 'Skirt Sway',
    ParamRibbonSway: 'Ribbon Sway',
  },
};

const JA: TranslationDict = {
  trackingMode: 'トラッキングモード',
  modeCursor: 'カーソル追従',
  modeCursorShort: '追従',
  modeDemo: 'デモ',
  modeWebcam: 'トラッキング',
  modeManual: '手動',
  wireframe: 'メッシュ',
  snapshot: '撮影',
  toggleTheme: 'テーマ切替',
  switchLanguage: '言語切替',
  bgStudio: 'グリッド',
  bgDark: 'ダーク',
  bgTransparent: '透過',
  bgChroma: 'クロマ',
  switchBg: '背景切替',
  recenter: '中央',
  zoomIn: '拡大',
  zoomOut: '縮小',
  mobileToolbar: 'モバイルツールバー',
  expressions: '表情',
  expressionsTitle: '表情・口形',
  vowels: '口形',
  vowelsAiueo: '母音 (AIUEO)',
  vowelRest: '閉',
  tracking: '顔認識',
  liveTracking: 'リアルタイム顔認識',
  cameraOff: 'カメラ未起動',
  cameraOffShort: 'オフ',
  startingCamera: '起動中...',
  startTracking: 'トラッキング開始',
  startFrontTracking: 'フロントカメラ開始',
  stopTracking: 'トラッキング停止',
  captured: '認識中',
  waitingFace: '顔待機中',
  privacy: '非表示',
  privacyLandmarksOnly: '点群のみ',
  calibrate: '補正',
  mirror: '反転',
  audioLipSync: '音声',
  sensitivity: '感度',
  landmarks: '点群',
  smoothing: 'スムージング',
  headGain: '頭部ゲイン',
  exprGain: '表情ゲイン',
  controlPanel: 'コントロールパネル',
  closePanel: 'パネルを閉じる',
  tabParams: 'パラメータ',
  tabParts: 'レイヤー',
  tabPhysics: '物理',
  doubleClickReset: 'ダブルクリックで項目リセット',
  sliderPhysicsTip: '物理エンジンのリアルタイム出力',
  sliderResetTip: 'ダブルクリックで初期値に戻す',
  reset: 'リセット',
  exportJson: '出力',
  exportRigJson: 'rig.json を出力',
  layersCount: 'レイヤー',
  filterAll: 'すべて',
  filterFace: '顔',
  filterHair: '髪',
  filterBody: '体',
  filterAccessory: '装飾',
  physicsEngine: '物理演算',
  autoBreath: '自動呼吸',
  autoBlink: '自動まばたき',
  ledGlow: '発光パルス',
  hairStiffness: '髪の硬さ',
  hairDamping: '減衰',
  eyeJelly: '瞳ぷるぷる',
  clothIntensity: '衣装の揺れ',
  earBounce: '装飾の弾み',
  breathSpeed: '呼吸速度',
  blinkInterval: 'まばたき間隔',
  maskBadge: 'マスク',
  loadingModel: 'モデルを読み込み中...',
  loadFailed: '読み込みに失敗しました',
  cameraUnsupported: 'このブラウザー環境ではカメラにアクセスできません。HTTPS または localhost が必要です。',
  toastTrackingOn: '顔認識を開始しました',
  toastCameraFailed: 'カメラ起動に失敗しました',
  toastTrackingOff: '顔認識を停止しました',
  toastCalibrated: '基準位置を補正しました',
  toastAudioOn: '音声リップシンク ON',
  toastAudioOff: '音声リップシンク OFF',
  toastMicDenied: 'マイクにアクセスできません',
  toastParamsReset: 'パラメータをリセットしました',
  toastSnapshotSaved: 'スナップショットを保存しました',
  toastExported: 'rig.json を出力しました',
  toastViewReset: '表示を中央に戻しました',
  guideTitle: 'LangCore をチェック',
  guideDesc: '語核ちゃんの AI エコシステムを見る',
  guideCta: '公式サイトへ',
  guideDismiss: '閉じる',
  xPostLabel: 'X 投稿',
  xPostTooltip: 'X (Twitter) で投稿を見る',
  githubTooltip: 'GitHub リポジトリを見る',
  previewLayer: 'レイヤー拡大プレビュー',
  previewBackdrop: '背景切替',
  downloadPng: 'PNG 保存',
  fitView: '全体',
  petMode: 'デスクトップ',
  petRunning: 'ペット起動中',
  petStageTitle: 'デスクトップペット実行中',
  petStageDesc: 'GPU 負荷軽減のためメイン描画を一時停止しています。表情・トラッキング・音声・パラメータは引き続き同期されます。',
  petRecall: 'スタジオに戻す',
  petShow: 'ペットを表示',
  petHide: 'ペットを隠す',
  petLock: 'クリックスルー固定',
  petUnlock: '固定解除',
  petResetSize: '位置とサイズをリセット',
  petSwitchChar: 'キャラ切替',
  petResizeHint: 'ドラッグで比率固定リサイズ（ホイールでも拡大縮小）',
  petTrackingActive: 'ペット側トラッキング中',
  petLockedBadge: '透過ロック中',
  petHiddenBadge: '非表示',
  toastPetOpened: 'デスクトップペットを起動しました',
  toastPetClosed: 'スタジオに戻しました',
  toastPetFailed: 'デスクトップペットの起動に失敗しました',
  toastPetElectronMissing: 'ローカル Electron が見つかりません。npm install を実行してください。',
  miniStageMode: 'ミニ小窓',
  miniStageRunning: '小窓起動中',
  miniStageTooltip: '常に手前に表示されるミニ小窓を開きます（Chrome/Edge Document PiP・標準タイトルバー付き）',
  miniStageStageTitle: 'ミニ小窓を実行中',
  miniStageStageDesc: 'GPU 負荷軽減のためメイン描画を一時停止しています。表情・トラッキング・音声・パラメータは小窓へリアルタイム同期されます。',
  miniStageLimitNote: 'ブラウザ仕様により標準タイトルバー付きの不透明な矩形ウィンドウとなり、クリックスルーや座標指定には非対応です。このタブを閉じると小窓も閉じます。',
  miniStageRecall: 'スタジオに戻す',
  miniStageBgTheme: 'テーマ',
  miniStageBgDark: 'ダーク',
  miniStageBgChroma: 'クロマ',
  miniStageResetView: '中央に戻す（ダブルクリック）',
  toastMiniStageOpened: 'ミニ小窓を開きました',
  toastMiniStageClosed: 'ミニ小窓をスタジオに戻しました',
  toastMiniStageFailed: 'ミニ小窓を開けませんでした',
  paramGroups: {
    head: '頭部',
    eyes: '目',
    mouth: '口',
    brows: '眉',
    body: '体',
    physics: '物理出力',
  },
  exprNames: {
    default: 'デフォルト',
    happy: '笑顔',
    focused: '集中',
    amused: 'ウインク',
    sleepy: '眠い',
    shy: '照れ・ぷく顔',
    surprised: 'キラキラ',
    smug: 'ドヤ顔',
  },
  charNames: {
    langcore: { name: '語核ちゃん', studioTitle: 'LangCore Studio' },
  },
  paramLabels: {
    ParamAngleX: '角度 X',
    ParamAngleY: '角度 Y',
    ParamAngleZ: '角度 Z',
    ParamEyeLOpen: '左目 開閉',
    ParamEyeROpen: '右目 開閉',
    ParamEyeLSmile: '左目 笑顔',
    ParamEyeRSmile: '右目 笑顔',
    ParamEyeBallX: '視線 X',
    ParamEyeBallY: '視線 Y',
    ParamEyeStarry: '星目',
    ParamBrowLY: '左眉 上下',
    ParamBrowRY: '右眉 上下',
    ParamBrowLAngle: '左眉 角度',
    ParamBrowRAngle: '右眉 角度',
    ParamBrowLForm: '左眉 変形',
    ParamBrowRForm: '右眉 変形',
    ParamMouthOpenY: '口 開閉',
    ParamMouthForm: '口 変形',
    ParamMouthFunnel: 'すぼめ (O)',
    ParamMouthPucker: '突き出し (U)',
    ParamMouthX: '口 左右',
    ParamCheek: '頬赤らめ',
    ParamCheekPuff: '頬ふくらみ',
    ParamBodyAngleX: '体 回転 X',
    ParamBodyAngleY: '体 回転 Y',
    ParamBodyAngleZ: '体 傾き Z',
    ParamBreath: '呼吸',
    ParamArmL: '左腕',
    ParamArmR: '右腕',
    ParamHairFront: '前髪揺れ',
    ParamHairSide1: '横髪 中段',
    ParamHairSide2: '横髪 毛先',
    ParamHairBack1: '後髪 中段',
    ParamHairBack2: '後髪 毛先',
    ParamAhoge: 'アホ毛',
    ParamCatEarBounce: '装飾の揺れ',
    ParamCatEarGlow: '発光パルス',
    ParamEyeJellyX: '瞳揺れ X',
    ParamEyeJellyY: '瞳揺れ Y',
    ParamLashWiggle: 'まつ毛揺れ',
    ParamSkirtSway: 'スカート揺れ',
    ParamRibbonSway: 'リボン揺れ',
  },
};

const KO: TranslationDict = {
  trackingMode: '트래킹 모드',
  modeCursor: '커서 추적',
  modeCursorShort: '추적',
  modeDemo: '데모',
  modeWebcam: '페이스캠',
  modeManual: '수동',
  wireframe: '메시',
  snapshot: '스냅샷',
  toggleTheme: '테마 전환',
  switchLanguage: '언어 변경',
  bgStudio: '그리드',
  bgDark: '다크',
  bgTransparent: '투명',
  bgChroma: '크로마',
  switchBg: '배경 전환',
  recenter: '중앙',
  zoomIn: '확대',
  zoomOut: '축소',
  mobileToolbar: '모바일 도구 모음',
  expressions: '표정',
  expressionsTitle: '표정 및 입모양',
  vowels: '입모양',
  vowelsAiueo: '모음 (AIUEO)',
  vowelRest: '닫힘',
  tracking: '페이스트래킹',
  liveTracking: '실시간 트래킹',
  cameraOff: '카메라 꺼짐',
  cameraOffShort: '꺼짐',
  startingCamera: '시작 중...',
  startTracking: '트래킹 시작',
  startFrontTracking: '전면 카메라 시작',
  stopTracking: '트래킹 중지',
  captured: '인식됨',
  waitingFace: '얼굴 대기',
  privacy: '익명',
  privacyLandmarksOnly: '포인트만',
  calibrate: '보정',
  mirror: '좌우반전',
  audioLipSync: '음성',
  sensitivity: '감도',
  landmarks: '포인트',
  smoothing: '부드러움',
  headGain: '머리 감도',
  exprGain: '표정 감도',
  controlPanel: '제어 패널',
  closePanel: '패널 닫기',
  tabParams: '파라미터',
  tabParts: '레이어',
  tabPhysics: '물리',
  doubleClickReset: '슬라이더 더블클릭으로 초기화',
  sliderPhysicsTip: '물리 엔진의 실시간 출력',
  sliderResetTip: '두 번 클릭하여 기본값으로 초기화',
  reset: '초기화',
  exportJson: '내보내기',
  exportRigJson: 'rig.json 내보내기',
  layersCount: '레이어',
  filterAll: '전체',
  filterFace: '얼굴',
  filterHair: '헤어',
  filterBody: '바디',
  filterAccessory: '소품',
  physicsEngine: '물리 엔진',
  autoBreath: '자연 호흡',
  autoBlink: '자동 깜박임',
  ledGlow: '글로우 펄스',
  hairStiffness: '헤어 탄성',
  hairDamping: '감쇠 계수',
  eyeJelly: '눈동자 젤리',
  clothIntensity: '의상 흔들림',
  earBounce: '장식 탄성',
  breathSpeed: '호흡 속도',
  blinkInterval: '깜박임 간격',
  maskBadge: '마스크',
  loadingModel: '모델 불러오는 중...',
  loadFailed: '모델 로드 실패',
  cameraUnsupported: '이 브라우저 환경에서는 카메라에 액세스할 수 없습니다. HTTPS 또는 localhost가 필요합니다.',
  toastTrackingOn: '페이스트래킹 시작됨',
  toastCameraFailed: '카메라 시작 실패',
  toastTrackingOff: '트래킹 중지됨',
  toastCalibrated: '중립 보정 완료',
  toastAudioOn: '음성 립싱크 켜짐',
  toastAudioOff: '음성 립싱크 꺼짐',
  toastMicDenied: '마이크 접근 불가',
  toastParamsReset: '파라미터 초기화됨',
  toastSnapshotSaved: '스냅샷 저장됨',
  toastExported: 'rig.json 내보내기 완료',
  toastViewReset: '화면 중앙 정렬됨',
  guideTitle: 'LangCore 살펴보기',
  guideDesc: '랑코어 AI 생태계와 제품을 만나보세요',
  guideCta: '방문하기',
  guideDismiss: '닫기',
  xPostLabel: 'X 게시물',
  xPostTooltip: 'X (Twitter) 게시물 보기',
  githubTooltip: 'GitHub 저장소 보기',
  previewLayer: '레이어 확대 미리보기',
  previewBackdrop: '배경 전환',
  downloadPng: 'PNG 저장',
  fitView: '맞춤',
  petMode: '데스크톱 펫',
  petRunning: '펫 실행 중',
  petStageTitle: '데스크톱 펫이 실행 중입니다',
  petStageDesc: 'GPU 절약을 위해 메인 캔버스가 일시 중지되었습니다. 표정·트래킹·음성·슬라이더로 펫을 실시간 제어할 수 있습니다.',
  petRecall: '스튜디오로 복귀',
  petShow: '펫 표시',
  petHide: '펫 숨기기',
  petLock: '클릭 투과 잠금',
  petUnlock: '잠금 해제',
  petResetSize: '위치 및 크기 초기화',
  petSwitchChar: '캐릭터 전환',
  petResizeHint: '드래그하여 비율 유지 크기 조절 (마우스 휠 지원)',
  petTrackingActive: '펫 트래킹 활성',
  petLockedBadge: '투과 잠금',
  petHiddenBadge: '숨김',
  toastPetOpened: '데스크톱 펫을 띄웠습니다',
  toastPetClosed: '데스크톱 펫을 스튜디오로 복귀했습니다',
  toastPetFailed: '데스크톱 펫 실행 실패',
  toastPetElectronMissing: '로컬 Electron 런타임이 없습니다. npm install을 실행하세요.',
  miniStageMode: '미니 소창',
  miniStageRunning: '소창 실행 중',
  miniStageTooltip: '항상 위 미니 소창 열기 (Chrome/Edge Document PiP, 기본 불투명 제목 표시줄 포함)',
  miniStageStageTitle: '미니 소창이 실행 중입니다',
  miniStageStageDesc: 'GPU 절약을 위해 메인 캔버스 렌더링이 일시 중지되었습니다. 표정·트래킹·음성·슬라이더가 소창에 실시간 동기화됩니다.',
  miniStageLimitNote: '브라우저 PiP 창은 시스템 제목 표시줄이 있는 불투명 사각형이며 클릭 투과나 초기 좌표 지정이 불가합니다. 현재 탭을 닫으면 소창도 함께 닫힙니다.',
  miniStageRecall: '스튜디오로 복귀',
  miniStageBgTheme: '테마',
  miniStageBgDark: '다크',
  miniStageBgChroma: '크로마',
  miniStageResetView: '중앙 정렬 (더블클릭)',
  toastMiniStageOpened: '미니 소창이 열렸습니다',
  toastMiniStageClosed: '미니 소창을 스튜디오로 복귀했습니다',
  toastMiniStageFailed: '미니 소창을 열지 못했습니다',
  paramGroups: {
    head: '머리',
    eyes: '눈',
    mouth: '입',
    brows: '눈썹',
    body: '바디',
    physics: '물리 출력',
  },
  exprNames: {
    default: '기본',
    happy: '행복',
    focused: '집중',
    amused: '윙크',
    sleepy: '졸림',
    shy: '볼빵빵',
    surprised: '반짝임',
    smug: '능글미소',
  },
  charNames: {
    langcore: { name: '랑코어', studioTitle: 'LangCore Studio' },
  },
  paramLabels: {
    ParamAngleX: '고개 좌우 (X)',
    ParamAngleY: '고개 상하 (Y)',
    ParamAngleZ: '고개 기울기 (Z)',
    ParamEyeLOpen: '왼쪽 눈 개폐',
    ParamEyeROpen: '오른쪽 눈 개폐',
    ParamEyeLSmile: '왼쪽 눈 미소',
    ParamEyeRSmile: '오른쪽 눈 미소',
    ParamEyeBallX: '시선 좌우',
    ParamEyeBallY: '시선 상하',
    ParamEyeStarry: '별빛 눈동자',
    ParamBrowLY: '왼쪽 눈썹 상하',
    ParamBrowRY: '오른쪽 눈썹 상하',
    ParamBrowLAngle: '왼쪽 눈썹 각도',
    ParamBrowRAngle: '오른쪽 눈썹 각도',
    ParamBrowLForm: '왼쪽 눈썹 굴곡',
    ParamBrowRForm: '오른쪽 눈썹 굴곡',
    ParamMouthOpenY: '입 벌림',
    ParamMouthForm: '미소 / 뾰로통',
    ParamMouthFunnel: '둥근 입 (O)',
    ParamMouthPucker: '내민 입 (U)',
    ParamMouthX: '입꼬리 이동',
    ParamCheek: '볼 홍조',
    ParamCheekPuff: '볼 부풀리기',
    ParamBodyAngleX: '몸 좌우',
    ParamBodyAngleY: '몸 앞뒤',
    ParamBodyAngleZ: '몸 기울기',
    ParamBreath: '호흡',
    ParamArmL: '왼팔 스윙',
    ParamArmR: '오른팔 스윙',
    ParamHairFront: '앞머리 흔들림',
    ParamHairSide1: '옆머리 중단',
    ParamHairSide2: '옆머리 끝단',
    ParamHairBack1: '뒷머리 중단',
    ParamHairBack2: '뒷머리 끝단',
    ParamAhoge: '바보털 탄성',
    ParamCatEarBounce: '장식 바운스',
    ParamCatEarGlow: '발광 펄스',
    ParamEyeJellyX: '눈 젤리 X',
    ParamEyeJellyY: '눈 젤리 Y',
    ParamLashWiggle: '속눈썹 떨림',
    ParamSkirtSway: '치마 흔들림',
    ParamRibbonSway: '리본 흔들림',
  },
};

const DICTIONARIES: Record<Locale, TranslationDict> = {
  'zh-CN': ZH_CN,
  'zh-TW': ZH_TW,
  en: EN,
  ja: JA,
  ko: KO,
};

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: TranslationDict;
  getBgLabel: (bg: RenderOptions['backgroundStyle']) => string;
  getModeLabel: (mode: TrackingMode, compact?: boolean) => string;
  getPartLabel: (part: Live2DPartMeta) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(detectInitialLocale);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const meta = LOCALES.find((l) => l.id === locale);
    if (meta) {
      document.documentElement.lang = meta.htmlLang;
    }
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => {
    const t = DICTIONARIES[locale];
    return {
      locale,
      setLocale,
      t,
      getBgLabel: (bg) => {
        if (bg === 'studio') return t.bgStudio;
        if (bg === 'dark') return t.bgDark;
        if (bg === 'transparent') return t.bgTransparent;
        return t.bgChroma;
      },
      getModeLabel: (mode, compact = false) => {
        if (mode === 'cursor') return compact ? t.modeCursorShort : t.modeCursor;
        if (mode === 'demo') return t.modeDemo;
        if (mode === 'webcam') return t.modeWebcam;
        return t.modeManual;
      },
      getPartLabel: (part) => {
        if (locale === 'zh-CN' || locale === 'zh-TW') {
          return part.nameZh.replace(/（[^）]*）/g, '').trim();
        }
        return part.name;
      },
    };
  }, [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside I18nProvider');
  return ctx;
}
