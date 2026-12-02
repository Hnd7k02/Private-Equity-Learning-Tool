/**
 * «Wer war’s?» (§9): pattern quiz from gp-quiz.json. A round has six questions, two per
 * difficulty, as many different houses and categories as possible (src/lib/atlas/quiz.ts), each
 * with four houses to choose from, including the typical mix-up. After an answer: the deal, its
 * cues, why it was this house and why not the mix-up. Real buttons; right and wrong are shown
 * with icon and text, not colour alone; the verdict is announced in a live region. The end
 * screen shows the score as a ring of six segments and starts a new round with a new seed.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { GPS, GP_QUIZ, getGp } from '@/data/gp';
import { atlas as dict, type AtlasKey } from '@/i18n/dict/atlas';
import { translator, type Lang } from '@/i18n/types';
import { atlasPath } from '@/i18n/routes';
import { STATUS_TONE } from '@/lib/atlas/deals';
import { optionsFor, pickRound, scoreBand } from '@/lib/atlas/quiz';
import TickerTile from '@/components/atlas/TickerTile';

export interface AtlasQuizProps {
  lang?: Lang;
}

const STORE = 'dp-atlas-quiz-round';
const HOUSES = GPS.map((g) => g.id);

function nextSeed(): number {
  try {
    const n = Number(window.localStorage.getItem(STORE) ?? '0');
    const next = (Number.isFinite(n) ? n : 0) + 1;
    window.localStorage.setItem(STORE, String(next));
    return 1000 + next;
  } catch {
    return 1000 + (Date.now() % 100000);
  }
}

function Check() {
  return (
    <svg class="at-q-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.5 8.4L6.6 11.4L12.5 4.8" />
    </svg>
  );
}
function Cross() {
  return (
    <svg class="at-q-icon" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M4.5 4.5L11.5 11.5M11.5 4.5L4.5 11.5" />
    </svg>
  );
}

/** Score ring: six segments, right ones filled; the count sits in the middle. */
function ScoreRing({ results, label }: { results: boolean[]; label: string }) {
  const n = results.length || 1;
  const r = 52;
  const c = 2 * Math.PI * r;
  const gap = 6;
  const seg = c / n - gap;
  const score = results.filter(Boolean).length;
  return (
    <svg class="at-q-ring" viewBox="0 0 140 140" role="img" aria-label={label}>
      {results.map((ok, i) => (
        <circle
          key={i}
          cx="70"
          cy="70"
          r={r}
          class={ok ? 'is-ok' : 'is-bad'}
          style={`--i:${i}`}
          stroke-dasharray={`${seg} ${c - seg}`}
          stroke-dashoffset={-(i * (c / n)) + c / 4}
        />
      ))}
      <text x="70" y="70" class="at-q-ring-num" text-anchor="middle" dominant-baseline="central">
        {`${score}/${results.length}`}
      </text>
    </svg>
  );
}

