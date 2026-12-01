'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { Pause, Play, Video, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getEquipmentTag, getMuscleMeta } from '@/lib/exerciseMeta'

export type MovementPattern =
  | 'pushup'
  | 'press'
  | 'squat'
  | 'lunge'
  | 'pull'
  | 'curl'
  | 'plank'
  | 'crunch'
  | 'cardio'
  | 'stretch'

export function getMovementPattern(name: string, muscleGroup: string): MovementPattern {
  const n = name.toLowerCase()
  const m = muscleGroup.toLowerCase()

  if (n.includes('push-up') || n.includes('pushup') || n.includes('bear crawl')) return 'pushup'
  if (n.includes('plank') || n.includes('wall sit') || n.includes('superman')) return 'plank'
  if (n.includes('squat') || n.includes('thruster') || n.includes('box jump') || n.includes('calf')) return 'squat'
  if (n.includes('lunge') || n.includes('step-up')) return 'lunge'
  if (n.includes('bridge') || n.includes('deadlift') || n.includes('swing') || n.includes('turkish')) return 'squat'
  if (n.includes('curl')) return 'curl'
  if (n.includes('pull') || n.includes('row') || n.includes('face pull')) return 'pull'
  if (n.includes('press') || n.includes('fly') || n.includes('raise') || n.includes('extension') || n.includes('pushdown')) return 'press'
  if (n.includes('crunch') || n.includes('twist') || n.includes('leg raise') || n.includes('dead bug')) return 'crunch'
  if (m === 'flexibility' || n.includes('stretch') || n.includes('pose') || n.includes('rotation')) return 'stretch'
  if (m === 'cardio' || n.includes('burpee') || n.includes('jumping') || n.includes('climber') || n.includes('knees') || n.includes('rope')) return 'cardio'
  return 'press'
}

const PATTERN_CUES: Record<MovementPattern, { phase1: string; phase2: string; steps: string[] }> = {
  pushup: {
    phase1: 'Lower chest with elbows at 45°',
    phase2: 'Drive through palms back to plank',
    steps: ['Keep body in a straight line from head to heels', 'Brace core & glutes before descending', 'Exhale as you press back up'],
  },
  press: {
    phase1: 'Lower weight under control',
    phase2: 'Press smoothly without locking joints',
    steps: ['Keep shoulders packed down and back', 'Control the lowering phase (2 seconds)', 'Exhale during the push phase'],
  },
  squat: {
    phase1: 'Sit hips back & bend knees',
    phase2: 'Drive through mid-foot to stand tall',
    steps: ['Keep chest proud and spine neutral', 'Track knees over your toes', 'Squeeze glutes at the top'],
  },
  lunge: {
    phase1: 'Step and lower back knee gently',
    phase2: 'Push off front heel to return',
    steps: ['Keep torso upright throughout', 'Front knee stays aligned over ankle', 'Alternate legs smoothly'],
  },
  pull: {
    phase1: 'Extend arms with controlled stretch',
    phase2: 'Pull elbows back & squeeze shoulder blades',
    steps: ['Avoid shrugging shoulders toward ears', 'Lead the pull with your elbows', 'Pause 1s at peak contraction'],
  },
  curl: {
    phase1: 'Lower slowly to full extension',
    phase2: 'Curl up keeping elbows pinned',
    steps: ['Keep upper arms stationary at your sides', 'Avoid swinging your torso', 'Squeeze biceps at the top'],
  },
  plank: {
    phase1: 'Engage core, glutes & quads',
    phase2: 'Hold steady & breathe evenly',
    steps: ['Keep hips level — do not sag or pike', 'Gaze slightly ahead of your hands', 'Take slow, steady breaths'],
  },
  crunch: {
    phase1: 'Reset shoulders/legs with control',
    phase2: 'Curl ribs toward pelvis & exhale',
    steps: ['Avoid pulling on your neck', 'Focus on squeezing your abs', 'Move smoothly without momentum'],
  },
  cardio: {
    phase1: 'Load & absorb softly on balls of feet',
    phase2: 'Explode upward with steady rhythm',
    steps: ['Land softly to protect your joints', 'Keep a brisk, sustainable cadence', 'Breathe rhythmically'],
  },
  stretch: {
    phase1: 'Ease gently into the stretch',
    phase2: 'Deepen slightly on each exhale',
    steps: ['Never force into sharp pain', 'Relax shoulders and jaw', 'Hold steady and breathe deeply'],
  },
}

