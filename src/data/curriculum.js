// ============================================================================
//  커리큘럼: 6~7세용 영어 문장 (레벨 1~5, 각 20문장 = 총 100문장)
//  순서대로 하루 1개씩 진행 → 쌓이면 "그럴듯한 문장 구성"이 가능한 학습 모음이 됨.
//  level 1: 인사/한두 단어  → level 5: and/because/when 등 연결어가 들어간 긴 문장
//
//  각 문장: { en, ko, focus }
//    - en    : 화면/음성에 나올 영어 문장
//    - ko    : 한국어 뜻(자막)
//    - focus : 스토리라인/예문 생성을 위한 태그 (engine/storyline.js 에서 사용)
//  id / level / index 는 아래에서 자동으로 부여됩니다 (예: "L1-07").
// ============================================================================

const RAW = {
  1: [
    { en: 'Hello!', ko: '안녕!', focus: 'greeting' },
    { en: 'Hi, friend!', ko: '안녕, 친구!', focus: 'greeting' },
    { en: 'Good morning!', ko: '좋은 아침이야!', focus: 'greeting' },
    { en: 'Good night!', ko: '잘 자!', focus: 'greeting' },
    { en: 'Thank you!', ko: '고마워!', focus: 'manners' },
    { en: 'I am happy.', ko: '나는 행복해.', focus: 'feeling' },
    { en: 'I am Rael.', ko: '나는 라엘이야.', focus: 'self' },
    { en: 'This is a cat.', ko: '이건 고양이야.', focus: 'thing' },
    { en: 'This is a dog.', ko: '이건 강아지야.', focus: 'thing' },
    { en: 'It is red.', ko: '그것은 빨간색이야.', focus: 'color' },
    { en: 'It is blue.', ko: '그것은 파란색이야.', focus: 'color' },
    { en: 'I see a star.', ko: '나는 별을 봐.', focus: 'see' },
    { en: 'One, two, three!', ko: '하나, 둘, 셋!', focus: 'numbers' },
    { en: 'Look at the sun.', ko: '해를 봐.', focus: 'look' },
    { en: 'I love you.', ko: '사랑해.', focus: 'feeling' },
    { en: 'Yes, please.', ko: '응, 부탁해.', focus: 'manners' },
    { en: 'Bye-bye!', ko: '잘 가!', focus: 'greeting' },
    { en: 'I am big.', ko: '나는 커.', focus: 'describe' },
    { en: 'You are nice.', ko: '너는 착해.', focus: 'describe' },
    { en: "Let's go!", ko: '가자!', focus: 'action' },
  ],
  2: [
    { en: 'I like apples.', ko: '나는 사과를 좋아해.', focus: 'like' },
    { en: 'I like ice cream.', ko: '나는 아이스크림을 좋아해.', focus: 'like' },
    { en: 'I have a ball.', ko: '나는 공을 가지고 있어.', focus: 'have' },
    { en: 'I have a teddy bear.', ko: '나는 곰인형이 있어.', focus: 'have' },
    { en: 'I see a bird.', ko: '나는 새를 봐.', focus: 'see' },
    { en: 'I want water.', ko: '나는 물을 원해.', focus: 'want' },
    { en: 'I eat an apple.', ko: '나는 사과를 먹어.', focus: 'eat' },
    { en: 'I drink milk.', ko: '나는 우유를 마셔.', focus: 'drink' },
    { en: 'The cat is small.', ko: '그 고양이는 작아.', focus: 'describe' },
    { en: 'The dog is happy.', ko: '그 강아지는 행복해.', focus: 'describe' },
    { en: 'My mom is kind.', ko: '우리 엄마는 친절해.', focus: 'family' },
    { en: 'I like green apples.', ko: '나는 초록 사과를 좋아해.', focus: 'like' },
    { en: 'I play with my friend.', ko: '나는 친구랑 놀아.', focus: 'play' },
    { en: 'I can see the moon.', ko: '나는 달을 볼 수 있어.', focus: 'see' },
    { en: 'The fish can swim.', ko: '물고기는 헤엄칠 수 있어.', focus: 'ability' },
    { en: 'I like to sing.', ko: '나는 노래하는 걸 좋아해.', focus: 'like' },
    { en: 'Birds can fly.', ko: '새들은 날 수 있어.', focus: 'ability' },
    { en: 'I hug my mom.', ko: '나는 엄마를 안아.', focus: 'family' },
    { en: 'I have two eyes.', ko: '나는 눈이 두 개야.', focus: 'body' },
    { en: 'We are friends.', ko: '우리는 친구야.', focus: 'friend' },
  ],
  3: [
    { en: 'What is this?', ko: '이게 뭐야?', focus: 'question' },
    { en: 'What is your name?', ko: '네 이름이 뭐야?', focus: 'question' },
    { en: 'How are you?', ko: '잘 지내?', focus: 'question' },
    { en: 'I am fine, thank you.', ko: '잘 지내, 고마워.', focus: 'answer' },
    { en: 'I am hungry.', ko: '나는 배고파.', focus: 'feeling' },
    { en: 'I am sleepy.', ko: '나는 졸려.', focus: 'feeling' },
    { en: 'Where is my hat?', ko: '내 모자 어디 있어?', focus: 'question' },
    { en: 'It is on the table.', ko: '그건 탁자 위에 있어.', focus: 'place' },
    { en: 'The cat is under the bed.', ko: '고양이는 침대 밑에 있어.', focus: 'place' },
    { en: 'Can I play now?', ko: '지금 놀아도 돼?', focus: 'ask' },
    { en: 'Yes, you can.', ko: '응, 그래도 돼.', focus: 'answer' },
    { en: 'Who is that?', ko: '저 사람은 누구야?', focus: 'question' },
    { en: 'That is my dad.', ko: '저분은 우리 아빠야.', focus: 'family' },
    { en: 'I feel happy today.', ko: '나는 오늘 기분이 좋아.', focus: 'feeling' },
    { en: 'Are you okay?', ko: '너 괜찮아?', focus: 'question' },
    { en: 'What color is it?', ko: '그건 무슨 색이야?', focus: 'question' },
    { en: 'It is yellow.', ko: '그건 노란색이야.', focus: 'color' },
    { en: 'How old are you?', ko: '너 몇 살이야?', focus: 'question' },
    { en: 'I am six years old.', ko: '나는 여섯 살이야.', focus: 'self' },
    { en: "Let's be friends.", ko: '우리 친구하자.', focus: 'friend' },
  ],
  4: [
    { en: 'I can jump high.', ko: '나는 높이 뛸 수 있어.', focus: 'ability' },
    { en: 'I can run fast.', ko: '나는 빨리 달릴 수 있어.', focus: 'ability' },
    { en: 'I go to school.', ko: '나는 학교에 가.', focus: 'routine' },
    { en: 'I wake up early.', ko: '나는 일찍 일어나.', focus: 'routine' },
    { en: 'I brush my teeth.', ko: '나는 이를 닦아.', focus: 'routine' },
    { en: "Let's play together.", ko: '같이 놀자.', focus: 'together' },
    { en: "Let's read a book.", ko: '책 읽자.', focus: 'together' },
    { en: 'I wash my hands.', ko: '나는 손을 씻어.', focus: 'routine' },
    { en: 'I help my mom.', ko: '나는 엄마를 도와.', focus: 'family' },
    { en: 'I draw a picture.', ko: '나는 그림을 그려.', focus: 'activity' },
    { en: 'Can you help me?', ko: '나 좀 도와줄래?', focus: 'ask' },
    { en: 'Please sit down.', ko: '앉아 주세요.', focus: 'manners' },
    { en: 'I want to play outside.', ko: '나는 밖에서 놀고 싶어.', focus: 'want' },
    { en: 'We sing a song.', ko: '우리는 노래를 불러.', focus: 'together' },
    { en: 'I clean my room.', ko: '나는 내 방을 치워.', focus: 'routine' },
    { en: "Let's count to ten.", ko: '열까지 세어보자.', focus: 'together' },
    { en: 'I share my toys.', ko: '나는 내 장난감을 나눠.', focus: 'kind' },
    { en: 'I say thank you.', ko: '나는 고맙다고 말해.', focus: 'manners' },
    { en: 'I can ride a bike.', ko: '나는 자전거를 탈 수 있어.', focus: 'ability' },
    { en: 'Good job, everyone!', ko: '모두 잘했어!', focus: 'praise' },
  ],
  5: [
    { en: 'I like dogs because they are cute.', ko: '나는 강아지가 귀여워서 좋아.', focus: 'because' },
    { en: "Let's go to the park and play.", ko: '공원에 가서 놀자.', focus: 'and' },
    { en: 'I am happy when I see my friends.', ko: '나는 친구들을 보면 행복해.', focus: 'when' },
    { en: 'I eat breakfast and go to school.', ko: '나는 아침을 먹고 학교에 가.', focus: 'and' },
    { en: 'I wear my coat because it is cold.', ko: '추워서 나는 코트를 입어.', focus: 'because' },
    { en: 'We play and laugh together.', ko: '우리는 같이 놀고 웃어.', focus: 'and' },
    { en: 'I am tired, so I go to bed.', ko: '나는 피곤해서 자러 가.', focus: 'so' },
    { en: 'I like summer because I can swim.', ko: '나는 수영할 수 있어서 여름이 좋아.', focus: 'because' },
    { en: 'When it rains, I stay inside.', ko: '비가 오면 나는 안에 있어.', focus: 'when' },
    { en: 'I brush my teeth and wash my face.', ko: '나는 이를 닦고 세수를 해.', focus: 'and' },
    { en: 'I love my family very much.', ko: '나는 우리 가족을 아주 많이 사랑해.', focus: 'feeling' },
    { en: "Let's clean up and then play.", ko: '정리하고 나서 놀자.', focus: 'and' },
    { en: 'I am excited because it is my birthday.', ko: '내 생일이라서 나는 신나.', focus: 'because' },
    { en: 'We can be friends if you want.', ko: '네가 원하면 우리 친구가 될 수 있어.', focus: 'if' },
    { en: 'I say sorry when I am wrong.', ko: '내가 틀렸을 때 나는 미안하다고 말해.', focus: 'when' },
    { en: 'I read a book before I sleep.', ko: '나는 자기 전에 책을 읽어.', focus: 'before' },
    { en: "Let's share and play nicely.", ko: '사이좋게 나누고 놀자.', focus: 'and' },
    { en: 'I help my friends when they are sad.', ko: '친구들이 슬플 때 나는 도와줘.', focus: 'when' },
    { en: 'I like rainbows because they are pretty.', ko: '무지개가 예뻐서 나는 좋아.', focus: 'because' },
    { en: 'Thank you for being my friend.', ko: '내 친구가 되어줘서 고마워.', focus: 'friend' },
  ],
};

export const LEVEL_TITLES = {
  1: 'Level 1 · 첫 인사와 한 단어',
  2: 'Level 2 · 좋아해 · 가지고 있어 (단순한 문장)',
  3: 'Level 3 · 물어보기와 감정',
  4: 'Level 4 · 할 수 있어 · 하루 일과',
  5: 'Level 5 · 이어 말하기 (and · because · when)',
};

// 평탄화 + id 부여
export const CURRICULUM = Object.entries(RAW).flatMap(([level, items]) =>
  items.map((it, i) => ({
    ...it,
    level: Number(level),
    index: i + 1, // 1-based
    id: `L${level}-${String(i + 1).padStart(2, '0')}`,
    words: it.en.replace(/[?!.,]/g, '').split(/\s+/).filter(Boolean),
  }))
);

export const TOTAL_COUNT = CURRICULUM.length;
export const COUNT_PER_LEVEL = Object.fromEntries(
  Object.entries(RAW).map(([lvl, items]) => [lvl, items.length])
);

export function getById(id) {
  return CURRICULUM.find((s) => s.id === id) || null;
}
