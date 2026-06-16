// ============================================================================
//  TTS (음성 합성) 모듈
//  ---------------------------------------------------------------------------
//  ▶ 기본값('off'): 녹화 파일에는 "음악 + 효과음 + 단어 강조(노래방) + 자막"만 넣습니다.
//     - 100% 무료·안정적. 영어 음성은 미리보기에서 브라우저 내장 음성(Web Speech)으로 들려줍니다.
//  ▶ 'cloud'(권장 업그레이드): 자연스러운 유료 TTS(Google / ElevenLabs / Azure)로
//     녹화 파일에도 사람 목소리를 넣습니다. 아래 cloudTTS() 주석을 풀고 키를 넣으세요.
//  ▶ 'mespeak'(실험적·무료): meSpeak.js(eSpeak)를 CDN에서 불러와 오프라인 로봇 음성을 시도합니다.
//     키는 필요 없지만 브라우저/버전에 따라 초기화가 불안정합니다. 실패 시 자동으로 음악만 사용.
//  (자세한 비교/설정은 README "업그레이드" 참고)
// ============================================================================

export const TTS_MODE = 'off'; // 'off' | 'cloud' | 'mespeak'

// 1.9.x 의 mespeak.full.js 는 설정+영어(en-us) 음성이 내장된 자체 완결 빌드입니다.
// (최초 1회 약 4.9MB 다운로드 후 브라우저에 캐시됨)
const MESPEAK_BASE = 'https://cdn.jsdelivr.net/npm/mespeak@1.9.6';

let meSpeakPromise = null;
let meSpeakFailed = false;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('script load error: ' + src));
    document.head.appendChild(s);
  });
}

function waitUntil(cond, timeoutMs = 8000, stepMs = 100) {
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      if (cond()) return resolve(true);
      if (Date.now() - start > timeoutMs) return resolve(false);
      setTimeout(tick, stepMs);
    };
    tick();
  });
}

async function ensureMeSpeak() {
  if (meSpeakFailed) return null;
  if (meSpeakPromise) return meSpeakPromise;
  meSpeakPromise = (async () => {
    await loadScript(`${MESPEAK_BASE}/mespeak.full.js`);
    const ms = window.meSpeak;
    if (!ms) throw new Error('meSpeak global not found');
    // 설정/음성 JSON을 받아 객체로 로드 (이 빌드는 URL 인자를 지원하지 않음)
    const [config, voice] = await Promise.all([
      fetch(`${MESPEAK_BASE}/mespeak_config.json`).then((r) => r.json()),
      fetch(`${MESPEAK_BASE}/voices/en/en-us.json`).then((r) => r.json()),
    ]);
    ms.loadConfig(config);
    ms.loadVoice(voice);
    const ok = await waitUntil(() => ms.isConfigLoaded?.() && ms.isVoiceLoaded?.());
    if (!ok) throw new Error('meSpeak init timeout (이 빌드는 일부 브라우저에서 초기화가 불안정합니다)');
    return ms;
  })().catch((e) => {
    console.warn('[tts] meSpeak 사용 불가 → 음성 없이 음악만 사용합니다.', e);
    meSpeakFailed = true;
    return null;
  });
  return meSpeakPromise;
}

/**
 * 문장을 음성 AudioBuffer 로 합성. 실패하면 null(=무음) 반환.
 * @param {string} text
 * @param {AudioContext} audioCtx
 * @param {{speed?:number,pitch?:number}} opts
 * @returns {Promise<AudioBuffer|null>}
 */
export async function synthToBuffer(text, audioCtx, opts = {}) {
  if (TTS_MODE === 'off') return null;
  if (TTS_MODE === 'cloud') return cloudTTS(text, audioCtx, opts);

  const ms = await ensureMeSpeak();
  if (!ms) return null;
  try {
    const wav = ms.speak(text, {
      rawdata: 'arraybuffer',
      speed: opts.speed ?? 145, // 단어 천천히
      pitch: opts.pitch ?? 60,
      amplitude: 100,
      wordgap: 1,
    });
    if (!wav) return null;
    return await audioCtx.decodeAudioData(wav.slice(0));
  } catch (e) {
    console.warn('[tts] speak 실패', e);
    return null;
  }
}

// ---------------------------------------------------------------------------
//  업그레이드 슬롯: 자연스러운 유료 TTS
//  키를 넣고 TTS_MODE='cloud' 로 바꾸면 동작합니다.
//  ⚠️ API 키를 프런트엔드에 직접 두면 노출됩니다. 실제 서비스에서는
//     작은 서버리스 함수(프록시)를 거쳐 호출하세요. (README 참고)
// ---------------------------------------------------------------------------
async function cloudTTS(text, audioCtx /*, opts */) {
  // ---- 예시 A) Google Cloud Text-to-Speech ----
  // const KEY = import.meta.env.VITE_GOOGLE_TTS_KEY;
  // const res = await fetch(`https://texttospeech.googleapis.com/v1/text:synthesize?key=${KEY}`, {
  //   method: 'POST',
  //   headers: { 'Content-Type': 'application/json' },
  //   body: JSON.stringify({
  //     input: { text },
  //     voice: { languageCode: 'en-US', name: 'en-US-Neural2-F' },
  //     audioConfig: { audioEncoding: 'MP3', speakingRate: 0.9 },
  //   }),
  // });
  // const { audioContent } = await res.json();
  // const bytes = Uint8Array.from(atob(audioContent), (c) => c.charCodeAt(0));
  // return await audioCtx.decodeAudioData(bytes.buffer);

  // ---- 예시 B) ElevenLabs ----
  // const KEY = import.meta.env.VITE_ELEVENLABS_KEY;
  // const VOICE = 'EXAVITQu4vr4xnSDxMaL';
  // const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}`, {
  //   method: 'POST',
  //   headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' },
  //   body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
  // });
  // return await audioCtx.decodeAudioData(await res.arrayBuffer());

  console.warn('[tts] cloud 모드가 켜져 있지만 구현이 주석 처리되어 있습니다. (README 참고)');
  return null;
}

// ---------------------------------------------------------------------------
//  미리보기 전용: Web Speech API (브라우저 내장, 무료). 녹화에는 포함되지 않음.
// ---------------------------------------------------------------------------
export function speakPreview(text, opts = {}) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = opts.rate ?? 0.9;
    u.pitch = opts.pitch ?? 1.15;
    window.speechSynthesis.speak(u);
  } catch {
    /* 무시 */
  }
}

export function cancelPreviewSpeech() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* 무시 */
  }
}
