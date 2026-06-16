// ============================================================================
//  이미지 생성 — Hugging Face Inference (FLUX.1-schnell, 무료)
//  ---------------------------------------------------------------------------
//  ⚠️ 보안: 이 앱은 GitHub Pages(정적/공개) 호스팅이라, 토큰을 코드에 넣어 빌드하면
//     누구나 볼 수 있게 됩니다. 그래서 토큰은 "코드에 넣지 않고" 아래 우선순위로 읽습니다:
//       1) 브라우저에 입력해 저장한 값(localStorage 'hf_token')  ← 배포본에서 권장
//       2) 로컬 개발용 .env.development.local 의 VITE_HF_TOKEN   ← dev 에서만, 빌드에 미포함
//     (자세한 내용은 README "Hugging Face 토큰" 참고)
// ============================================================================

// 모델은 여기서 교체 가능. FLUX.1-schnell = 빠르고 귀여운 3D/일러스트에 적합(무료).
const MODEL = 'black-forest-labs/FLUX.1-schnell';
const ENDPOINT = `https://router.huggingface.co/hf-inference/models/${MODEL}`;

const LS_KEY = 'hf_token';

export function getToken() {
  try {
    const t = localStorage.getItem(LS_KEY);
    if (t && t.trim()) return t.trim();
  } catch { /* ignore */ }
  // dev 전용(.env.development.local). 프로덕션 빌드에는 포함되지 않음.
  return import.meta.env.VITE_HF_TOKEN || '';
}
export function setToken(t) {
  try {
    if (t && t.trim()) localStorage.setItem(LS_KEY, t.trim());
    else localStorage.removeItem(LS_KEY);
  } catch { /* ignore */ }
}
export function hasToken() {
  return !!getToken();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 프롬프트 → 세로 이미지(ImageBitmap + objectURL).
 * 503(모델 로딩 중)·429(혼잡) 는 잠시 후 재시도.
 */
export async function generateImage(prompt, { width = 768, height = 1344, signal, retries = 3 } = {}) {
  const token = getToken();
  if (!token) {
    const err = new Error('NO_TOKEN');
    err.code = 'NO_TOKEN';
    throw err;
  }

  const body = JSON.stringify({
    inputs: prompt,
    parameters: { width, height },
  });

  for (let attempt = 0; attempt <= retries; attempt++) {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'image/jpeg' },
      body,
      signal,
    });

    if (res.ok) {
      const blob = await res.blob();
      if (!blob.type.startsWith('image')) {
        // 가끔 JSON 에러가 200 비슷하게 올 때 방어
        const txt = await blob.text().catch(() => '');
        throw new Error('이미지 응답이 아닙니다: ' + txt.slice(0, 120));
      }
      const url = URL.createObjectURL(blob);
      const bitmap = await createImageBitmap(blob);
      return { url, bitmap, blob };
    }

    // 모델 로딩(503) / 혼잡(429) → 대기 후 재시도
    if ((res.status === 503 || res.status === 429) && attempt < retries) {
      let wait = 3000 * (attempt + 1);
      try {
        const j = await res.json();
        if (j.estimated_time) wait = Math.min(20000, j.estimated_time * 1000);
      } catch { /* ignore */ }
      await sleep(wait);
      continue;
    }

    let msg = `HF ${res.status}`;
    try { msg += ': ' + (await res.text()).slice(0, 160); } catch { /* ignore */ }
    if (res.status === 401 || res.status === 403) {
      const err = new Error('BAD_TOKEN');
      err.code = 'BAD_TOKEN';
      throw err;
    }
    throw new Error(msg);
  }
  throw new Error('이미지 생성 재시도 초과');
}

/**
 * 스토리의 모든 페이지 이미지를 순차 생성. 페이지마다 onProgress(index, total) 호출.
 * 한 장 실패해도 나머지는 계속 진행(실패한 페이지는 image=null).
 */
export async function generateStoryImages(story, artSuffix, { onProgress = () => {}, onImage = () => {}, signal } = {}) {
  const total = story.pages.length;
  const images = [];
  for (let i = 0; i < total; i++) {
    onProgress(i, total);
    const fullPrompt = `${story.pages[i].prompt}, ${artSuffix}, ${story.style.tail}`;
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
