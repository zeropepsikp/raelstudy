import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 참고: ffmpeg.wasm 같은 SharedArrayBuffer 기반 트랜스코더를 나중에 붙이려면
// 아래 COOP/COEP 헤더가 필요합니다. 지금은 MediaRecorder만 쓰므로 불필요해서 꺼둡니다.
// (CDN 로딩을 막을 수 있어 기본 비활성)
export default defineConfig({
  plugins: [react()],
  // GitHub Pages(프로젝트 페이지: .../raelstudy/)에서도 경로가 깨지지 않도록 상대경로 사용
  base: './',
  // 빌드 결과(HTML/JS/CSS)를 docs/ 로 출력 → Pages에서 "main 브랜치 /docs" 선택만 하면 됨
  build: { outDir: 'docs' },
  server: { port: 5173, open: true },
});
