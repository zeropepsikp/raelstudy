// ============================================================================
//  영상 클립 제공자 — Kling AI → Google Veo 3.1 → zsky AI (좌→우 순서 폴백)
//  ---------------------------------------------------------------------------
//  각 어댑터: async (prompt, { duration, token, signal }) => { url, blob }
//  - 한 제공자가 사용량 초과(QUOTA)/오류/미구현이면 다음 제공자로 자동 폴백.
//  - 세 제공자 모두 실패하면 ALL_FAILED.
//
//  ⚠️ 현재 상태: 세 영상 API는 (1) 서버사이드 호출, (2) 비동기 작업(수 분 폴링),
//     (3) 브라우저 CORS 미허용, (4) 유료/크레딧 기반 이라 정적 사이트에서 바로 호출이 어렵습니다.
//     그래서 실제 호출부는 "구조만 잡아 두고 주석/미구현(NOT_IMPLEMENTED)" 상태입니다.
//     키를 발급하고 (대개 작은 서버리스 프록시를 거쳐) 아래 TODO를 채우면 즉시 동작합니다.
//     (자세한 내용은 README "영상 제공자 연동" 참고)
// ============================================================================

import { getToken } from './tokens.js';

export const VIDEO_ORDER = ['kling', 'veo', 'zsky'];

const VIDEO_TAIL =
  'short looping animation, gentle smooth natural motion, cinematic, soft lighting, ' +
  'wholesome, child-friendly, G-rated, correct anatomy, no text';

function notImpl(name) { const e = new Error(`${name} 어댑터 미구현 (videoProviders.js TODO + API 키 필요)`); e.code = 'NOT_IMPLEMENTED'; return e; }

// --------------------------- Kling AI ---------------------------
async function klingGenerate(prompt, { duration, token, signal }) {
  // TODO: Kling API 연동 (예시 흐름)
  //  const create = await fetch('https://api.klingai.com/v1/videos/text2video', {
  //    method:'POST', headers:{ Authorization:`Bearer ${token}`, 'Content-Type':'application/json' },
  //    body: JSON.stringify({ prompt, duration, aspect_ratio:'9:16' }), signal });
  //  if (create.status===429) { const e=new Error('quota'); e.code='QUOTA'; throw e; }
  //  const { task_id } = await create.json();
  //  // 작업 완료까지 폴링 → 영상 URL 획득 → fetch 해서 blob
  //  ... return { url, blob };
  throw notImpl('Kling AI');
}

// --------------------------- Google Veo 3.1 ---------------------------
async function veoGenerate(prompt, { duration, token, signal }) {
  // TODO: Gemini API(Veo) 연동 (예시 흐름)
  //  const op = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/veo-3.1:predictLongRunning?key=${token}`, {
  //    method:'POST', headers:{ 'Content-Type':'application/json' },
  //    body: JSON.stringify({ instances:[{ prompt }], parameters:{ aspectRatio:'9:16', durationSeconds: duration } }), signal });
  //  if (op.status===429) { const e=new Error('quota'); e.code='QUOTA'; throw e; }
  //  // 장기 실행 작업 폴링 → 완료 시 video URI → fetch blob
  //  ... return { url, blob };
  throw notImpl('Google Veo 3.1');
}

// --------------------------- zsky AI ---------------------------
async function zskyGenerate(prompt, { duration, token, signal }) {
  // TODO: zsky AI 연동 (엔드포인트/스펙 확인 후 채우기)
  throw notImpl('zsky AI');
}

const ADAPTERS = { kling: klingGenerate, veo: veoGenerate, zsky: zskyGenerate };

// 한 장면용 클립을 순서대로 시도. onTry(provider), onResult(provider,{ok,code})
export async function generateClip(prompt, opts = {}, { onTry, onResult } = {}) {
  const attempts = [];
  for (const p of VIDEO_ORDER) {
    const token = getToken(p);
    if (!token) { attempts.push({ p, code: 'NO_TOKEN' }); onResult?.(p, { ok: false, code: 'NO_TOKEN' }); continue; }
    onTry?.(p);
    try {
      const clip = await ADAPTERS[p](prompt, { ...opts, token });
      onResult?.(p, { ok: true });
      return { ...clip, provider: p };
    } catch (e) {
      attempts.push({ p, code: e.code || 'ERROR', message: e.message });
      onResult?.(p, { ok: false, code: e.code || 'ERROR' });
      // QUOTA / ERROR / NOT_IMPLEMENTED → 다음 제공자
    }
  }
  const err = new Error('세 제공자(Kling→Veo→zsky) 모두 사용량 초과 또는 미설정/미구현입니다.');
  err.code = 'ALL_FAILED';
  err.attempts = attempts;
  throw err;
}

// 스토리 전체 장면 클립 생성
export async function generateStoryClips(story, styleSuffix, { onProgress = () => {}, onClip = () => {}, onTry = () => {}, signal } = {}) {
  const total = story.pages.length;
  const clips = [];
  for (let i = 0; i < total; i++) {
    onProgress(i, total);
    const prompt = `${story.pages[i].prompt}, ${styleSuffix}, ${VIDEO_TAIL}`;
    const clip = await generateClip(prompt, { duration: Math.round(story.pages[i].dur), signal }, { onTry: (p) => onTry(i, p) });
    clips.push(clip); onClip(i, clip);
  }
  onProgress(total, total);
  return clips;
}
