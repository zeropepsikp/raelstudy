// ============================================================================
//  녹화기 — 캔버스(영상) + Web Audio(오디오) 스트림을 합쳐 MediaRecorder로 녹화.
//  포맷: MP4(H.264/AAC) 우선 → 미지원 브라우저는 WebM 로 자동 폴백.
//   · 유튜브 쇼츠: MP4/WebM 모두 업로드 가능
//   · 인스타 릴스: MP4 권장(필수에 가까움) → 가능하면 MP4로 저장됨
//  (확장자/마임타입은 결과 객체의 ext/mime 으로 확인)
// ============================================================================

const MIME_PREFS = [
  'video/mp4;codecs=avc1.42E01E,mp4a.40.2', // H.264 + AAC (양 플랫폼 호환 최고)
  'video/mp4;codecs=avc1',
  'video/mp4',
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm',
];

export function pickMime() {
  if (typeof MediaRecorder === 'undefined') return '';
  for (const m of MIME_PREFS) {
    if (MediaRecorder.isTypeSupported(m)) return m;
  }
  return '';
}

export function createRecorder(canvas, audioStream, { fps = 30, bitrate = 8_000_000 } = {}) {
  const mime = pickMime();
  const ext = mime.includes('mp4') ? 'mp4' : 'webm';
  const videoStream = canvas.captureStream(fps);
  const tracks = [...videoStream.getVideoTracks()];
  if (audioStream) tracks.push(...audioStream.getAudioTracks());
  const stream = new MediaStream(tracks);

  const opts = { videoBitsPerSecond: bitrate };
  if (mime) opts.mimeType = mime;
  const rec = new MediaRecorder(stream, opts);
  const chunks = [];
  rec.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  return {
    mime,
    ext,
    start() {
      rec.start(1000); // 1초마다 청크 수집(긴 영상 안정성)
    },
    stop() {
      return new Promise((resolve) => {
        rec.onstop = () => {
          videoStream.getTracks().forEach((t) => t.stop());
          resolve(new Blob(chunks, { type: mime || 'video/webm' }));
        };
        rec.stop();
      });
    },
  };
}
