// ============================================================================
//  Firebase 설정 (선택 사항 / 기본 비활성)
//  ---------------------------------------------------------------------------
//  ▶ 기본: 로그인 없이 localStorage 에 진도 저장 (완전 무료, 설정 불필요).
//  ▶ 구글 로그인 + Firestore 동기화를 쓰려면 config 만 채우면 자동 활성화됩니다.
//
//  config 를 넣는 방법은 둘 중 택1:
//   (A) GitHub Actions Secret 사용 (퍼블릭 레포에서 소스에 안 보이게):
//       - 시크릿 이름: GOOGLE_FIRE_BASE
//       - 값: firebaseConfig "객체를 JSON 한 줄"로. 예)
//         {"apiKey":"AIza...","authDomain":"app.firebaseapp.com","projectId":"app","storageBucket":"app.appspot.com","messagingSenderId":"123","appId":"1:123:web:abc"}
//       - 워크플로가 VITE_FIREBASE_CONFIG 로 주입합니다. (로컬은 .env.development.local 에 같은 이름으로)
//   (B) 그냥 코드에 직접: 아래 FALLBACK_CONFIG 에 붙여넣기 (Firebase 웹 config 는 비밀이 아니라 안전).
//
//  ※ apiKey 는 "비밀번호"가 아니라 프로젝트 식별자라 노출돼도 됩니다.
//    실제 보안은 Firestore 보안 규칙 + Authentication 의 "승인된 도메인"(GitHub Pages 도메인 추가)으로 합니다.
//
//  콘솔에서 할 일: Authentication → Google 로그인 켜기 / Firestore Database 생성 /
//    Authentication → Settings → Authorized domains 에 zeropepsikp.github.io 추가.
// ============================================================================

// (B) 코드에 직접 넣고 싶을 때만 사용. 비워두면 (A) 시크릿/env 를 씁니다.
const FALLBACK_CONFIG = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  storageBucket: '',
  messagingSenderId: '',
  appId: '',
};

// (A) env(Actions Secret GOOGLE_FIRE_BASE → VITE_FIREBASE_CONFIG) 우선
let fromEnv = null;
try {
  const raw = import.meta.env.VITE_FIREBASE_CONFIG;
  if (raw && raw.trim()) fromEnv = JSON.parse(raw);
} catch (e) {
  console.warn('[firebase] VITE_FIREBASE_CONFIG JSON 파싱 실패 — 형식을 확인하세요(JSON 한 줄).', e);
}

export const firebaseConfig = fromEnv && fromEnv.apiKey ? fromEnv : FALLBACK_CONFIG;

// apiKey 가 채워져 있으면 자동 활성화
export const FIREBASE_ENABLED = !!firebaseConfig.apiKey;
