// ============================================================================
//  이미지 생성 — Hugging Face Inference (FLUX.1-schnell, 무료)
//  + 토큰 모드(공용/개인) + 사용량(레이트리밋) 추적 + 안전/품질 프롬프트
//  ---------------------------------------------------------------------------
//  토큰 우선순위:
//    - 모드 'public': 공용 토큰(src/config/userToken.js) → (개발 시 .env 폴백)
//    - 모드 'mine'  : 내 토큰(localStorage 'hf_token') → (개발 시 .env 폴백)
//  공개 빌드(docs/)에는 .env 토큰이 포함되지 않습니다. (README 참고)
// ============================================================================

import { PUBLIC_HF_TOKEN } from '../config/userToken.js';

const MODEL = 'black-forest-labs/FLUX.1-schnell';
const ENDPOINT = `https://router.huggingface.co/hf-inference/models/${MODEL}`;
const WHOAMI = 'https://huggingface.co/api/whoami-v2';

const LS_TOKEN = 'hf_token';
const LS_MODE = 'hf_token_mode'; // 'public' | 'mine'

// 어린이용 안전 + 품질 + 물리/해부학 오류 방지 (긍정 프롬프트 꼬리)
const QUALITY_TAIL =
  'wholesome, child-friendly, G-rated, innocent and safe for young children, ' +
  'correct natural anatomy, well-formed body, two eyes, proper limbs, ' +
  'accessories worn correctly in the right place (never in the mouth), ' +
  'clean simple cozy background, soft warm lighting, high quality, cute';

// 부적절/기괴/오류 방지 (네거티브 프롬프트)
const NEGATIVE =
  'nsfw, nude, naked, sexual, suggestive, lingerie, cleavage, revealing, ' +
  'violence, blood, gore, weapon, scary, horror, creepy, disturbing, ' +
  'deformed, distorted, mutated, malformed, disfigured, extra limbs, extra fingers, ' +
  'fused limbs, missing limbs, bad anatomy, object in mouth, ribbon in mouth, choking, ' +
  'text, words, letters, watermark, signature, logo, ugly, low quality, blurry';

const PUBLIC_AVAILABLE = !!(PUBLIC_HF_TOKEN || '').trim();

export function hasPublicToken() {
  return PUBLIC_AVAILABLE;
}
export function getTokenMode() {
  try {
    const m = localStorage.getItem(LS_MODE);
    if (m === 'public' || m === 'mine') return m;
  } catch { /* ignore */ }
  return PUBLIC_AVAILABLE ? 'public' : 'mine';
}
export function setTokenMode(mode) {
  try { localStorage.setItem(LS_MODE, mode === 'public' ? 'public' : 'mine'); } catch { /* ignore */ }
}

function envToken() {
  return import.meta.env.VITE_HF_TOKEN || '';
}
export function getToken() {
  const mode = getTokenMode();
  if (mode === 'mine') {
    let t = '';
    try { t = (localStorage.getItem(LS_TOKEN) || '').trim(); } catch { /* ignore */ }
    return t || envToken();
  }
  return (PUBLIC_HF_TOKEN || '').trim() || envToken();
}
export function getMyToken() {
  try { return (localStorage.getItem(LS_TOKEN) || '').trim(); } catch { return ''; }
}
export function setMyToken(t) {
  try {
    if (t && t.trim()) localStorage.setItem(LS_TOKEN, t.trim());
    else localStorage.removeItem(LS_TOKEN);
  } catch { /* ignore */ }
}
export function hasToken() {
  return !!getToken();
}

// ---------------------------------------------------------------------------
//  사용량(레이트리밋) 추적 — HF 응답 헤더에서 읽어옴 (HF는 커스텀 헤더를 CORS 노출함)
// ---------------------------------------------------------------------------
let lastUsage = null;
const usageListeners = new Set();
export function onUsage(cb) { usageListeners.add(cb); return () => usageListeners.delete(cb); }
export function getLastUsage() { return lastUsage; }

