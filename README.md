# 📚 매일 영어 쇼츠 공장 (Daily English Shorts Factory)

6~7세용 **영어 문장**으로 **유튜브 쇼츠 / 인스타 릴스**에 올릴 세로 영상(30~60초)을
**버튼 한 번**으로 만들어 주는 웹앱입니다. 매일 1개씩 만들면 커리큘럼 순서대로 진도가 쌓여
**"그럴듯한 문장 구성이 가능한 영어 학습 모음"**이 완성됩니다.

> 💡 **지금은 API 키 없이 100% 무료로 동작합니다.** 음성·저장·고급 영상 등
> 업그레이드가 필요한 부분은 아래 [업그레이드 가이드](#-업그레이드-가이드-나중에-갈아끼우기)에 정리해 두었습니다.

---

## 빠른 시작

```bash
npm install
npm run dev      # http://localhost:5173 열림
```

빌드(정적 배포용):

```bash
npm run build    # docs/ 폴더에 HTML/JS/CSS 생성 (GitHub Pages용)
npm run preview  # 빌드 결과 미리보기
```

> **브라우저는 크롬(Chrome) 권장.** 영상 녹화(MediaRecorder)·MP4 저장·음성이 가장 잘 됩니다.

---

## 🌐 GitHub Pages 호스팅

이 프로젝트는 **순수 정적 사이트(HTML/JS/CSS)** 라서 서버 없이 GitHub Pages로 바로 호스팅됩니다.
빌드 결과가 **`docs/` 폴더**로 나오도록 설정돼 있어 가장 간단한 방법으로 올릴 수 있습니다.

1. 코드를 빌드해서 푸시 (변경할 때마다):
   ```bash
   npm run build
   git add -A
   git commit -m "build"
   git push
   ```
2. GitHub 저장소 → **Settings → Pages**
3. **Source** = `Deploy from a branch`
4. **Branch** = `main`, 폴더 = **`/docs`** → **Save**
5. 1~2분 뒤 `https://zeropepsikp.github.io/raelstudy/` 에서 접속됩니다.

> 경로는 `vite.config.js` 의 `base: './'` 덕분에 프로젝트 페이지(`.../raelstudy/`)에서도 깨지지 않습니다.
> 저장소 이름을 바꿔도 그대로 동작합니다. (`docs/.nojekyll` 파일이 Vite 자산 폴더 호스팅을 보장합니다.)

---

## 사용법

1. **만들기** 탭 상단의 **"오늘의 진행 상황"** 카드가 *"오늘은 여기서부터!"* 문장을 추천합니다.
   (어제까지 Level 1의 10개를 했으면 오늘은 11번째 문장을 자동 추천)
2. 배경 / 캐릭터 / 컬러 / 음악 / 동작 / 길이를 고릅니다. `🎲 오늘의 랜덤 조합`을 누르면
   날짜+문장 기반으로 매일 다른 조합이 자동 적용됩니다.
3. `▶ 미리보기`로 확인하고, `🎬 영상 만들기`를 누르면 **영상 길이만큼 실시간 녹화** 후
   `⬇️ 다운로드` 버튼이 나옵니다.
4. 다운로드한 파일을 유튜브 쇼츠 / 인스타 릴스에 업로드하세요.
5. 생성하면 그 문장이 **학습 모음**에 자동 기록되어 다음 날 추천이 한 칸 전진합니다.

### 영상 사양
- **해상도**: 1080×1920 (세로 9:16) · 30fps
- **포맷**: **MP4(H.264/AAC)** 우선 저장 → 미지원 브라우저는 자동으로 **WebM** 저장
  - 유튜브 쇼츠: MP4·WebM 모두 업로드 가능
  - 인스타 릴스: **MP4 권장** → 가능하면 MP4로 저장됩니다
  - (실제 저장된 확장자는 다운로드 버튼/결과 정보에 표시됩니다)

---

## 콘텐츠 구성

### 커리큘럼 (레벨 1~5 · 총 100문장)
[`src/data/curriculum.js`](src/data/curriculum.js) 에서 직접 수정/추가할 수 있습니다.

| 레벨 | 주제 | 예시 |
|---|---|---|
| 1 | 첫 인사·한 단어 | Hello! / I am happy. / This is a cat. |
| 2 | 좋아해·가지고 있어 | I like apples. / I have a ball. |
| 3 | 물어보기·감정 | What is this? / I am hungry. |
| 4 | 할 수 있어·하루 일과 | I can jump high. / Let's play together. |
| 5 | 이어 말하기(and·because·when) | I like dogs because they are cute. |

### 배경 (4종) · 캐릭터 (4종)
[`src/data/concepts.js`](src/data/concepts.js) 에서 추가/수정.
- 배경: 🏝️ 동물의 숲 · 🌊 바닷속 · 🚀 우주 · 🍭 사탕 나라
- 캐릭터: 🐱 동물의 숲 주민 · 🤖 꼬마 로봇 · 🦕 아기 공룡 · 🦄 유니콘
- 그 외 옵션: 컬러 테마 5종 · 음악 무드 4종 · 캐릭터 동작 4종 · 길이 3종
- **모든 그래픽·음악은 코드로 생성**(벡터 드로잉 + Web Audio 합성)이라 외부 이미지/음원/AI 키가 전혀 필요 없습니다.

### 스토리라인
[`src/engine/storyline.js`](src/engine/storyline.js) — 문장 1개를
`인트로 → 인사 → 배우기(노래방 강조) → 따라하기(카운트다운) → 상황극(말풍선) → 복습 → 아웃트로`
로 자동 구성합니다. 잘못된 영어가 만들어지지 않도록, 학습 문장만 반복·강조합니다.

---

## 진도 저장 (로그인/DB)

- **기본값: 브라우저 localStorage** — 로그인 없이 바로 동작(무료). 기기 안에 진도가 저장됩니다.
- 상단 `👤` 버튼으로 **프로필 이름**을 바꾸면 같은 기기에서 진도를 분리할 수 있습니다.
- **학습 모음** 탭에서 지금까지 만든 문장이 레벨별로 쌓이고, `되돌리기`로 취소할 수 있습니다.

---

## 🔧 업그레이드 가이드 (나중에 갈아끼우기)

무료 동작을 위해 아래 항목은 **주석 처리/대체 구현**되어 있습니다. 필요할 때 키만 끼우면 됩니다.

### 1) 🔊 녹화 파일에 사람 목소리 넣기(TTS) — *권장 1순위*
파일: [`src/engine/tts.js`](src/engine/tts.js)

- **현재(무료·기본 `TTS_MODE = 'off'`)**: 녹화 영상에는 **음악 + 효과음 + 단어 강조(노래방) + 자막**이 들어갑니다.
  영어 **발음**은 `▶ 미리보기`에서 **브라우저 내장 음성(Web Speech API)** 으로 무료로 들려줍니다.
  (Web Speech는 기술적으로 녹화 트랙에 안정적으로 담기지 않아 미리보기 전용입니다.)
- **업그레이드(녹화 파일에도 음성)**: 자연스러운 사람 목소리가 필요하면 `TTS_MODE = 'cloud'` 로 바꾸고
  `cloudTTS()` 안의 **예시 A(Google Cloud TTS)** 또는 **예시 B(ElevenLabs)** 주석을 풀어 키를 넣으세요.
- **무료 로봇 음성 시도(실험적)**: `TTS_MODE = 'mespeak'` 로 바꾸면 meSpeak.js(eSpeak)를 CDN에서 받아
  오프라인 음성을 시도합니다. 키는 없어도 되지만 **브라우저/버전에 따라 초기화가 불안정**하며,
  실패하면 자동으로 음악만 들어갑니다.
  - Google Cloud TTS: `Neural2` 보이스, 월 일정량 무료 → 이후 종량제
  - ElevenLabs: 가장 자연스러움(아동 친화 보이스 다양), 무료 체험 후 유료
- ⚠️ **보안**: API 키를 프런트엔드에 직접 두면 노출됩니다. 실제 서비스에서는
  작은 **서버리스 프록시 함수**(Vercel/Netlify Functions, Cloudflare Workers)를 만들어
  거기서 키를 보관하고 호출하세요. (`.env` 의 `VITE_*` 변수도 빌드에 포함되어 노출됨)

### 2) ☁️ 구글 로그인 + 클라우드 저장(Firebase)
파일: [`src/firebase/config.js`](src/firebase/config.js), [`src/firebase/store.js`](src/firebase/store.js)

여러 기기에서 진도를 동기화하거나 구글 로그인을 쓰려면:
1. <https://console.firebase.google.com> 에서 프로젝트 생성 → 웹 앱 추가
2. `firebaseConfig` 값을 `src/firebase/config.js` 에 붙여넣기
3. **Authentication → Google** 로그인 사용 설정
4. **Firestore Database** 생성(테스트 모드로 시작 가능)
5. `config.js` 의 `FIREBASE_ENABLED = true` 로 변경
   - Firebase SDK는 gstatic **CDN(ESM)** 에서 자동 로드되므로 **npm 설치가 필요 없습니다.**
6. 운영 시 Firestore **보안 규칙**으로 본인 문서(`progress/{uid}`)만 읽기/쓰기 하도록 제한하세요.

### 3) 🎬 더 좋은 영상 품질 / 보장된 MP4
- **현재**: 브라우저 `MediaRecorder` 로 실시간 녹화. 크롬에서는 대부분 MP4로 저장됩니다.
- 만약 WebM으로 저장됐는데 **MP4가 꼭 필요**하면:
  - 가장 쉬움: 무료 도구로 변환 (예: `ffmpeg -i input.webm -c:v libx264 -c:a aac output.mp4`)
  - 앱에 내장하려면 [`ffmpeg.wasm`](https://github.com/ffmpegwasm/ffmpeg.wasm) 추가
    → `vite.config.js` 상단 주석의 **COOP/COEP 헤더**를 켜야 합니다(SharedArrayBuffer 필요).
- **AI 이미지/영상 배경**(예: 실제 동물의 숲 풍 일러스트, Runway/Pika 등)으로 바꾸고 싶다면
  배경 렌더러([`src/engine/backgrounds.js`](src/engine/backgrounds.js))를 이미지/영상 합성으로 교체하세요. (유료 API)

### 4) 🤖 더 풍부한 스토리라인 (LLM)
[`src/engine/storyline.js`](src/engine/storyline.js) 의 장면 구성을 Claude API 등으로 생성하면
문장마다 더 다양한 상황극을 만들 수 있습니다. (Anthropic API 키 필요)

### 5) ⏰ 매일 자동 생성/업로드
브라우저 녹화 특성상 완전 자동 업로드는 별도 백엔드가 필요합니다.
- 영상 생성: 위 ffmpeg.wasm 또는 서버측 렌더러(Remotion 등)
- 자동 업로드: YouTube Data API / Instagram Graph API + 스케줄러(크론)

---

## 폴더 구조

```
src/
  App.jsx                  # 메인 UI(옵션 선택·미리보기·생성·학습 모음)
  data/
    curriculum.js          # 레벨 1~5 영어 문장 100개
    concepts.js            # 배경/캐릭터/테마/음악/길이 + 랜덤조합
  firebase/
    config.js              # Firebase 설정(기본 비활성)
    store.js               # 진도 저장(localStorage ↔ Firebase) + 추천 로직
  engine/
    storyline.js           # 문장 → 타임라인(장면 계획)
    backgrounds.js         # 배경 벡터 드로잉 4종
    characters.js          # 캐릭터 벡터 드로잉 4종
    render.js              # 매 프레임 합성(배경+캐릭터+자막)
    audio.js               # Web Audio 음악·효과음 합성 + 녹화 오디오
    tts.js                 # 음성(무료 meSpeak / 유료 클라우드 슬롯)
    recorder.js            # MediaRecorder(MP4 우선, WebM 폴백)
    videoFactory.js        # 생성·미리보기 오케스트레이터
```

---

## 자주 묻는 질문

- **영상 생성이 30~60초나 걸려요** → `MediaRecorder` 는 실시간 녹화 방식이라 영상 길이만큼 걸립니다. (정상)
- **녹화 영상에 목소리가 없어요** → 기본값은 *음악+단어강조+자막*입니다. 발음은 미리보기에서 들리고, 녹화 파일에도 음성을 넣으려면 위 *업그레이드 1)* 참고.
- **미리보기 음성이 안 들려요** → 옵션의 "미리보기에서 영어 음성 듣기"를 켜고, 브라우저(크롬)에 영어 음성팩이 있는지 확인하세요.
- **소리가 녹화에 안 들어가요** → 영상 생성은 반드시 **버튼 클릭(사용자 제스처)** 후 시작되어야 오디오가 캡처됩니다. 새로고침 후 다시 시도하세요.
- **iOS 사파리에서 안 돼요** → MediaRecorder 호환성 문제일 수 있습니다. 데스크톱 크롬을 권장합니다.
