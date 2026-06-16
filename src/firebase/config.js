// ============================================================================
//  Firebase 설정 (선택 사항 / 기본 비활성)
//  ---------------------------------------------------------------------------
//  ▶ 지금은 로그인 없이 localStorage 에 진도가 저장됩니다 (완전 무료, 키 불필요).
//  ▶ 여러 기기에서 동기화하거나 구글 로그인을 쓰고 싶으면 아래를 채우세요:
//     1) https://console.firebase.google.com 에서 프로젝트 생성
//     2) 웹 앱 추가 → firebaseConfig 값 복사해서 아래에 붙여넣기
//     3) Authentication → Google 로그인 사용 설정
//     4) Firestore Database 생성 (테스트 모드로 시작 가능)
//     5) 아래 FIREBASE_ENABLED 를 true 로 변경
//        (Firebase SDK는 gstatic CDN에서 자동 로드되므로 npm 설치가 필요 없습니다)
//     (자세한 단계는 README.md 의 "업그레이드" 항목 참고)
// ============================================================================

export const FIREBASE_ENABLED = false; // ← 키를 넣은 뒤 true 로 바꾸세요

export const firebaseConfig = {
  apiKey: '',             // "AIza...."
  authDomain: '',         // "your-app.firebaseapp.com"
  projectId: '',          // "your-app"
  storageBucket: '',      // "your-app.appspot.com"
  messagingSenderId: '',  // "1234567890"
  appId: '',              // "1:1234567890:web:abcdef"
};