function toNum(v) { if (v == null || v === '') return null; const n = Number(v); return isNaN(n) ? null : n; }
function parseReset(v) {
  if (v == null || v === '') return null;
  const n = Number(v);
  if (!isNaN(n)) {
    if (n > 1e12) return new Date(n);          // unix ms
    if (n > 1e9) return new Date(n * 1000);    // unix sec
    return new Date(Date.now() + n * 1000);    // 남은 초(retry-after 등)
  }
  const d = new Date(v);                        // HTTP-date
  return isNaN(d.getTime()) ? null : d;
}
function captureUsage(res) {
  const h = res.headers;
  const get = (...ns) => { for (const n of ns) { const v = h.get(n); if (v != null && v !== '') return v; } return null; };
  const limit = get('x-ratelimit-limit', 'ratelimit-limit', 'x-ratelimit-limit-requests', 'x-ratelimit-limit-images');
  const remaining = get('x-ratelimit-remaining', 'ratelimit-remaining', 'x-ratelimit-remaining-requests', 'x-ratelimit-remaining-images');
  const resetRaw = get('x-ratelimit-reset', 'ratelimit-reset', 'x-ratelimit-reset-requests', 'x-ratelimit-reset-images', 'retry-after');
  const hasData = !!(limit || remaining || resetRaw);
  lastUsage = {
    hasData,
    limit: toNum(limit),
    remaining: toNum(remaining),
    reset: parseReset(resetRaw),
    raw: { limit, remaining, reset: resetRaw },
    at: Date.now(),
  };
  usageListeners.forEach((cb) => { try { cb(lastUsage); } catch { /* ignore */ } });
  return lastUsage;
}

// 토큰 유효성 확인 (whoami-v2). { ok, name, reason }
export async function checkToken() {
  const t = getToken();
  if (!t) return { ok: false, reason: 'no_token' };
  try {
    const r = await fetch(WHOAMI, { headers: { Authorization: `Bearer ${t}` } });
    if (r.ok) {
      const j = await r.json();
      return { ok: true, name: j.name || j.fullname || '사용자', body: j };
    }
    return { ok: false, reason: r.status === 401 ? 'invalid' : `http_${r.status}` };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function generateImage(prompt, { width = 768, height = 1344, signal, retries = 3 } = {}) {
  const token = getToken();
  if (!token) { const e = new Error('NO_TOKEN'); e.code = 'NO_TOKEN'; throw e; }

  const body = JSON.stringify({
    inputs: prompt,
    parameters: { width, height, negative_prompt: NEGATIVE },
  });

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'image/jpeg' },
      body,
      signal,
    });
    captureUsage(res); // 매 응답마다 사용량 갱신

    if (res.ok) {
      const blob = await res.blob();
      if (!blob.type.startsWith('image')) {
        const txt = await blob.text().catch(() => '');
        throw new Error('이미지 응답이 아닙니다: ' + txt.slice(0, 120));
      }
      const url = URL.createObjectURL(blob);
      const bitmap = await createImageBitmap(blob);
      return { url, bitmap, blob };
    }

    if ((res.status === 503 || res.status === 429) && attempt < retries) {
      let wait = 3000 * (attempt + 1);
      try { const j = await res.json(); if (j.estimated_time) wait = Math.min(20000, j.estimated_time * 1000); } catch { /* ignore */ }
      await sleep(wait);
      continue;
    }

    if (res.status === 401 || res.status === 403) { const e = new Error('BAD_TOKEN'); e.code = 'BAD_TOKEN'; throw e; }
    let msg = `HF ${res.status}`;
    try { msg += ': ' + (await res.text()).slice(0, 160); } catch { /* ignore */ }
    throw new Error(msg);
  }
  throw new Error('이미지 생성 재시도 초과');
}

export async function generateStoryImages(story, artSuffix, { onProgress = () => {}, onImage = () => {}, signal } = {}) {
  const total = story.pages.length;
  const images = [];
  for (let i = 0; i < total; i++) {
    onProgress(i, total);
    const fullPrompt = `${story.pages[i].prompt}, ${artSuffix}, ${story.style.tail}, ${QUALITY_TAIL}`;
    try {
      const img = await generateImage(fullPrompt, { signal });
      images.push(img);
      onImage(i, img);
    } catch (e) {
      if (e.code === 'NO_TOKEN' || e.code === 'BAD_TOKEN' || e.name === 'AbortError') throw e;
      console.warn('[imagegen] 페이지', i + 1, '실패:', e.message);
      images.push(null);
      onImage(i, null);
    }
  }
  onProgress(total, total);
  return images;
}
