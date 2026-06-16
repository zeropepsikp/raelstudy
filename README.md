# 📖 영어 동화 릴스 공장 (English Story Reels Factory)

6~7세용 **영어 문장**을 매번 **랜덤 동화**로 엮어, **AI가 그린 귀여운 3D 동물 캐릭터 이미지**로
**유튜브 쇼츠 / 인스타 릴스**용 세로 영상(20~40초)을 만들어 주는 웹앱입니다.

`🎲 랜덤 스토리 생성` → 해당 문장에 맞는 6~8장면짜리 짧은 영어 동화 + 이미지 장수 세팅 →
`🎬 만들기` → AI 이미지 생성 후 슬라이드쇼 릴스로 녹화 → 다운로드.

매일 한 문장씩 만들면 커리큘럼(레벨 1~5, 100문장) 순서대로 진도가 쌓여
**“그럴듯한 문장 구성이 가능한 영어 학습 모음”** 이 완성됩니다.

> 💡 **무료로 동작합니다.** 이미지는 Hugging Face 무료 추론(FLUX.1-schnell)을 사용합니다.
> 토큰만 한 번 넣으면 됩니다(아래 참고). 음성 등 유료 업그레이드 항목은 따로 표시해 두었습니다.

---

## 빠른 시작

```bash
npm install
npm run dev      # http://localhost:5173
```

빌드(정적 배포용):

```bash
npm run build    # docs/ 폴더에 HTML/JS/CSS 생성 (GitHub Pages용)
npm run preview  # 빌드 결과 미리보기
```

> **크롬(Chrome) 권장** — 영상 녹화(MediaRecorder)·MP4 저장·미리보기 음성이 가장 잘 됩니다.

---

## 🔑 Hugging Face 토큰 (이미지 생성에 필요 · 무료)

이미지는 Hugging Face 무료 추론 API(FLUX.1-schnell)로 그립니다. **토큰이 있어야 동작**합니다.
토큰은 <https://huggingface.co/settings/tokens> → **New token** → 권한 **Read** 로 만듭니다.

앱 상단 **🔑 HF** 버튼을 누르면 **두 가지 중 택1** 할 수 있습니다:

### ① 🆓 무료 공용 토큰 사용 (사이트 운영자가 넣어둔 것)
- 운영자가 **공용 토큰을 한 곳에 넣어두면**, 방문자는 토큰 없이 바로 사용할 수 있습니다.
- 운영자가 넣는 곳(= 토큰 문서): **[`src/config/userToken.js`](src/config/userToken.js)**
  ```js
  export const PUBLIC_HF_TOKEN = 'hf_xxxxxxxx'; // ← 여기에 공용 토큰
  ```
  값을 넣고 `npm run build` 후 `git push` 하면 배포 사이트의 “무료 공용 토큰” 옵션이 활성화됩니다.
- ⚠️ 이 값은 **공개 빌드(docs/)에 포함되어 노출**됩니다. **언제든 폐기/재발급 가능한 토큰**만 넣으세요.
  사용량 한도가 빨리 닳을 수 있습니다. (비워두면 이 옵션은 비활성화됩니다.)

### ② 🔑 내 토큰 넣기
- 방문자가 자신의 토큰을 입력란에 붙여넣습니다. **그 브라우저에만**(localStorage) 저장되며
  코드/저장소/빌드에는 포함되지 않습니다.

> 로컬 개발(`npm run dev`)에서는 `.env.development.local` 의 `VITE_HF_TOKEN` 값을 자동 폴백으로 씁니다.
> 이 파일은 `.gitignore(*.local)`로 저장소·**production 빌드(docs/)에 포함되지 않습니다.**

### 📊 사용량 표시
화면 맨 아래 **“🤗 Hugging Face 사용량”** 패널에서 **토큰 유효 여부**와, 응답에 사용량 헤더가 있으면
**남은 횟수 / 한도 / 초기화 시각(한국시간, 약 N시간 후)** 을 보여줍니다.
정확한 잔여 크레딧은 <https://huggingface.co/settings/billing> 에서도 확인할 수 있습니다.

### 🛡️ 이미지 안전장치
[`src/engine/imagegen.js`](src/engine/imagegen.js) 에 **네거티브 프롬프트**와 품질 지시문을 넣어
성인/폭력/기괴/비교육적 이미지와 해부학·물리 오류(예: 리본을 입에 무는 등)를 줄였습니다.
액세서리는 [`src/engine/story.js`](src/engine/story.js) 에서 **착용 위치까지 명시**합니다.
(생성형 모델 특성상 100% 보장은 아니므로, 업로드 전 확인을 권장합니다.)

