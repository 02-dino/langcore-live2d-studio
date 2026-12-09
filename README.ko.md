<p align="center">
  <a href="./README.md">English</a> ·
  <a href="./README.zh-CN.md">简体中文</a> ·
  <a href="./README.ja.md">日本語</a> ·
  <strong>한국어</strong>
</p>

# LangCore Live2D Studio

**Nano Banana 3** 기반 정밀 레이어 분해와 공식 SDK 없는 자체 **WebGL2** 엔진으로 구현된 브라우저 네이티브 Live2D 스튜디오입니다. 단 한 장의 캐릭터 시트를 **47개의 픽셀 정렬 RGBA 파츠**로 분해하고, Physics3 다단 진자 물리 및 로컬 MediaPipe ARKit 52 실시간 페이스트래킹을 제공합니다.

- **라이브 데모 (데스크톱 & 모바일)**: https://langcore-live2d-studio.togetherconsider.workers.dev
- **X (Twitter) 소개 게시물**: https://x.com/misakagogogo/status/2130546112713179347
- **LangCore Tech (어핵과기) / Noumi 소개**: **어핵과기(LangCore Tech)** 마스코트 캐릭터를 기반으로 제작되었습니다. AI 제품 생태계는 [langcore.cn](https://langcore.cn/?s=misaka) (중국) 또는 [noumi.ai](https://noumi.ai/?s=misaka) (글로벌)에서 확인하실 수 있습니다.

---

## 주요 기능

- **Nano Banana 3 47파츠 정밀 분해**: 한쪽 눈당 7레이어 젤리 눈동자(스텐실 흰자 마스크, 홍채, 이중 하이라이트, 별빛 눈동자, 상/하 속눈썹, 쌍꺼풀, 미소 감은 눈), 6레이어 AIUEO + VBridger 입 구조, 귀 분리 얼굴 베이스 + 역/정 시차 귀·코, 다층 헤어, 발광 사이버 고양이 귀, 독립 양팔, 플리츠 스커트 및 리본.
- **Zero-SDK WebGL2 2.5D 엔진** (`src/engine/`): 비공개 Cubism SDK 없이 4×4 큐빅 베지어 서피스 FFD, 1D 베지어 패스 변형, 통합 `Body → Neck → Head` 순기구학(목 어긋남 방지), 그리고 애니메이션 특유의 **앞머리 투과 눈썹·속눈썹 및 동적 앞머리 그림자**를 구현했습니다.
- **Physics3 연동 다단 진자 물리** (`src/engine/physics.ts`): 앞머리, 3단 옆머리/뒷머리, 바보털, 고양이 귀, 2D 눈동자 젤리, 속눈썹 미세 떨림, 스커트 및 리본을 10개의 연동 진자 체인으로 자연스럽게 구동합니다.
- **100% 로컬 프라이버시 페이스트래킹** (`src/engine/faceTracker.ts`): 로컬 번들 MediaPipe Face Landmarker (ARKit 52) + 채널별 One-Euro 적응형 필터 + 마이크 음성 립싱크 + 원본 카메라 화면을 숨기고 랜드마크 포인트만 표시하는 **프라이버시 모드** 지원.
- **데스크톱 & 모바일 반응형 + 5개 언어 UI**: Material Design 3 + Apple HIG 글래스모피즘 UI, **简体中文 / 繁體中文 / English / 日本語 / 한국어** 전환, 라이트/다크 테마, 모바일 멀티터치 핀치 줌/팬/시선 추적 지원.
- **재사용 가능한 Agent Skill 포함**: 전체 제작 워크플로우가 [`.agents/skills/nb3-live2d-studio/SKILL.md`](./.agents/skills/nb3-live2d-studio/SKILL.md)에 패키징되어 있어 AI 에이전트가 새 캐릭터에도 그대로 재현할 수 있습니다.

---

## 빠른 시작

```bash
npm install
npm run dev
```

외부 CDN 의존성 없는 완전 독립 정적 번들 빌드:

```bash
npm run build
```

Cloudflare Workers Static Assets 배포:

```bash
npx wrangler deploy
```

---

## 관련 링크

- **어핵과기 (LangCore Tech 공식 사이트)**: https://langcore.cn/?s=misaka
- **Noumi (글로벌)**: https://noumi.ai/?s=misaka
- **라이브 스튜디오**: https://langcore-live2d-studio.togetherconsider.workers.dev
- **X (Twitter)**: https://x.com/misakagogogo/status/2130546112713179347
