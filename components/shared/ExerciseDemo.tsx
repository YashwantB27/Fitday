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
    <svg viewBox="0 0 240 160" className="w-full h-44 select-none">
      {/* Floor line */}
      <line x1="20" y1="140" x2="220" y2="140" stroke="var(--border)" strokeWidth="2" strokeLinecap="round" />

      {/* Ambient glow */}
      <defs>
        <radialGradient id="demoGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="120" cy="85" r="65" fill="url(#demoGlow)" />

      {pattern === 'pushup' && (
        <motion.g
          animate={playing ? { y: [0, 16, 0] } : { y: 0 }}
          transition={{ duration: dur, repeat, ease: 'easeInOut' }}
        >
          {/* Body in plank */}
          <line x1="65" y1="115" x2="155" y2="105" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
          {/* Head */}
          <circle cx="168" cy="100" r="10" fill="#C084FC" />
          {/* Arms */}
          <line x1="152" y1="108" x2="155" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          {/* Legs */}
          <line x1="65" y1="115" x2="45" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
        </motion.g>
      )}

      {pattern === 'plank' && (
        <motion.g
          animate={playing ? { scale: [1, 1.02, 1] } : { scale: 1 }}
          transition={{ duration: 2, repeat, ease: 'easeInOut' }}
          style={{ originX: '120px', originY: '115px' }}
        >
          <line x1="55" y1="112" x2="162" y2="108" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
          <circle cx="174" cy="103" r="10" fill="#C084FC" />
          <line x1="158" y1="110" x2="158" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="158" y1="138" x2="172" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="55" y1="112" x2="45" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
        </motion.g>
      )}

      {(pattern === 'squat' || pattern === 'lunge') && (
        <motion.g
          animate={playing ? { y: [0, 26, 0] } : { y: 0 }}
          transition={{ duration: dur, repeat, ease: 'easeInOut' }}
        >
          <circle cx="120" cy="36" r="11" fill="#C084FC" />
          <line x1="120" y1="48" x2="120" y2="88" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
          {/* Arms forward */}
          <line x1="120" y1="56" x2="150" y2="66" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          {/* Legs */}
          <line x1="120" y1="88" x2="104" y2="115" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="104" y1="115" x2="104" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="120" y1="88" x2="136" y2="115" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="136" y1="115" x2="136" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
        </motion.g>
      )}

      {(pattern === 'press' || pattern === 'pull' || pattern === 'curl') && (
        <g>
          {/* Torso */}
          <circle cx="120" cy="44" r="11" fill="#C084FC" />
          <line x1="120" y1="56" x2="120" y2="100" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
          <line x1="120" y1="100" x2="108" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="120" y1="100" x2="132" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          {/* Animated Arms + Bar/Dumbbells */}
          <motion.g
            animate={
              playing
                ? pattern === 'press'
                  ? { y: [0, -28, 0] }
                  : pattern === 'curl'
                  ? { y: [14, -14, 14] }
                  : { y: [-12, 12, -12] }
                : { y: 0 }
            }
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
          >
            <line x1="92" y1="68" x2="148" y2="68" stroke="#E879F9" strokeWidth="4" strokeLinecap="round" />
            <circle cx="88" cy="68" r="6" fill="#A855F7" />
            <circle cx="152" cy="68" r="6" fill="#A855F7" />
          </motion.g>
        </g>
      )}

      {pattern === 'crunch' && (
        <g>
          {/* Lower body on mat */}
          <line x1="115" y1="128" x2="165" y2="112" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="165" y1="112" x2="180" y2="136" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          {/* Animated Upper torso */}
          <motion.g
            animate={playing ? { rotate: [0, 32, 0] } : { rotate: 0 }}
            transition={{ duration: dur, repeat, ease: 'easeInOut' }}
            style={{ originX: '115px', originY: '128px' }}
          >
            <line x1="65" y1="128" x2="115" y2="128" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
            <circle cx="55" cy="122" r="10" fill="#C084FC" />
          </motion.g>
        </g>
      )}

      {pattern === 'cardio' && (
        <motion.g
          animate={playing ? { y: [0, -24, 0] } : { y: 0 }}
          transition={{ duration: dur * 0.65, repeat, ease: 'easeInOut' }}
        >
          <circle cx="120" cy="40" r="11" fill="#C084FC" />
          <line x1="120" y1="52" x2="120" y2="96" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
          <motion.line
            x1="120"
            y1="62"
            x2="86"
            y2="46"
            stroke="#A78BFA"
            strokeWidth="5"
            strokeLinecap="round"
            animate={playing ? { y2: [78, 36, 78] } : {}}
            transition={{ duration: dur * 0.65, repeat }}
          />
          <motion.line
            x1="120"
            y1="62"
            x2="154"
            y2="46"
            stroke="#A78BFA"
            strokeWidth="5"
            strokeLinecap="round"
            animate={playing ? { y2: [78, 36, 78] } : {}}
            transition={{ duration: dur * 0.65, repeat }}
          />
          <line x1="120" y1="96" x2="102" y2="136" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="120" y1="96" x2="138" y2="136" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
        </motion.g>
      )}

      {pattern === 'stretch' && (
        <motion.g
          animate={playing ? { rotate: [-6, 10, -6] } : { rotate: 0 }}
          transition={{ duration: dur * 1.3, repeat, ease: 'easeInOut' }}
          style={{ originX: '120px', originY: '130px' }}
        >
          <circle cx="120" cy="48" r="10" fill="#C084FC" />
          <line x1="120" y1="60" x2="120" y2="108" stroke="#8B5CF6" strokeWidth="7" strokeLinecap="round" />
          <line x1="120" y1="70" x2="152" y2="54" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="120" y1="108" x2="96" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
          <line x1="120" y1="108" x2="144" y2="138" stroke="#A78BFA" strokeWidth="5" strokeLinecap="round" />
        </motion.g>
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
