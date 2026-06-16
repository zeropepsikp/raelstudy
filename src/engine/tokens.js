// ============================================================================
//  토큰 관리 (통합) — 사진=Hugging Face / 영상=Kling·Veo·zsky
//  ---------------------------------------------------------------------------
//  공용 토큰: 빌드 시 환경변수(VITE_*)로 주입 (로컬=.env.development.local, 배포=Actions Secrets)
//  내 토큰  : 사용자가 입력 → localStorage (브라우저에만 저장)
//  모드(공용/개인)는 전역으로 토글합니다.
// ============================================================================

export const PROVIDER_INFO = {
  hf:    { label: 'Hugging Face', short: 'HF',    console: 'https://huggingface.co/settings/tokens', secret: 'HUG_FACE_API_KEY' },
  kling: { label: 'Kling AI',     short: 'Kling', console: 'https://app.klingai.com',                 secret: 'KLING_API_KEY' },
  veo:   { label: 'Google Veo 3.1', short: 'Veo', console: 'https://aistudio.google.com/apikey',      secret: 'VEO_API_KEY' },
  zsky:  { label: 'zsky AI',      short: 'zsky',  console: '',                                          secret: 'ZSKY_API_KEY' },
};

// 모드별 사용하는 제공자(영상은 좌→우 순서로 폴백)
export const MODE_PROVIDERS = { image: ['hf'], video: ['kling', 'veo', 'zsky'] };

// 빌드 시 주입되는 공용 토큰 (env)
const ENV = {
  hf: import.meta.env.VITE_HF_TOKEN || '',
  kling: import.meta.env.VITE_KLING_TOKEN || '',
  veo: import.meta.env.VITE_VEO_TOKEN || '',
  zsky: import.meta.env.VITE_ZSKY_TOKEN || '',
};

const LS_MODE = 'token_mode';            // 'public' | 'mine'
const LS_TOK = (p) => `tok_${p}`;

export function getMode() {
  try { const m = localStorage.getItem(LS_MODE); if (m === 'public' || m === 'mine') return m; } catch { /* ignore */ }
  return 'public';
}
export function setMode(m) {
  try { localStorage.setItem(LS_MODE, m === 'mine' ? 'mine' : 'public'); } catch { /* ignore */ }
}

// 공백/줄바꿈 제거 (GitHub Secret 붙여넣기 시 끝에 \n 이 들어가면 401 나는 문제 방지)
export function envToken(p) { return (ENV[p] || '').trim(); }
export function hasPublic(p) { return !!envToken(p); }
export function getMyToken(p) {
  try { return (localStorage.getItem(LS_TOK(p)) || '').trim(); } catch { return ''; }
}
export function setMyToken(p, t) {
  try {
    if (t && t.trim()) localStorage.setItem(LS_TOK(p), t.trim());
    else localStorage.removeItem(LS_TOK(p));
  } catch { /* ignore */ }
}

// 실제 사용할 토큰 (모드에 따라 우선순위) — 항상 trim 된 값 반환
export function getToken(p) {
  const raw = getMode() === 'mine' ? (getMyToken(p) || envToken(p)) : (envToken(p) || getMyToken(p));
  return (raw || '').trim();
}
export function hasToken(p) { return !!getToken(p); }
