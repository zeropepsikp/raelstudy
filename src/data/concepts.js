// ============================================================================
//  옵션 카탈로그 (영어 동화 릴스 버전)
//  - 길이/배경/캐릭터 선택은 제거되었습니다. 길이는 스토리에 맞춰 20~40초로 자동 결정.
//  - 이미지는 Hugging Face(FLUX.1-schnell)로 생성하고, 아트 스타일만 고를 수 있습니다.
// ============================================================================

// 이미지 아트 스타일 (이미지 프롬프트에 붙는 접미사)
export const ART_STYLES = [
  {
    id: '3d',
    label: '🧸 포근한 3D',
    suffix:
      'cute cozy 3D render, Pixar-style 3d animation, kawaii, soft warm lighting, pastel colors, adorable, rounded shapes, highly detailed, wholesome children book illustration',
  },
  {
    id: 'felt',
    label: '🧶 펠트 인형',
    suffix:
      'cute needle-felted wool toy style, handmade plush, soft fuzzy texture, cozy, warm soft lighting, adorable, children book',
  },
  {
    id: 'watercolor',
    label: '🎨 수채화',
    suffix:
      'soft dreamy watercolor children book illustration, gentle pastel washes, cozy, warm, storybook, adorable',
  },
];

// 배경음악 무드 (Web Audio 합성, 저작권 0원)
export const MUSIC_MOODS = [
  { id: 'dreamy', label: '✨ 몽환적인', tempo: 78, scale: 'lydian', wave: 'sine' },
  { id: 'calm', label: '😌 잔잔한', tempo: 92, scale: 'major', wave: 'sine' },
  { id: 'happy', label: '😄 산뜻한', tempo: 116, scale: 'major', wave: 'triangle' },
  { id: 'playful', label: '🎈 통통 튀는', tempo: 138, scale: 'pentatonic', wave: 'triangle' },
];

export const DEFAULTS = {
  artStyle: '3d',
  music: 'dreamy',
  narration: true, // 미리보기에서 귀여운 음성(Web Speech) 듣기
};

export const byId = (arr, id) => arr.find((x) => x.id === id) || arr[0];
