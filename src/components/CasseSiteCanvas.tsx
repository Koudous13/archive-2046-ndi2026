'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Flame, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import fakeFactsSeed from '@/data/fake-facts.json';
import { ROOMS } from '@/lib/rooms';
import type { FakeFactBrick } from '@/lib/types';

interface BrickState {
  fact: FakeFactBrick;
  x: number;
  y: number;
  w: number;
  h: number;
  alive: boolean;
  isPowerup: boolean;
}

interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const CANVAS_W = 800;
const CANVAS_H = 440;
const FACTS = fakeFactsSeed as FakeFactBrick[];

function playBeep(freq: number, enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.value = 0.06;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {
    // Audio bloqué par le navigateur : silencieux
  }
}

export function CasseSiteCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<'ready' | 'playing' | 'won' | 'lost'>('ready');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [soundOn, setSoundOn] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [lastReveal, setLastReveal] = useState<FakeFactBrick | null>(null);
  const [unlocked, setUnlocked] = useState<FakeFactBrick[]>([]);

  const stateRef = useRef<{
    bricks: BrickState[];
    balls: BallState[];
    particles: Particle[];
    paddleX: number;
    paddleW: number;
    keys: { left: boolean; right: boolean };
    status: 'ready' | 'playing' | 'won' | 'lost';
    combo: number;
    score: number;
  }>({
    bricks: [],
    balls: [],
    particles: [],
    paddleX: CANVAS_W / 2 - 65,
    paddleW: 130,
    keys: { left: false, right: false },
    status: 'ready',
    combo: 0,
    score: 0,
  });

  const soundRef = useRef(soundOn);
  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  const buildBricks = useCallback((): BrickState[] => {
    const cols = 4;
    const pad = 12;
    const marginX = 24;
    const marginY = 26;
    const brickW = (CANVAS_W - marginX * 2 - pad * (cols - 1)) / cols;
    const brickH = 44;

    return FACTS.map((fact, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      return {
        fact,
        x: marginX + col * (brickW + pad),
        y: marginY + row * (brickH + pad),
        w: brickW,
        h: brickH,
        alive: true,
        isPowerup: idx === 2 || idx === 7,
      };
    });
  }, []);

  const resetGame = useCallback(
    (autoStart: boolean) => {
      const s = stateRef.current;
      s.bricks = buildBricks();
      s.balls = [{ x: CANVAS_W / 2, y: CANVAS_H - 65, vx: 4.1, vy: -4.4 }];
      s.particles = [];
      s.paddleW = 130;
      s.paddleX = CANVAS_W / 2 - s.paddleW / 2;
      s.combo = 0;
      s.score = 0;
      s.status = autoStart ? 'playing' : 'ready';
      setStatus(s.status);
      setScore(0);
      setCombo(0);
      setLastReveal(null);
      setUnlocked([]);
    },
    [buildBricks]
  );

  useEffect(() => {
    resetGame(false);
  }, [resetGame]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        stateRef.current.keys.left = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        stateRef.current.keys.right = true;
      }
      if (e.key === ' ' && stateRef.current.status !== 'playing') {
        e.preventDefault();
        resetGame(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        stateRef.current.keys.left = false;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        stateRef.current.keys.right = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [resetGame]);

  useEffect(() => {
    let rafId = 0;

    const tick = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      const s = stateRef.current;

      if (ctx) {
        // Mouvement raquette clavier
        if (s.keys.left) s.paddleX = Math.max(8, s.paddleX - 8);
        if (s.keys.right) s.paddleX = Math.min(CANVAS_W - s.paddleW - 8, s.paddleX + 8);

        if (s.status === 'playing') {
          const remainingBalls: BallState[] = [];

          for (const ball of s.balls) {
            ball.x += ball.vx;
            ball.y += ball.vy;

            // Murs gauche/droite/haut
            if (ball.x < 8) {
              ball.x = 8;
              ball.vx = Math.abs(ball.vx);
            } else if (ball.x > CANVAS_W - 8) {
              ball.x = CANVAS_W - 8;
              ball.vx = -Math.abs(ball.vx);
            }
            if (ball.y < 8) {
              ball.y = 8;
              ball.vy = Math.abs(ball.vy);
            }

            // Rebond raquette
            const paddleY = CANVAS_H - 30;
            if (
              ball.vy > 0 &&
              ball.y + 8 >= paddleY &&
              ball.y - 8 <= paddleY + 14 &&
              ball.x >= s.paddleX &&
              ball.x <= s.paddleX + s.paddleW
            ) {
              const hitPos = (ball.x - (s.paddleX + s.paddleW / 2)) / (s.paddleW / 2);
              ball.vx = hitPos * 6.2;
              ball.vy = -Math.max(4.4, Math.abs(ball.vy));
              s.combo = 0;
              setCombo(0);
              playBeep(320, soundRef.current);
            }

            // Collision briques Fake Facts
            for (const b of s.bricks) {
              if (!b.alive) continue;
              if (
                ball.x + 8 >= b.x &&
                ball.x - 8 <= b.x + b.w &&
                ball.y + 8 >= b.y &&
                ball.y - 8 <= b.y + b.h
              ) {
                b.alive = false;
                ball.vy = -ball.vy;
                s.combo += 1;
                s.score += 100 * s.combo;
                setCombo(s.combo);
                setScore(s.score);
                setLastReveal(b.fact);
                setUnlocked((prev) =>
                  prev.some((p) => p.id === b.fact.id) ? prev : [b.fact, ...prev]
                );
                playBeep(520 + s.combo * 45, soundRef.current);

                // Secousse "Casse-site"
                setShaking(true);
                setTimeout(() => setShaking(false), 220);

                // Particules d'explosion
                const color = b.isPowerup ? '#fbbf24' : ROOMS[b.fact.room].accentHex;
                for (let i = 0; i < 14; i++) {
                  s.particles.push({
                    x: b.x + b.w / 2,
                    y: b.y + b.h / 2,
                    vx: (Math.random() - 0.5) * 7,
                    vy: (Math.random() - 0.5) * 7,
                    life: 1,
                    color,
                  });
                }

                // Bonus Glitch 2046 : multi-balle + raquette agrandie !
                if (b.isPowerup && s.balls.length < 3) {
                  remainingBalls.push({
                    x: b.x + b.w / 2,
                    y: b.y + b.h / 2,
                    vx: -ball.vx || 3.5,
                    vy: 4.2,
                  });
                  s.paddleW = Math.min(185, s.paddleW + 25);
                }
                break;
              }
            }

            if (ball.y <= CANVAS_H + 10) {
              remainingBalls.push(ball);
            }
          }

          s.balls = remainingBalls;

          if (s.bricks.every((b) => !b.alive)) {
            s.status = 'won';
            setStatus('won');
          } else if (s.balls.length === 0) {
            s.status = 'lost';
            setStatus('lost');
          }
        }

        // Mise à jour particules
        s.particles = s.particles
          .map((p) => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            life: p.life - 0.035,
          }))
          .filter((p) => p.life > 0);

        // Rendu Canvas
        ctx.fillStyle = '#090e1a';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // Grille subtile
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
        ctx.lineWidth = 1;
        for (let gx = 40; gx < CANVAS_W; gx += 40) {
          ctx.beginPath();
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, CANVAS_H);
          ctx.stroke();
        }

        // Briques
        for (const b of s.bricks) {
          if (!b.alive) continue;
          ctx.fillStyle = b.isPowerup ? '#78350f' : '#1e293b';
          ctx.strokeStyle = b.isPowerup ? '#fbbf24' : ROOMS[b.fact.room].accentHex;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(b.x, b.y, b.w, b.h, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = b.isPowerup ? '#fde68a' : '#f8fafc';
          ctx.font = 'bold 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          const shortTitle = b.isPowerup
            ? `⚡ BONUS ${b.fact.year}`
            : `INTOX · ${b.fact.year}`;
          ctx.fillText(shortTitle, b.x + b.w / 2, b.y + 19);

          ctx.fillStyle = '#94a3b8';
          ctx.font = '10px system-ui, sans-serif';
          const snippet = b.fact.fakeFact.replace(/^INTOX\s*:\s*/i, '').slice(0, 24) + '…';
          ctx.fillText(snippet, b.x + b.w / 2, b.y + 34);
        }

        // Particules
        for (const p of s.particles) {
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, 5, 5);
        }
        ctx.globalAlpha = 1;

        // Raquette
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.roundRect(s.paddleX, CANVAS_H - 30, s.paddleW, 14, 7);
        ctx.fill();

        // Balles
        for (const ball of s.balls) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handlePointerMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const x = (clientX - rect.left) * scaleX;
    const s = stateRef.current;
    s.paddleX = Math.max(8, Math.min(CANVAS_W - s.paddleW - 8, x - s.paddleW / 2));
  };

  return (
    <div className={`space-y-5 ${shaking ? 'animate-shake' : ''}`}>
      {/* Barre de stats simple */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/80 px-5 py-3 text-sm">
        <div className="flex flex-wrap items-center gap-4">
          <span>
            Score : <strong className="font-mono text-amber-300">{score}</strong>
          </span>
          <span className="inline-flex items-center gap-1">
            <Flame className="h-4 w-4 text-orange-400" aria-hidden="true" />
            Combo : <strong className="font-mono text-orange-300">×{Math.max(1, combo)}</strong>
          </span>
          <span>
            Vérités révélées :{' '}
            <strong className="font-mono text-emerald-300">
              {unlocked.length} / {FACTS.length}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            aria-label={soundOn ? 'Couper les sons' : 'Activer les sons'}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            <span>{soundOn ? 'Son ON' : 'Son OFF'}</span>
          </button>
          <button
            type="button"
            onClick={() => resetGame(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {status === 'playing' ? 'Recommencer' : 'Lancer la partie'}
          </button>
        </div>
      </div>

      {/* Révélation instantanée Fake Fact -> Vérité */}
      <div
        aria-live="polite"
        className="min-h-[76px] rounded-2xl border border-slate-800 bg-slate-950/90 p-4"
      >
        {lastReveal ? (
          <div className="space-y-1">
            <p className="text-xs text-rose-400 line-through">{lastReveal.fakeFact}</p>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-emerald-300">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              {lastReveal.trueFact}
            </p>
          </div>
        ) : (
          <p className="text-xs text-slate-400">
            Cassez une brique <strong>INTOX</strong> (souris, doigt ou flèches ← / →) pour la
            détruire et révéler la vraie réussite humaine correspondante ! Les briques dorées{' '}
            <strong className="text-amber-300">⚡ BONUS</strong> déclenchent le multi-balle.
          </p>
        )}
      </div>

      {/* Canvas jouable */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onTouchMove={(e) => {
            if (e.touches[0]) handlePointerMove(e.touches[0].clientX);
          }}
          onClick={() => {
            if (status !== 'playing') resetGame(true);
          }}
          className="block h-auto w-full cursor-pointer touch-none"
        />

        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/75 p-4 text-center backdrop-blur-[2px]">
            <h2 className="text-2xl font-extrabold text-white">
              {status === 'won'
                ? 'Toutes les intox détruites !'
                : status === 'lost'
                  ? 'Balle perdue — les intox résistent !'
                  : 'Casse-Intox : détruisez les faux souvenirs'}
            </h2>
            <p className="mt-1.5 max-w-md text-xs text-slate-300">
              {status === 'won'
                ? `Bravo ! Score final : ${score}. Toutes les vraies réussites 2006–2046 sont restaurées.`
                : 'Déplacez la raquette à la souris ou aux flèches ← / →. Cliquez ou appuyez sur Espace.'}
            </p>
            <button
              type="button"
              onClick={() => resetGame(true)}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-amber-300"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {status === 'ready' ? 'Jouer maintenant' : 'Rejouer'}
            </button>
          </div>
        )}
      </div>

      {/* Liste des vérités débloquées */}
      {unlocked.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              Vérités restaurées ({unlocked.length}/{FACTS.length})
            </h3>
            <Link href="/" className="text-xs font-semibold text-amber-300 underline">
              Voir toutes les archives dans le Musée →
            </Link>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {unlocked.map((u) => (
              <li
                key={u.id}
                className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs text-emerald-200"
              >
                {u.trueFact}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