/** Realistic articulated SVG athlete with joint-level biomechanics & equipment props */
function AnimatedFigure({
  pattern,
  playing,
  speed,
}: {
  pattern: MovementPattern
  playing: boolean
  speed: 1 | 0.5
}) {
  const dur = speed === 1 ? 2.2 : 4.0
  const repeat = playing ? Infinity : 0

  return (
    <svg viewBox="0 0 260 170" className="w-full h-48 select-none">
      <defs>
        <radialGradient id="demoGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="musclePulse" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#E879F9" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="torsoGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="limbGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>

      {/* Floor & subtle perspective grid */}
      <ellipse cx="130" cy="148" rx="88" ry="8" fill="rgba(139,92,246,0.12)" />
      <line x1="22" y1="146" x2="238" y2="146" stroke="var(--border)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="130" cy="88" r="72" fill="url(#demoGlow)" />

      {/* PUSH-UP: articulated elbow bend & plank body */}
      {pattern === 'pushup' && (
        <g>
          {/* Exercise mat */}
          <rect x="34" y="142" width="190" height="5" rx="2.5" fill="rgba(139,92,246,0.28)" />
          {/* Fixed feet/toes */}
          <circle cx="52" cy="139" r="4.5" fill="#DDD6FE" />
          {/* Articulated body pivoting from toes (52, 139) */}
          <motion.g
            animate={playing ? { rotate: [0, 12, 0] } : { rotate: 0 }}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
            style={{ originX: '52px', originY: '139px' }}
          >
            {/* Legs */}
            <line x1="54" y1="138" x2="108" y2="118" stroke="url(#limbGrad)" strokeWidth="9" strokeLinecap="round" />
            {/* Pelvis/Core */}
            <rect x="104" y="102" width="60" height="16" rx="8" transform="rotate(-17 104 102)" fill="url(#torsoGrad)" />
            {/* Working chest/tricep glow */}
            <motion.circle
              cx="154"
              cy="98"
              r="18"
              fill="url(#musclePulse)"
              animate={playing ? { opacity: [0.3, 0.9, 0.3], scale: [0.9, 1.15, 0.9] } : {}}
              transition={{ duration: dur, repeat }}
            />
            {/* Head */}
            <circle cx="176" cy="86" r="10.5" fill="#EDE9FE" />
            <circle cx="180" cy="85" r="1.5" fill="#4C1D95" />
          </motion.g>
          {/* Articulated Arm (shoulder -> elbow -> planted hand) */}
          <motion.line
            x1="160"
            y1="97"
            x2="150"
            y2="120"
            stroke="#C4B5FD"
            strokeWidth="7"
            strokeLinecap="round"
            animate={playing ? { y1: [97, 118, 97], x2: [152, 138, 152], y2: [120, 127, 120] } : {}}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          />
          <motion.line
            x1="152"
            y1="120"
            x2="162"
            y2="142"
            stroke="#A78BFA"
            strokeWidth="6.5"
            strokeLinecap="round"
            animate={playing ? { x1: [152, 138, 152], y1: [120, 127, 120] } : {}}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          />
          <ellipse cx="164" cy="143" rx="6" ry="3" fill="#EDE9FE" />
        </g>
      )}

      {/* PLANK: isometric core pulse & breathing waves */}
      {pattern === 'plank' && (
        <g>
          <rect x="34" y="142" width="190" height="5" rx="2.5" fill="rgba(139,92,246,0.28)" />
          <motion.g
            animate={playing ? { y: [0, -2, 0] } : { y: 0 }}
            transition={{ duration: 2.2, repeat, ease: 'easeInOut' }}
          >
            {/* Legs */}
            <line x1="56" y1="138" x2="108" y2="115" stroke="url(#limbGrad)" strokeWidth="9" strokeLinecap="round" />
            <circle cx="54" cy="139" r="4.5" fill="#DDD6FE" />
            {/* Torso */}
            <rect x="104" y="102" width="64" height="16" rx="8" transform="rotate(-6 104 102)" fill="url(#torsoGrad)" />
            {/* Core isometric pulse */}
            <motion.ellipse
              cx="132"
              cy="112"
              rx="22"
              ry="12"
              fill="url(#musclePulse)"
              animate={playing ? { opacity: [0.35, 0.95, 0.35] } : {}}
              transition={{ duration: 1.8, repeat }}
            />
            {/* Forearms on mat */}
            <line x1="164" y1="106" x2="162" y2="138" stroke="#C4B5FD" strokeWidth="7" strokeLinecap="round" />
            <line x1="162" y1="138" x2="184" y2="140" stroke="#A78BFA" strokeWidth="6.5" strokeLinecap="round" />
            {/* Head */}
            <circle cx="182" cy="96" r="10.5" fill="#EDE9FE" />
          </motion.g>
        </g>
      )}

      {/* SQUAT / LUNGE: hip-hinge + knee bend + shoes */}
      {(pattern === 'squat' || pattern === 'lunge') && (
        <g>
          {/* Fixed feet / sneakers */}
          <ellipse cx="114" cy="143" rx="9" ry="4" fill="#EDE9FE" />
          <ellipse cx="146" cy="143" rx="9" ry="4" fill="#EDE9FE" />
          {/* Shins (angled slightly forward at bottom) */}
          <motion.line
            x1="114"
            y1="141"
            x2="112"
            y2="108"
            stroke="#A78BFA"
            strokeWidth="8.5"
            strokeLinecap="round"
            animate={playing ? { x2: [112, 120, 112], y2: [108, 114, 108] } : {}}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          />
          <motion.line
            x1="146"
            y1="141"
            x2="144"
            y2="108"
            stroke="#A78BFA"
            strokeWidth="8.5"
            strokeLinecap="round"
            animate={playing ? { x2: [144, 152, 144], y2: [108, 114, 108] } : {}}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          />
          {/* Thighs (knee to hip) */}
          <motion.line
            x1="112"
            y1="108"
            x2="118"
            y2="78"
            stroke="#C4B5FD"
            strokeWidth="9.5"
            strokeLinecap="round"
            animate={playing ? { x1: [112, 120, 112], y1: [108, 114, 108], x2: [118, 104, 118], y2: [78, 108, 78] } : {}}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          />
          <motion.line
            x1="144"
            y1="108"
            x2="138"
            y2="78"
            stroke="#C4B5FD"
            strokeWidth="9.5"
            strokeLinecap="round"
            animate={playing ? { x1: [144, 152, 144], y1: [108, 114, 108], x2: [138, 124, 138], y2: [78, 108, 78] } : {}}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          />
          {/* Moving Upper Body (hips -> torso -> head -> counterbalance arms) */}
          <motion.g
            animate={playing ? { x: [0, -14, 0], y: [0, 30, 0] } : { x: 0, y: 0 }}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          >
            <motion.circle
              cx="128"
              cy="86"
              r="20"
              fill="url(#musclePulse)"
              animate={playing ? { opacity: [0.25, 0.9, 0.25] } : {}}
              transition={{ duration: dur, repeat }}
            />
            <rect x="119" y="42" width="18" height="40" rx="9" fill="url(#torsoGrad)" />
            <circle cx="128" cy="28" r="11" fill="#EDE9FE" />
            {/* Counterbalance arms */}
            <line x1="132" y1="50" x2="164" y2="62" stroke="#DDD6FE" strokeWidth="6.5" strokeLinecap="round" />
          </motion.g>
        </g>
      )}

      {/* PRESS / PULL / CURL: articulated upper-body + barbell/dumbbells */}
      {(pattern === 'press' || pattern === 'pull' || pattern === 'curl') && (
        <g>
          {/* Standing Lower Body */}
          <ellipse cx="116" cy="143" rx="8" ry="3.5" fill="#EDE9FE" />
          <ellipse cx="144" cy="143" rx="8" ry="3.5" fill="#EDE9FE" />
          <line x1="118" y1="96" x2="116" y2="141" stroke="url(#limbGrad)" strokeWidth="9" strokeLinecap="round" />
          <line x1="142" y1="96" x2="144" y2="141" stroke="url(#limbGrad)" strokeWidth="9" strokeLinecap="round" />
          {/* Torso & Head */}
          <rect x="119" y="50" width="22" height="48" rx="10" fill="url(#torsoGrad)" />
          <circle cx="130" cy="36" r="11" fill="#EDE9FE" />
          {/* Active upper-body glow */}
          <motion.circle
            cx="130"
            cy="58"
            r="22"
            fill="url(#musclePulse)"
            animate={playing ? { opacity: [0.3, 0.9, 0.3] } : {}}
            transition={{ duration: dur, repeat }}
          />
          {/* Articulated Arms + Barbell */}
          <motion.g
            animate={
              playing
                ? pattern === 'press'
                  ? { y: [0, -34, 0] }
                  : pattern === 'curl'
                  ? { y: [18, -14, 18] }
                  : { y: [-14, 14, -14] }
                : { y: 0 }
            }
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          >
            <line x1="114" y1="62" x2="96" y2="68" stroke="#C4B5FD" strokeWidth="6.5" strokeLinecap="round" />
            <line x1="146" y1="62" x2="164" y2="68" stroke="#C4B5FD" strokeWidth="6.5" strokeLinecap="round" />
            {/* Barbell */}
            <line x1="82" y1="68" x2="178" y2="68" stroke="#E879F9" strokeWidth="4.5" strokeLinecap="round" />
            <rect x="78" y="59" width="7" height="18" rx="2" fill="#A855F7" />
            <rect x="175" y="59" width="7" height="18" rx="2" fill="#A855F7" />
          </motion.g>
        </g>
      )}

      {/* CRUNCH: mat + articulated torso curl */}
      {pattern === 'crunch' && (
        <g>
          <rect x="34" y="142" width="190" height="5" rx="2.5" fill="rgba(139,92,246,0.28)" />
          {/* Bent knees */}
          <line x1="126" y1="134" x2="164" y2="108" stroke="url(#limbGrad)" strokeWidth="9" strokeLinecap="round" />
          <line x1="164" y1="108" x2="186" y2="139" stroke="#A78BFA" strokeWidth="8.5" strokeLinecap="round" />
          <ellipse cx="190" cy="141" rx="7" ry="3.5" fill="#EDE9FE" />
          {/* Core glow */}
          <motion.circle
            cx="118"
            cy="128"
            r="18"
            fill="url(#musclePulse)"
            animate={playing ? { opacity: [0.3, 0.95, 0.3] } : {}}
            transition={{ duration: dur, repeat }}
          />
          {/* Articulated Upper Torso */}
          <motion.g
            animate={playing ? { rotate: [0, 38, 0] } : { rotate: 0 }}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
            style={{ originX: '126px', originY: '134px' }}
          >
            <rect x="74" y="124" width="52" height="16" rx="8" fill="url(#torsoGrad)" />
            <circle cx="62" cy="126" r="10.5" fill="#EDE9FE" />
            <line x1="84" y1="126" x2="68" y2="112" stroke="#C4B5FD" strokeWidth="6" strokeLinecap="round" />
          </motion.g>
        </g>
      )}

      {/* CARDIO: dynamic jumping jack / athletic leap */}
      {pattern === 'cardio' && (
        <motion.g
          animate={playing ? { y: [0, -24, 0] } : { y: 0 }}
          transition={{ duration: dur * 0.6, repeat, ease: 'easeInOut' }}
        >
          <rect x="120" y="52" width="20" height="46" rx="10" fill="url(#torsoGrad)" />
          <circle cx="130" cy="38" r="11" fill="#EDE9FE" />
          {/* Dynamic Arms */}
          <motion.line
            x1="120"
            y1="58"
            x2="86"
            y2="34"
            stroke="#C4B5FD"
            strokeWidth="7"
            strokeLinecap="round"
            animate={playing ? { x2: [104, 82, 104], y2: [86, 30, 86] } : {}}
            transition={{ duration: dur * 0.6, repeat }}
          />
          <motion.line
            x1="140"
            y1="58"
            x2="174"
            y2="34"
            stroke="#C4B5FD"
            strokeWidth="7"
            strokeLinecap="round"
            animate={playing ? { x2: [156, 178, 156], y2: [86, 30, 86] } : {}}
            transition={{ duration: dur * 0.6, repeat }}
          />
          {/* Dynamic Legs */}
          <motion.line
            x1="124"
            y1="96"
            x2="104"
            y2="139"
            stroke="url(#limbGrad)"
            strokeWidth="8.5"
            strokeLinecap="round"
            animate={playing ? { x2: [120, 96, 120] } : {}}
            transition={{ duration: dur * 0.6, repeat }}
          />
          <motion.line
            x1="136"
            y1="96"
            x2="156"
            y2="139"
            stroke="url(#limbGrad)"
            strokeWidth="8.5"
            strokeLinecap="round"
            animate={playing ? { x2: [140, 164, 140] } : {}}
            transition={{ duration: dur * 0.6, repeat }}
          />
        </motion.g>
      )}

      {/* STRETCH: flowing mobility reach */}
      {pattern === 'stretch' && (
        <g>
          <rect x="34" y="142" width="190" height="5" rx="2.5" fill="rgba(139,92,246,0.28)" />
          <line x1="124" y1="102" x2="102" y2="140" stroke="url(#limbGrad)" strokeWidth="9" strokeLinecap="round" />
          <line x1="136" y1="102" x2="158" y2="140" stroke="url(#limbGrad)" strokeWidth="9" strokeLinecap="round" />
          <motion.g
            animate={playing ? { rotate: [-8, 14, -8] } : { rotate: 0 }}
            transition={{ duration: dur * 1.35, repeat, ease: 'easeInOut' }}
            style={{ originX: '130px', originY: '104px' }}
          >
            <rect x="121" y="56" width="18" height="48" rx="9" fill="url(#torsoGrad)" />
            <circle cx="130" cy="42" r="10.5" fill="#EDE9FE" />
            <line x1="130" y1="62" x2="168" y2="42" stroke="#C4B5FD" strokeWidth="6.5" strokeLinecap="round" />
          </motion.g>
        </g>
      )}
    </svg>
  )
}

export interface DemoExercise {
  name: string
  muscleGroup: string
  type: 'REPS' | 'TIMED'
  instructions?: string | null
}

export function ExerciseDemoCard({
  exercise,
  compact = false,
}: {
  exercise: DemoExercise
  compact?: boolean
}) {
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState<1 | 0.5>(1)
  const pattern = getMovementPattern(exercise.name, exercise.muscleGroup)
  const cues = PATTERN_CUES[pattern]
  const muscle = getMuscleMeta(exercise.muscleGroup)
  const equip = getEquipmentTag(exercise.name)

  return (
    <div className={cn('rounded-2xl glass overflow-hidden', compact ? 'p-3 space-y-2.5' : 'p-4 space-y-4')}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border', muscle.badgeClass)}>
            {muscle.symbol} {muscle.label}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--bg)]/60 border border-[var(--border)] text-[var(--muted)]">
            {equip.symbol} {equip.label}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSpeed(speed === 1 ? 0.5 : 1)}
            className="px-2 py-1 rounded-lg bg-[var(--bg)]/60 border border-[var(--border)] text-[10px] font-semibold"
          >
            {speed}x
          </button>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? 'Pause demo' : 'Play demo'}
            className="p-1.5 rounded-lg bg-purple-500/15 text-purple-500"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
          </button>
        </div>
      </div>

      {/* Animated Stage */}
      <div className="rounded-xl bg-[var(--bg)]/60 border border-[var(--border)] relative">
        <AnimatedFigure pattern={pattern} playing={playing} speed={speed} />
        <div className="px-3 pb-2.5 flex items-center justify-between text-[11px] text-[var(--muted)]">
          <span>1. {cues.phase1}</span>
          <span>2. {cues.phase2}</span>
        </div>
      </div>

      {!compact && (
        <div className="space-y-2 text-xs">
          {exercise.instructions && (
            <p className="text-[var(--fg)] font-medium leading-relaxed">{exercise.instructions}</p>
          )}
          <ul className="space-y-1 text-[var(--muted)]">
            {cues.steps.map((s, i) => (
              <li key={i} className="flex items-start gap-1.5">
                <span className="text-purple-500 font-bold">•</span>
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export function ExerciseDemoModal({
  exercise,
  onClose,
}: {
  exercise: DemoExercise
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="glass rounded-t-3xl md:rounded-2xl w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Video className="w-4 h-4 text-purple-500" />
            <h3 className="font-bold text-base">{exercise.name}</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close demo"
            className="p-2 rounded-xl hover:bg-[var(--surface-hover)] min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ExerciseDemoCard exercise={exercise} />

        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 text-white font-semibold text-sm min-h-[46px]"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
