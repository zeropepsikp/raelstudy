import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BACKGROUNDS, CHARACTERS, THEMES, MUSIC_MOODS, LENGTHS, MOTIONS,
  DEFAULTS, dailyCombo, byId,
} from './data/concepts.js';
import { CURRICULUM, LEVEL_TITLES, COUNT_PER_LEVEL, TOTAL_COUNT, getById } from './data/curriculum.js';
import {
  backend, usingFirebase, loadProgress, nextSentence, markDone, undoDone,
} from './firebase/store.js';
import { generateVideo, playPreview, drawStill } from './engine/videoFactory.js';

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function App() {
  const [user, setUser] = useState(null);
  const [progress, setProgress] = useState({ completed: {}, history: [] });
  const [options, setOptions] = useState(DEFAULTS);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('make');

  const [previewing, setPreviewing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [pct, setPct] = useState(0);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);

  const canvasRef = useRef(null);
  const stopPreviewRef = useRef(null);

  const setOpt = (k, v) => setOptions((o) => ({ ...o, [k]: v }));

  const next = useMemo(() => nextSentence(progress), [progress]);
  const sentence = useMemo(
    () => getById(selectedId) || next.sentence || CURRICULUM[0],
    [selectedId, next.sentence]
  );

  // 최초 로그인(무료=로컬) + 진도 로드
  useEffect(() => {
    (async () => {
      const u = await backend.signIn();
      setUser(u);
      setProgress(await loadProgress(u.uid));
    })();
  }, []);

  // 선택/옵션 바뀌면 정지화면(썸네일) 갱신
  useEffect(() => {
    if (!canvasRef.current || previewing || generating || !sentence) return;
    drawStill({ canvas: canvasRef.current, sentence, options });
  }, [sentence, options, previewing, generating]);

  function handlePreview() {
    if (previewing) {
      stopPreviewRef.current?.();
      setPreviewing(false);
      return;
    }
    setResult(null);
    setPreviewing(true);
    stopPreviewRef.current = playPreview({
      canvas: canvasRef.current,
      sentence,
      options,
      onDone: () => setPreviewing(false),
    });
  }

  async function handleGenerate() {
    if (generating) return;
    stopPreviewRef.current?.();
    setPreviewing(false);
    setResult(null);
    setGenerating(true);
    setPct(0);
    try {
      const res = await generateVideo({
        canvas: canvasRef.current,
        sentence,
        options,
        onProgress: setPct,
        onStatus: setStatus,
      });
      setResult({ ...res, sentence }); // 생성 시점의 문장을 같이 저장(파일명/표시용)
      // 진도 기록(오늘 분량 완료) + 사용한 컨셉 저장
      const updated = await markDone(user.uid, sentence, {
        background: options.background,
        character: options.character,
        theme: options.theme,
        ext: res.ext,
      });
      setProgress(updated);
      setStatus('✅ 완성! 아래에서 미리보고 다운로드하세요.');
    } catch (e) {
      console.error(e);
      setStatus('⚠️ 생성 중 오류: ' + (e?.message || e));
    } finally {
      setGenerating(false);
    }
  }

  async function handleUndo(id) {
    setProgress(await undoDone(user.uid, id));
  }

  function applyDaily() {
    setOptions((o) => ({ ...o, ...dailyCombo(sentence.id) }));
  }

  async function changeProfile() {
    const name = window.prompt('프로필 이름 (기기 안에서 진도를 구분합니다)', user?.name || '게스트');
    if (name == null) return;
    await backend.setProfile(name);
    const u = await backend.signIn();
    setUser(u);
    setProgress(await loadProgress(u.uid));
  }

  const done = progress.completed || {};
  const completedCount = Object.keys(done).length;
  const fileName = result
    ? `english_${result.sentence.id}_${todayStr()}.${result.ext}`
    : '';

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">📚 매일 영어 쇼츠 공장 <span className="muted">Daily English Shorts</span></div>
        <div className="userbox">
          <span className="badge">{usingFirebase ? '☁️ Firebase' : '💾 로컬 저장'}</span>
          <button className="link" onClick={changeProfile}>👤 {user?.name || '...'}</button>
        </div>
      </header>

      <nav className="tabs">
        <button className={tab === 'make' ? 'tab on' : 'tab'} onClick={() => setTab('make')}>🎬 만들기</button>
        <button className={tab === 'collection' ? 'tab on' : 'tab'} onClick={() => setTab('collection')}>
          📒 학습 모음 ({completedCount}/{TOTAL_COUNT})
        </button>
      </nav>

      {tab === 'make' ? (
        <main className="layout">
          {/* 왼쪽: 옵션 */}
          <section className="panel options">
            <div className="reco">
              <div className="reco-title">오늘의 진행 상황</div>
              <p className="reco-msg">{next.message}</p>
              <div className="levelbars">
                {[1, 2, 3, 4, 5].map((lv) => {
                  const total = COUNT_PER_LEVEL[lv];
                  const d = next.perLevelDone[lv] || 0;
                  return (
                    <div className="levelbar" key={lv}>
                      <span className="lv">L{lv}</span>
                      <div className="bar"><i style={{ width: `${(d / total) * 100}%` }} /></div>
                      <span className="cnt">{d}/{total}</span>
                    </div>
                  );
                })}
              </div>
              {next.sentence && (
                <button className="btn ghost full" onClick={() => setSelectedId(next.sentence.id)}>
                  👉 추천 문장으로 (오늘은 여기부터!)
                </button>
              )}
            </div>

            <Field label="① 문장 고르기">
              <select
                className="select"
                value={sentence.id}
                onChange={(e) => setSelectedId(e.target.value)}
              >
                {[1, 2, 3, 4, 5].map((lv) => (
                  <optgroup key={lv} label={LEVEL_TITLES[lv]}>
                    {CURRICULUM.filter((s) => s.level === lv).map((s) => (
                      <option key={s.id} value={s.id}>
                        {done[s.id] ? '✓ ' : ''}#{s.index} {s.en} — {s.ko}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="picked">
                <b>{sentence.en}</b><span className="muted"> · {sentence.ko}</span>
              </div>
            </Field>

            <Field label="② 배경">
              <Chips items={BACKGROUNDS} value={options.background} onPick={(v) => setOpt('background', v)} />
            </Field>
            <Field label="③ 캐릭터">
              <Chips items={CHARACTERS} value={options.character} onPick={(v) => setOpt('character', v)} />
            </Field>
            <Field label="④ 컬러 테마">
              <Chips items={THEMES} value={options.theme} onPick={(v) => setOpt('theme', v)} />
            </Field>
            <Field label="⑤ 음악 무드">
              <Chips items={MUSIC_MOODS} value={options.music} onPick={(v) => setOpt('music', v)} />
            </Field>
            <Field label="⑥ 캐릭터 동작">
              <Chips items={MOTIONS} value={options.motion} onPick={(v) => setOpt('motion', v)} />
            </Field>
            <Field label="⑦ 영상 길이">
              <Chips items={LENGTHS} value={options.length} onPick={(v) => setOpt('length', v)} />
            </Field>

            <label className="switch">
              <input
                type="checkbox"
                checked={options.narration}
                onChange={(e) => setOpt('narration', e.target.checked)}
              />
              미리보기에서 영어 음성 듣기 (브라우저 내장 · 무료)
            </label>

            <button className="btn ghost full" onClick={applyDaily}>🎲 오늘의 랜덤 조합 적용</button>
          </section>

          {/* 오른쪽: 미리보기 + 생성 */}
          <section className="panel preview">
            <div className="phone">
              <canvas ref={canvasRef} className="screen" />
              {(previewing || generating) && (
                <div className="progress"><i style={{ width: `${pct * 100}%` }} /></div>
              )}
            </div>

            <div className="controls">
              <button className="btn" onClick={handlePreview} disabled={generating}>
                {previewing ? '⏹ 미리보기 정지' : '▶ 미리보기'}
              </button>
              <button className="btn primary" onClick={handleGenerate} disabled={generating}>
                {generating ? `🎬 생성 중 ${Math.round(pct * 100)}%` : '🎬 영상 만들기'}
              </button>
            </div>
            {status && <p className="status">{status}</p>}

            {result && (
              <div className="result">
                <video className="resultvid" src={result.url} controls playsInline />
                <div className="result-meta">
                  <span>형식 <b>.{result.ext.toUpperCase()}</b></span>
                  <span>길이 <b>{Math.round(result.duration)}초</b></span>
                  <span>용량 <b>{result.sizeMB.toFixed(1)}MB</b></span>
                </div>
                <a className="btn primary full" href={result.url} download={fileName}>⬇️ 다운로드 ({fileName})</a>
                <p className="hint">
                  세로 1080×1920 · 유튜브 쇼츠 & 인스타 릴스 업로드용.
                  {result.ext === 'webm' && ' (이 브라우저는 WebM로 저장됨 — 인스타용 MP4가 필요하면 README의 변환 안내 참고)'}
                </p>
              </div>
            )}
          </section>
        </main>
      ) : (
        <Collection progress={progress} onUndo={handleUndo} />
      )}

      <footer className="foot">
        무료 모드로 동작 중 · 음성/자연스러운 TTS·클라우드 저장 등 업그레이드는 <code>README.md</code> 참고
      </footer>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div className="field">
      <div className="field-label">{label}</div>
      {children}
    </div>
  );
}

function Chips({ items, value, onPick }) {
  return (
    <div className="chips">
      {items.map((it) => (
        <button
          key={it.id}
          className={value === it.id ? 'chip on' : 'chip'}
          onClick={() => onPick(it.id)}
          title={it.desc || ''}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

function Collection({ progress, onUndo }) {
  const history = progress.history || [];
  const byLevel = useMemo(() => {
    const m = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const s of CURRICULUM) {
      if (progress.completed?.[s.id]) {
        m[s.level].push({ ...s, date: progress.completed[s.id].date });
      }
    }
    return m;
  }, [progress]);

  if (history.length === 0) {
    return (
      <main className="layout single">
        <div className="empty">
          아직 만든 영상이 없어요. <b>만들기</b> 탭에서 첫 영상을 만들어 보세요! 🎬
        </div>
      </main>
    );
  }

  return (
    <main className="layout single">
      <div className="panel">
        <h2 className="coltitle">📒 쌓인 영어 학습 모음</h2>
        <p className="muted">매일 1문장씩 모으면 자연스러운 문장 구성으로 이어집니다.</p>
        {[1, 2, 3, 4, 5].map((lv) =>
          byLevel[lv].length ? (
            <div className="levelgroup" key={lv}>
              <h3>{LEVEL_TITLES[lv]} <span className="muted">({byLevel[lv].length}/{COUNT_PER_LEVEL[lv]})</span></h3>
              <ul className="sentlist">
                {byLevel[lv].map((s) => (
                  <li key={s.id}>
                    <span className="sid">#{s.index}</span>
                    <span className="sen"><b>{s.en}</b> <span className="muted">— {s.ko}</span></span>
                    <span className="sdate">{s.date}</span>
                    <button className="link danger" onClick={() => onUndo(s.id)}>되돌리기</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        )}
      </div>
    </main>
  );
}