---

## 사용법

1. **만들기** 탭의 **“오늘의 진행 상황”** 카드가 *“오늘은 여기서부터!”* 문장을 추천합니다.
2. **그림 스타일**(포근한 3D / 펠트 인형 / 수채화)과 **배경 음악**을 고릅니다.
3. `🎲 랜덤 스토리 생성` → 누가/어디서/언제/무엇을/어떻게/왜가 랜덤으로 정해지며,
   문장에 맞는 6~8장면 동화와 장면별 영어/한글 자막, 예상 길이(20~40초)가 세팅됩니다.
4. `🎬 만들기` → 장면 수만큼 AI 이미지를 그린 뒤(썸네일이 채워짐) 슬라이드쇼로 **실시간 녹화**합니다.
5. `▶ 미리보기`로 확인(귀여운 영어 음성 포함), `⬇️ 다운로드`로 저장 → 쇼츠/릴스에 업로드.
6. 만든 문장은 **학습 모음**에 자동 기록되어 다음 날 추천이 한 칸 전진합니다.

### 영상 사양
- **해상도** 1080×1920(세로 9:16) · 30fps
- **포맷** **MP4(H.264/AAC)** 우선 → 미지원 브라우저는 **WebM** 자동 폴백
  - 유튜브 쇼츠: MP4·WebM 모두 가능 / 인스타 릴스: **MP4 권장**
- **길이** 스토리에 맞춰 **20~40초 자동 결정**(별도 길이 선택 없음)

---

## 콘텐츠 구성

### 커리큘럼 (레벨 1~5 · 총 100문장)
[`src/data/curriculum.js`](src/data/curriculum.js) 에서 수정/추가 가능.
레벨 1(인사·한 단어) → 레벨 5(and·because·when 연결어)로 난이도가 올라갑니다.

### 스토리 생성기 (랜덤 동화)
[`src/engine/story.js`](src/engine/story.js) — **누가/어디서/언제/무엇을/어떻게/왜**(6하원칙)를
랜덤으로 뽑아 `오프닝 → 발견 → 친구 만남 → ★학습 문장 → 함께 놀기 → 마무리 → 엔딩`
구조의 6~8장면 동화를 만듭니다. 학습 문장은 한 장면에 자연스럽게 등장하며 ⭐로 강조됩니다.
**외부 LLM 없이 템플릿+랜덤으로 구성**해 100% 무료/오프라인입니다.
(동물·장소·시간·소품·행동·이유 풀을 늘리면 변형이 훨씬 다양해집니다.)

### 이미지 (AI · 귀여운 3D 동물)
[`src/engine/imagegen.js`](src/engine/imagegen.js) — Hugging Face **FLUX.1-schnell** 로
장면별 세로 이미지를 생성합니다. 장면 전체에 **같은 캐릭터 설정**을 넣어 연속성을 유지하고,
`포근한 3D / 펠트 인형 / 수채화` 스타일 접미사([`src/data/concepts.js`](src/data/concepts.js))를 붙입니다.

### 슬라이드쇼/음악
[`src/engine/render.js`](src/engine/render.js)(켄번스 + 크로스페이드 + 이중 자막),
[`src/engine/audio.js`](src/engine/audio.js)(Web Audio 합성 음악·효과음, 저작권 0원).

---

## 진도 저장 (로그인/DB)
- **기본: 브라우저 localStorage**(무료, 로그인 불필요). 상단 `👤` 로 프로필 이름 구분.
- **학습 모음** 탭에서 만든 문장이 레벨별로 쌓이고 `되돌리기`로 취소 가능.
- 여러 기기 동기화/구글 로그인은 아래 *업그레이드 2)* Firebase 참고.

---

## 🌐 GitHub Pages 호스팅

순수 정적 사이트라 서버 없이 호스팅됩니다. 빌드 결과가 **`docs/`** 로 나옵니다.

1. `npm run build` → `git add -A` → `git commit -m "build"` → `git push`
2. GitHub 저장소 **Settings → Pages**
3. **Source** = `Deploy from a branch`, **Branch** = `main` / 폴더 = **`/docs`** → **Save**
4. 1~2분 뒤 `https://zeropepsikp.github.io/raelstudy/` 접속
5. 접속 후 **🔑 HF 버튼**으로 토큰을 한 번 입력하면 이미지 생성이 동작합니다.