export default function AtlasQuiz({ lang = 'de' }: AtlasQuizProps) {
  const t = translator(dict, lang);
  const [seed, setSeed] = useState(1);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [picks, setPicks] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const qRef = useRef<HTMLHeadingElement>(null);
  const endRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const round = useMemo(() => pickRound(GP_QUIZ, seed), [seed]);
  const q = round[idx]!;
  const options = useMemo(() => optionsFor(q, HOUSES, seed), [q.id, seed]);
  const score = results.filter(Boolean).length;
  const answer = getGp(q.gp);
  const notThis = getGp(q.notThis.gp);

  useEffect(() => {
    setSeed(nextSeed());
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    if (finished) endRef.current?.focus();
    else qRef.current?.focus();
  }, [idx, finished, seed]);

  const choose = (id: string) => {
    if (picked !== null) return;
    setPicked(id);
    setPicks([...picks, id]);
    setResults([...results, id === q.gp]);
  };

  const next = () => {
    moved.current = true;
    if (idx + 1 >= round.length) {
      setFinished(true);
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
  };

  const restart = () => {
    moved.current = true;
    setSeed(nextSeed());
    setIdx(0);
    setPicked(null);
    setResults([]);
    setPicks([]);
    setFinished(false);
  };

  const dots = (
    <ol class="at-q-dots" aria-hidden="true">
      {round.map((x, i) => (
        <li
          key={x.id}
          class={
            i < results.length
              ? results[i]
                ? 'is-ok'
                : 'is-bad'
              : i === idx && !finished
                ? 'is-now'
                : ''
          }
        />
      ))}
    </ol>
  );

  if (finished) {
    const band = scoreBand(score, round.length);
    const resultText = t('quiz.result', { score, total: round.length });
    return (
      <section class="at-quiz card at-quiz--end" aria-labelledby="at-q-end">
        <div class="at-q-top">
          {dots}
          <p class="at-q-score">{t('quiz.score', { score })}</p>
        </div>
        <div class="at-q-end">
          <ScoreRing results={results} label={resultText} />
          <div class="at-q-end-text">
            <h2 id="at-q-end" class="at-h2" tabIndex={-1} ref={endRef}>
              {resultText}
            </h2>
            <p class="at-q-band">{t(`quiz.band.${band}` as AtlasKey)}</p>
            <button type="button" class="btn btn-dark btn-lg" onClick={restart}>
              {t('quiz.again')}
            </button>
          </div>
        </div>
        <h3 class="at-q-label">{t('quiz.recap')}</h3>
        <ol class="at-q-recap">
          {round.map((x, i) => {
            const ok = results[i];
            const g = getGp(x.gp);
            return (
              <li key={x.id} class={ok ? 'is-ok' : 'is-bad'}>
                <span class="at-q-recap-mark">
                  {ok ? <Check /> : <Cross />}
                  <span>{ok ? t('quiz.recapRight') : t('quiz.recapWrong')}</span>
                </span>
                <span class="at-q-recap-deal">{x.deal}</span>
                <a href={atlasPath(g.id, lang)} class="at-q-recap-gp">
                  <TickerTile g={g} size="sm" />
                  {g.name}
                </a>
              </li>
            );
          })}
        </ol>
      </section>
    );
  }

  const ok = picked !== null && picked === q.gp;
  return (
    <section class="at-quiz card" aria-labelledby="at-q-text">
      <div class="at-q-top">
        <p class="at-q-progress">{t('quiz.progress', { n: idx + 1, total: round.length })}</p>
        {dots}
        <p class="at-q-score">{t('quiz.score', { score })}</p>
      </div>
      <p class="at-q-chips">
        <span class={`at-q-diff is-${q.difficulty}`}>
          <span class="at-q-pips" aria-hidden="true">
            {[1, 2, 3].map((p) => (
              <i
                key={p}
                class={p <= ['easy', 'medium', 'hard'].indexOf(q.difficulty) + 1 ? 'on' : ''}
              />
            ))}
          </span>
          {t(`quiz.diff.${q.difficulty}`)}
        </span>
        <span class="at-q-cat">{t(`cat.${q.category}` as AtlasKey)}</span>
      </p>
      <h2 id="at-q-text" class="at-q-text" tabIndex={-1} ref={qRef}>
        {q.text}
      </h2>
      <p class="at-q-label" id="at-q-options">
        {t('quiz.options')}
      </p>
      <div class="at-q-options" role="group" aria-labelledby="at-q-options">
        {options.map((id) => {
          const g = getGp(id);
          const isAnswer = picked !== null && id === q.gp;
          const isWrongPick = picked === id && id !== q.gp;
          return (
            <button
              key={id}
              type="button"
              class={`at-q-opt${isAnswer ? ' is-ok' : ''}${isWrongPick ? ' is-bad' : ''}${picked !== null && !isAnswer && !isWrongPick ? ' is-dim' : ''}`}
              aria-pressed={picked === id}
              aria-disabled={picked !== null}
              onClick={() => choose(id)}
            >
              <TickerTile g={g} size="md" />
              <span class="at-q-opt-name">{g.name}</span>
              {isAnswer && (
                <span class="at-q-opt-state">
                  <Check />
                  {t('quiz.solution')}
                </span>
              )}
              {isWrongPick && (
                <span class="at-q-opt-state">
                  <Cross />
                  {t('quiz.yourPick')}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div class="at-q-live" role="status" aria-live="polite">
        {picked !== null && (
          <p class={`at-q-verdict ${ok ? 'is-ok' : 'is-bad'}`}>
            {ok ? <Check /> : <Cross />}
            {ok ? t('quiz.correct', { name: answer.name }) : t('quiz.wrong', { name: answer.name })}
          </p>
        )}
      </div>

      {picked !== null && (
        <div class="at-q-feedback">
          <div class="at-q-deal">
            <p class="at-q-label">{t('quiz.deal')}</p>
            <p class="at-q-deal-row">
              <b>{q.deal}</b>
              <span class={`at-status tone-${STATUS_TONE[q.status]}`}>
                {t(`status.${q.status}`)}
              </span>
            </p>
          </div>
          <div>
            <p class="at-q-label">{t('quiz.cues')}</p>
            <ul class="at-q-cues">
              {q.cues.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <div class="at-q-why">
            <h3 class="at-q-why-title">{t('quiz.why', { name: answer.name })}</h3>
            <p class="at-q-cue">{answer.cue}</p>
            <p>{q.why}</p>
          </div>
          <div class="at-q-why is-not">
            <h3 class="at-q-why-title">{t('quiz.whyNot', { name: notThis.name })}</h3>
            <p>{q.notThis.why}</p>
          </div>
          <div class="at-q-actions">
            <a href={atlasPath(answer.id, lang)} class="btn btn-light">
              {t('quiz.profile', { name: answer.name })}
            </a>
            <button type="button" class="btn btn-dark" onClick={next}>
              {idx + 1 >= round.length ? t('quiz.finish') : t('quiz.next')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
