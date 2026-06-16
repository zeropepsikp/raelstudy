// ============================================================================
//  진도 저장소 (Progress Store)
//  - 기본: localStorage (무료, 로그인 불필요)
//  - 선택: Firebase Auth(Google) + Firestore  (config.js 에서 활성화)
//  앱 코드는 이 모듈만 호출하면 되고, 백엔드 전환은 여기서 흡수합니다.
// ============================================================================

import { CURRICULUM, COUNT_PER_LEVEL, TOTAL_COUNT } from '../data/curriculum.js';
import { FIREBASE_ENABLED, firebaseConfig } from './config.js';

const emptyProgress = () => ({ completed: {}, history: [] });
const todayStr = () => new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
//  로컬(localStorage) 백엔드 — 기본값
// ---------------------------------------------------------------------------
const LS_KEY = (profile) => `english_shorts_progress_v1::${profile || 'guest'}`;

const localBackend = {
  kind: 'local',
  async load(uid) {
    try {
      return JSON.parse(localStorage.getItem(LS_KEY(uid))) || emptyProgress();
    } catch {
      return emptyProgress();
    }
  },
  async save(uid, data) {
    localStorage.setItem(LS_KEY(uid), JSON.stringify(data));
  },
};

// ---------------------------------------------------------------------------
//  Firebase 백엔드 — config.js 에서 FIREBASE_ENABLED=true 일 때만 동적 로드
//  (firebase 패키지가 없으면 절대 로드되지 않으므로 무료 빌드에 영향 없음)
// ---------------------------------------------------------------------------
function createFirebaseBackend() {
  let _fb = null; // { app, auth, db, fns }
  // Firebase 모듈을 gstatic CDN(ESM)에서 직접 로드 → npm 설치 불필요, 빌드에 영향 없음.
  // 버전을 올리려면 아래 숫자만 바꾸세요.
  const FB = 'https://www.gstatic.com/firebasejs/10.12.0';
  async function ensure() {
    if (_fb) return _fb;
    const appMod = await import(/* @vite-ignore */ `${FB}/firebase-app.js`);
    const authMod = await import(/* @vite-ignore */ `${FB}/firebase-auth.js`);
    const fsMod = await import(/* @vite-ignore */ `${FB}/firebase-firestore.js`);
    const app = appMod.initializeApp(firebaseConfig);
    const auth = authMod.getAuth(app);
    const db = fsMod.getFirestore(app);
    _fb = { app, auth, db, authMod, fsMod };
    return _fb;
  }
  return {
    kind: 'firebase',
    async onAuth(cb) {
      const { auth, authMod } = await ensure();
      return authMod.onAuthStateChanged(auth, (u) =>
        cb(u ? { uid: u.uid, name: u.displayName || u.email || '사용자' } : null)
      );
    },
    async signIn() {
      const { auth, authMod } = await ensure();
      const provider = new authMod.GoogleAuthProvider();
      const res = await authMod.signInWithPopup(auth, provider);
      const u = res.user;
      return { uid: u.uid, name: u.displayName || u.email, anonymous: false };
    },
    async signOut() {
      const { auth, authMod } = await ensure();
      await authMod.signOut(auth);
    },
    async load(uid) {
      const { db, fsMod } = await ensure();
      const ref = fsMod.doc(db, 'progress', uid);
      const snap = await fsMod.getDoc(ref);
      return snap.exists() ? snap.data() : emptyProgress();
    },
    async save(uid, data) {
      const { db, fsMod } = await ensure();
      const ref = fsMod.doc(db, 'progress', uid);
      await fsMod.setDoc(ref, data, { merge: true });
    },
  };
}

const firebaseBackend = FIREBASE_ENABLED ? createFirebaseBackend() : null;
export const usingFirebase = FIREBASE_ENABLED;

// ---------------------------------------------------------------------------
//  세션 — 로그인 상태에 따라 백엔드/uid 선택
//   · 로그인(Firebase) → Firestore(progress/{uid})
//   · 비로그인/게스트  → localStorage('guest')
// ---------------------------------------------------------------------------
let session = { backend: localBackend, uid: 'guest' };
export function selectSession(user) {
  session = user && firebaseBackend ? { backend: firebaseBackend, uid: user.uid } : { backend: localBackend, uid: 'guest' };
  return session;
}

// 로그인 상태 구독 (Firebase 미설정이면 즉시 null 통보)
export function subscribeAuth(cb) {
  if (!firebaseBackend) { cb(null); return () => {}; }
  let unsub = () => {};
  let cancelled = false;
  firebaseBackend.onAuth((u) => { if (!cancelled) cb(u); })
    .then((fn) => { if (cancelled) fn(); else unsub = fn; })
    .catch((e) => console.warn('[auth] 구독 실패', e));
  return () => { cancelled = true; unsub(); };
}
export async function signInGoogle() { if (!firebaseBackend) throw new Error('Firebase 미설정'); return firebaseBackend.signIn(); }
export async function signOutUser() { if (firebaseBackend) await firebaseBackend.signOut(); }

// ---------------------------------------------------------------------------
//  진도 로직 (백엔드 무관)
// ---------------------------------------------------------------------------

// 아직 안 한 문장 중 커리큘럼 순서상 가장 앞선 것 = "오늘 만들 문장"
export function nextSentence(progress) {
  const done = progress?.completed || {};
  const next = CURRICULUM.find((s) => !done[s.id]);
  const completedCount = Object.keys(done).length;

  // 레벨별로 몇 개 완료했는지
  const perLevelDone = {};
  for (const s of CURRICULUM) {
    if (done[s.id]) perLevelDone[s.level] = (perLevelDone[s.level] || 0) + 1;
  }

  if (!next) {
    return {
      sentence: null,
      completedCount,
      perLevelDone,
      message: `🎉 100문장을 모두 완성했어요! 멋진 영어 학습 모음이 완성됐습니다.`,
      finished: true,
    };
  }

  const levelDone = perLevelDone[next.level] || 0; // 이번 레벨에서 지금까지 끝낸 수
  const ordinal = next.index; // 이번 레벨에서 next 가 몇 번째인지 (1-based)
  const message =
    levelDone > 0
      ? `어제까지 Level ${next.level}의 ${levelDone}개 표현을 끝냈어요. 오늘은 ${ordinal}번째 표현입니다 — 여기서부터 영상 만드시면 됩니다! 👇`
      : `이제 Level ${next.level} 시작! 첫 번째 표현부터 영상 만들어 볼까요? 👇`;

  return { sentence: next, completedCount, perLevelDone, message, finished: false };
}

export async function loadProgress() {
  return session.backend.load(session.uid);
}

export async function markDone(sentence, meta = {}) {
  const data = await session.backend.load(session.uid);
  data.completed = data.completed || {};
  data.history = data.history || [];
  if (!data.completed[sentence.id]) {
    data.completed[sentence.id] = { date: todayStr(), ...meta };
    data.history.unshift({ id: sentence.id, en: sentence.en, ko: sentence.ko, level: sentence.level, date: todayStr(), ...meta });
  }
  await session.backend.save(session.uid, data);
  return data;
}

export async function undoDone(sentenceId) {
  const data = await session.backend.load(session.uid);
  if (data.completed) delete data.completed[sentenceId];
  if (data.history) data.history = data.history.filter((h) => h.id !== sentenceId);
  await session.backend.save(session.uid, data);
  return data;
}

export { TOTAL_COUNT, COUNT_PER_LEVEL };