> `vite.config.js` 의 `base: './'` 로 프로젝트 페이지 경로에서도 깨지지 않습니다.

---

## 🔧 업그레이드 가이드 (나중에 갈아끼우기)

### 1) 🔊 녹화 파일에 사람 목소리(TTS)
[`src/engine/tts.js`](src/engine/tts.js)
- **현재(무료)**: 녹화 영상은 *음악 + 효과음 + 이중 자막*. 발음은 **미리보기에서 브라우저 내장
  음성(Web Speech, 귀여운 높은 톤)** 으로 들려줍니다. (Web Speech는 녹화 트랙에 안정적으로
  담기지 않아 미리보기 전용입니다.)
- **참고**: Hugging Face 무료(hf-inference) 제공자는 현재 **TTS 모델을 지원하지 않습니다.**
- **업그레이드**: `TTS_MODE='cloud'` 로 바꾸고 `cloudTTS()` 의 Google Cloud TTS / ElevenLabs
  예시 주석을 풀어 키를 넣으면 녹화 파일에도 음성이 들어갑니다. (아동 친화 보이스는 ElevenLabs 추천)
  - ⚠️ 키는 프런트엔드에 직접 두면 노출됩니다. 서버리스 프록시 사용 권장.

### 2) ☁️ 구글 로그인 + 클라우드 저장(Firebase)
[`src/firebase/config.js`](src/firebase/config.js) — 값 채우고 `FIREBASE_ENABLED=true`.
Firebase SDK는 gstatic CDN에서 자동 로드되어 **npm 설치가 필요 없습니다.** (자세한 단계는 파일 주석)

### 3) 🖼️ 이미지 품질/속도 업그레이드
[`src/engine/imagegen.js`](src/engine/imagegen.js) 의 `MODEL` 상수를 바꾸면 됩니다.
- 더 좋은 품질: `black-forest-labs/FLUX.1-dev`(느림), SDXL 계열 등
- 무료 추론은 사용량 제한/대기(503)가 있을 수 있습니다(자동 재시도 포함).
  안정성이 필요하면 HF **Inference Providers**(유료) 또는 Replicate 등으로 교체하세요.

### 4) 🎬 보장된 MP4
크롬은 대부분 MP4로 저장됩니다. WebM으로 저장됐는데 MP4가 꼭 필요하면
`ffmpeg -i in.webm -c:v libx264 -c:a aac out.mp4` 로 변환하거나
[`ffmpeg.wasm`](https://github.com/ffmpegwasm/ffmpeg.wasm)을 붙이세요(COOP/COEP 헤더 필요).

### 5) ⏰ 매일 자동 생성/업로드
브라우저 녹화 특성상 완전 자동화는 별도 백엔드(서버 렌더러 + YouTube/Instagram API + 스케줄러)가 필요합니다.

---

## 폴더 구조

```
src/
  App.jsx                  # 메인 UI(문장 선택·스토리 생성·이미지 생성·녹화·학습 모음)
  data/
    curriculum.js          # 레벨 1~5 영어 문장 100개
    concepts.js            # 그림 스타일 / 배경 음악 옵션
  firebase/
    config.js · store.js   # 진도 저장(localStorage ↔ Firebase) + 추천 로직
  engine/
    story.js               # 랜덤 동화 생성(6하원칙)
    imagegen.js            # Hugging Face FLUX.1-schnell 이미지 생성 + 토큰 관리
    render.js              # 슬라이드쇼 합성(켄번스 + 자막)
    audio.js               # Web Audio 음악·효과음
    tts.js                 # 음성(미리보기 Web Speech / 유료 클라우드 슬롯)
    recorder.js            # MediaRecorder(MP4 우선, WebM 폴백)
    videoFactory.js        # 생성·미리보기 오케스트레이터
```

---

## 자주 묻는 질문
- **이미지가 안 그려져요** → 🔑 HF 토큰을 넣었는지 확인. 401/403이면 토큰 오류, 503이면 모델 로딩(자동 재시도)입니다.
- **영상 생성이 오래 걸려요** → 이미지 생성(장면당 수 초) + 실시간 녹화(영상 길이만큼)라 1~2분 걸릴 수 있어요.
- **녹화 영상에 목소리가 없어요** → 기본은 음악+자막입니다. 발음은 미리보기에서 들리며, 파일 음성은 *업그레이드 1)* 참고.
- **iOS 사파리에서 안 돼요** → MediaRecorder 호환성 문제일 수 있습니다. 데스크톱 크롬을 권장합니다.
