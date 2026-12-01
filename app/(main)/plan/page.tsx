'use client'

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Copy, GripVertical, Plus, Search, Trash2, Video, X } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { cn, formatDuration, WEEKDAY_NAMES } from '@/lib/utils'
import { getEquipmentTag, getMuscleMeta } from '@/lib/exerciseMeta'
import { DemoExercise, ExerciseDemoModal } from '@/components/shared/ExerciseDemo'

interface Exercise {
  id: string
  name: string
  muscleGroup: string
  type: 'REPS' | 'TIMED'
  defaultSets: number
  defaultReps: number | null
  defaultDurationSec: number | null
  defaultRestSec: number
  instructions?: string | null
  isCustom: boolean
}

interface PlanItem {
  id: string
  exerciseId: string
  order: number
  sets: number
  reps: number | null
  weight: number | null
  durationSec: number | null
  restSec: number
  notes: string | null
  exercise: Exercise
}

interface PlanDay {
  id: string
  weekday: number
  isRestDay: boolean
  items: PlanItem[]
}

interface Plan {
  id: string
  name: string
  days: PlanDay[]
}

function SortableItem({
  item,
  onEdit,
  onDelete,
}: {
  item: PlanItem
  onEdit: () => void
  onDelete: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="p-3.5 rounded-2xl glass flex items-center gap-3"
    >
      <button
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${item.exercise.name}`}
        className="p-2 text-[var(--muted)] cursor-grab active:cursor-grabbing min-w-[40px] min-h-[40px] flex items-center justify-center"
      >
        <GripVertical className="w-5 h-5" />
      </button>

      <button onClick={onEdit} className="flex-1 text-left space-y-1">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="font-semibold text-sm">{item.exercise.name}</span>
          <span className={cn('inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border', getMuscleMeta(item.exercise.muscleGroup).badgeClass)}>
            {getMuscleMeta(item.exercise.muscleGroup).symbol} {getMuscleMeta(item.exercise.muscleGroup).label}
          </span>
        </div>
        <div className="text-xs text-[var(--muted)]">
          {getEquipmentTag(item.exercise.name).symbol} {item.sets} sets ×{' '}
          {item.exercise.type === 'TIMED'
            ? formatDuration(item.durationSec ?? 30)
            : `${item.reps ?? 10} reps${item.weight ? ` @ ${item.weight}` : ''}`}{' '}
          · Rest {item.restSec}s
        </div>
      </button>

      <button
        onClick={onDelete}
        aria-label={`Remove ${item.exercise.name}`}
        className="p-2 text-[var(--muted)] hover:text-red-500 min-w-[40px] min-h-[40px] flex items-center justify-center"
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  )
}

export default function PlanPage() {
  const qc = useQueryClient()
  const [selectedWeekday, setSelectedWeekday] = useState(1)
  useEffect(() => {
    setSelectedWeekday(new Date().getDay())
  }, [])
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [searchQ, setSearchQ] = useState('')
  const [muscleFilter, setMuscleFilter] = useState('all')
  const [editingItem, setEditingItem] = useState<PlanItem | null>(null)
  const [copyModalOpen, setCopyModalOpen] = useState(false)
  const [demoExercise, setDemoExercise] = useState<DemoExercise | null>(null)
  const [copyTargets, setCopyTargets] = useState<number[]>([])
  const [customOpen, setCustomOpen] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customMuscle, setCustomMuscle] = useState('chest')
  const [customType, setCustomType] = useState<'REPS' | 'TIMED'>('REPS')

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const { data, isLoading } = useQuery<{ plan: Plan | null }>({
    queryKey: ['plan', 'active'],
    queryFn: () => apiFetch('/api/plans/active'),
  })

  const { data: libData } = useQuery<{ exercises: Exercise[] }>({
    queryKey: ['exercises', searchQ, muscleFilter],
    queryFn: () =>
      apiFetch(`/api/exercises?q=${encodeURIComponent(searchQ)}&muscle=${encodeURIComponent(muscleFilter)}`),
    enabled: libraryOpen,
  })

  const plan = data?.plan
  const currentDay = plan?.days.find((d) => d.weekday === selectedWeekday)

  const saveDay = async (isRestDay: boolean, items: PlanItem[]) => {
    if (!plan) return
    await apiFetch(`/api/plans/${plan.id}/days/${selectedWeekday}`, {
      method: 'PUT',
      body: JSON.stringify({
        isRestDay,
        items: items.map((it) => ({
          exerciseId: it.exerciseId,
          sets: it.sets,
          reps: it.reps,
          weight: it.weight,
          durationSec: it.durationSec,
          restSec: it.restSec,
          notes: it.notes,
        })),
      }),
    })
    qc.invalidateQueries({ queryKey: ['plan', 'active'] })
    qc.invalidateQueries({ queryKey: ['today'] })
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id || !currentDay) return
    const oldIndex = currentDay.items.findIndex((i) => i.id === active.id)
    const newIndex = currentDay.items.findIndex((i) => i.id === over.id)
    const reordered = arrayMove(currentDay.items, oldIndex, newIndex)
    await saveDay(currentDay.isRestDay, reordered)
  }

  const addExercise = async (ex: Exercise) => {
    if (!currentDay) return
    const newItem: PlanItem = {
      id: `temp-${Date.now()}`,
      exerciseId: ex.id,
      order: currentDay.items.length,
      sets: ex.defaultSets,
      reps: ex.type === 'REPS' ? (ex.defaultReps ?? 10) : null,
      weight: null,
      durationSec: ex.type === 'TIMED' ? (ex.defaultDurationSec ?? 30) : null,
      restSec: ex.defaultRestSec,
      notes: null,
      exercise: ex,
    }
    await saveDay(false, [...currentDay.items, newItem])
    setLibraryOpen(false)
  }

  const createCustomExercise = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!customName.trim()) return
    const res = await apiFetch<{ exercise: Exercise }>('/api/exercises', {
      method: 'POST',
      body: JSON.stringify({
        name: customName.trim(),
        muscleGroup: customMuscle,
        type: customType,
        defaultSets: 3,
        defaultReps: customType === 'REPS' ? 10 : null,
        defaultDurationSec: customType === 'TIMED' ? 30 : null,
        defaultRestSec: 60,
      }),
    })
    setCustomName('')
    setCustomOpen(false)
    qc.invalidateQueries({ queryKey: ['exercises'] })
    await addExercise(res.exercise)
  }

  const handleCopyDay = async () => {
    if (!plan || copyTargets.length === 0) return
    await apiFetch(`/api/plans/${plan.id}/days/${selectedWeekday}/copy`, {
      method: 'POST',
      body: JSON.stringify({ toWeekdays: copyTargets }),
    })
    setCopyModalOpen(false)
    setCopyTargets([])
    qc.invalidateQueries({ queryKey: ['plan', 'active'] })
    qc.invalidateQueries({ queryKey: ['today'] })
  }

  const importTemplate = async (template: 'ppl' | 'full_body' | 'seven_min') => {
    const names = {
      ppl: 'Push / Pull / Legs',
      full_body: 'Full Body 3x',
      seven_min: '7-Minute Workout',
    }
    await apiFetch('/api/plans', {
      method: 'POST',
      body: JSON.stringify({ name: names[template], isActive: true, template }),
    })
    qc.invalidateQueries({ queryKey: ['plan', 'active'] })
    qc.invalidateQueries({ queryKey: ['today'] })
  }

  if (isLoading) {
    return <div className="h-64 rounded-2xl bg-[var(--surface)] animate-pulse" />
  }

  if (!plan) {
    return (
      <div className="p-8 rounded-2xl glass text-center space-y-4">
        <h1 className="text-xl font-bold">No Active Plan</h1>
        <p className="text-sm text-[var(--muted)]">Pick a starter template or create a custom weekly plan.</p>
        <div className="flex flex-wrap gap-2 justify-center">
          <button onClick={() => importTemplate('full_body')} className="px-4 py-2.5 rounded-xl bg-purple-500 text-white text-sm font-semibold min-h-[44px]">
            Full Body (3d)
          </button>
          <button onClick={() => importTemplate('ppl')} className="px-4 py-2.5 rounded-xl bg-[var(--surface-hover)] text-sm font-semibold min-h-[44px]">
            Push / Pull / Legs
          </button>
          <button onClick={() => importTemplate('seven_min')} className="px-4 py-2.5 rounded-xl bg-[var(--surface-hover)] text-sm font-semibold min-h-[44px]">
            7-Minute Workout
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5 pb-20">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{plan.name}</h1>
          <p className="text-xs text-[var(--muted)]">Tap a day to edit exercises or drag to reorder</p>
        </div>
        <button
          onClick={() => setCopyModalOpen(true)}
          className="px-3 py-2 rounded-xl glass text-xs font-medium flex items-center gap-1.5 min-h-[40px]"
        >
          <Copy className="w-3.5 h-3.5" /> Copy Day
        </button>
      </div>

      {/* Day Tabs */}
      <div className="grid grid-cols-7 gap-1.5">
        {[1, 2, 3, 4, 5, 6, 0].map((wd) => {
          const day = plan.days.find((d) => d.weekday === wd)
          const selected = selectedWeekday === wd
          return (
            <button
              key={wd}
              onClick={() => setSelectedWeekday(wd)}
              className={cn(
                'py-2.5 rounded-xl text-xs font-semibold flex flex-col items-center gap-0.5 border transition-all min-h-[52px] justify-center',
                selected
                  ? 'bg-purple-500 text-white border-purple-500'
                  : 'bg-[var(--surface)] border-[var(--border)] text-[var(--muted)]'
              )}
            >
              <span>{WEEKDAY_NAMES[wd]}</span>
              <span className="text-[10px] opacity-80">
                {day?.isRestDay ? 'Rest' : `${day?.items.length ?? 0}`}
              </span>
            </button>
          )
        })}
      </div>

      {/* Rest Day Toggle */}
      <div className="flex items-center justify-between p-3.5 rounded-2xl glass">
        <span className="text-sm font-medium">Mark {WEEKDAY_NAMES[selectedWeekday]} as Rest Day</span>
        <button
          role="switch"
          aria-checked={currentDay?.isRestDay ?? false}
          onClick={() => saveDay(!(currentDay?.isRestDay ?? false), currentDay?.items ?? [])}
          className={cn(
            'w-12 h-7 rounded-full transition-colors p-1',
            currentDay?.isRestDay ? 'bg-amber-500' : 'bg-[var(--border)]'
          )}
        >
          <div
            className={cn(
              'w-5 h-5 rounded-full bg-white transition-transform',
              currentDay?.isRestDay ? 'translate-x-5' : 'translate-x-0'
            )}
          />
        </button>
      </div>

      {/* Exercise List */}
      {!currentDay?.isRestDay && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={(currentDay?.items ?? []).map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2.5">
              {(currentDay?.items ?? []).map((item) => (
                <SortableItem
                  key={item.id}
                  item={item}
                  onEdit={() => setEditingItem(item)}
                  onDelete={() =>
                    saveDay(
                      false,
                      (currentDay?.items ?? []).filter((i) => i.id !== item.id)
                    )
                  }
                />
              ))}
              {(currentDay?.items.length ?? 0) === 0 && (
                <div className="p-8 rounded-2xl border border-dashed border-[var(--border)] text-center text-sm text-[var(--muted)]">
                  No exercises yet. Tap &quot;+ Add exercise&quot; below.
                </div>
              )}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {/* Quick Templates */}
      <div className="pt-2 space-y-2">
        <p className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">Switch Template</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => importTemplate('full_body')} className="px-3 py-2 rounded-xl glass text-xs font-medium min-h-[40px]">
            Full Body 3x
          </button>
          <button onClick={() => importTemplate('ppl')} className="px-3 py-2 rounded-xl glass text-xs font-medium min-h-[40px]">
            Push / Pull / Legs
          </button>
          <button onClick={() => importTemplate('seven_min')} className="px-3 py-2 rounded-xl glass text-xs font-medium min-h-[40px]">
            7-Min Workout
          </button>
        </div>
      </div>

      {/* Floating Add Button */}
      <button
        onClick={() => setLibraryOpen(true)}
        className="fixed bottom-20 md:bottom-8 right-5 z-30 px-5 py-3.5 rounded-full bg-purple-500 hover:bg-purple-600 text-white font-semibold shadow-lg flex items-center gap-2 min-h-[52px]"
      >
        <Plus className="w-5 h-5" /> Add exercise
      </button>

      {/* Exercise Library Modal */}
      {libraryOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="glass rounded-t-3xl md:rounded-2xl w-full max-w-lg max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
              <h2 className="font-bold text-lg">Exercise Library</h2>
              <button onClick={() => setLibraryOpen(false)} className="p-2 rounded-xl min-w-[40px] min-h-[40px]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3 border-b border-[var(--border)]">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-[var(--muted)]" />
                <input
                  type="text"
                  placeholder="Search exercises..."
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm"
                />
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {['all', 'chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'flexibility'].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMuscleFilter(m)}
                    className={cn(
                      'px-3 py-1.5 rounded-full text-xs font-medium capitalize shrink-0',
                      muscleFilter === m
                        ? 'bg-purple-500 text-white'
                        : 'bg-[var(--bg)] text-[var(--muted)]'
                    )}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setCustomOpen(!customOpen)}
                className="text-xs font-semibold text-purple-500 hover:underline"
              >
                + Create custom exercise
              </button>
              {customOpen && (
                <form onSubmit={createCustomExercise} className="p-3 rounded-xl bg-[var(--bg)] space-y-2.5">
                  <input
                    type="text"
                    required
                    placeholder="Exercise name"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg glass text-sm"
                  />
                  <div className="flex gap-2">
                    <select
                      value={customMuscle}
                      onChange={(e) => setCustomMuscle(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg glass text-sm"
                    >
                      {['chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'flexibility'].map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                    <select
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value as 'REPS' | 'TIMED')}
                      className="flex-1 px-3 py-2 rounded-lg glass text-sm"
                    >
                      <option value="REPS">Reps</option>
                      <option value="TIMED">Timed</option>
                    </select>
                  </div>
                  <button type="submit" className="w-full py-2 rounded-lg bg-purple-500 text-white text-sm font-semibold">
                    Save & Add
                  </button>
                </form>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {(libData?.exercises ?? []).map((ex) => (
                <div
                  key={ex.id}
                  className="w-full p-3 rounded-xl hover:bg-[var(--surface-hover)] flex items-center justify-between min-h-[52px] gap-2"
                >
                  <button
                    type="button"
                    onClick={() => addExercise(ex)}
                    className="flex-1 text-left pr-2 space-y-0.5"
                  >
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-sm">{ex.name}</span>
                      <span className={cn('inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border', getMuscleMeta(ex.muscleGroup).badgeClass)}>
                        {getMuscleMeta(ex.muscleGroup).symbol} {getMuscleMeta(ex.muscleGroup).label}
                      </span>
                      <span className="text-[10px] text-[var(--muted)]">
                        {getEquipmentTag(ex.name).symbol} {getEquipmentTag(ex.name).label}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {ex.type === 'TIMED' ? `⏱️ ${ex.defaultDurationSec}s` : `🔁 ${ex.defaultSets}×${ex.defaultReps}`}
                    </div>
                    {ex.instructions && (
                      <div className="text-[11px] text-[var(--muted)] line-clamp-1">{ex.instructions}</div>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoExercise(ex)}
                    aria-label={`Watch demo for ${ex.name}`}
                    className="p-2 rounded-lg glass hover:bg-[var(--surface-hover)] text-purple-500 shrink-0"
                  >
                    <Video className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => addExercise(ex)}
                    aria-label={`Add ${ex.name}`}
                    className="p-2 rounded-lg bg-purple-500/15 text-purple-500 shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Item Sheet */}
      {editingItem && currentDay && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center">
          <div className="glass rounded-t-3xl md:rounded-2xl w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg">{editingItem.exercise.name}</h2>
              <button onClick={() => setEditingItem(null)} className="p-2"><X className="w-5 h-5" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <label className="space-y-1">
                <span className="text-xs text-[var(--muted)]">Sets</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={editingItem.sets}
                  onChange={(e) => setEditingItem({ ...editingItem, sets: Number(e.target.value) || 1 })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
                />
              </label>
              {editingItem.exercise.type === 'REPS' ? (
                <label className="space-y-1">
                  <span className="text-xs text-[var(--muted)]">Reps</span>
                  <input
                    type="number"
                    min={1}
                    value={editingItem.reps ?? 10}
                    onChange={(e) => setEditingItem({ ...editingItem, reps: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
                  />
                </label>
              ) : (
                <label className="space-y-1">
                  <span className="text-xs text-[var(--muted)]">Duration (sec)</span>
                  <input
                    type="number"
                    min={5}
                    value={editingItem.durationSec ?? 30}
                    onChange={(e) => setEditingItem({ ...editingItem, durationSec: Number(e.target.value) || 5 })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
                  />
                </label>
              )}
              <label className="space-y-1">
                <span className="text-xs text-[var(--muted)]">Rest (sec)</span>
                <input
                  type="number"
                  min={0}
                  value={editingItem.restSec}
                  onChange={(e) => setEditingItem({ ...editingItem, restSec: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
                />
              </label>
              {editingItem.exercise.type === 'REPS' && (
                <label className="space-y-1">
                  <span className="text-xs text-[var(--muted)]">Weight (optional)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={editingItem.weight ?? ''}
                    onChange={(e) => setEditingItem({ ...editingItem, weight: e.target.value ? Number(e.target.value) : null })}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
                  />
                </label>
              )}
            </div>
            <label className="block space-y-1 text-sm">
              <span className="text-xs text-[var(--muted)]">Notes</span>
              <input
                type="text"
                value={editingItem.notes ?? ''}
                onChange={(e) => setEditingItem({ ...editingItem, notes: e.target.value || null })}
                placeholder="Form cue or reminder..."
                className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
              />
            </label>
            <button
              onClick={async () => {
                const updated = currentDay.items.map((i) => (i.id === editingItem.id ? editingItem : i))
                await saveDay(currentDay.isRestDay, updated)
                setEditingItem(null)
              }}
              className="w-full py-3.5 rounded-2xl bg-purple-500 text-white font-semibold min-h-[48px]"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}

      {/* Copy Day Modal */}
      {copyModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="glass rounded-2xl p-5 max-w-sm w-full space-y-4">
            <h2 className="font-bold text-lg">Copy {WEEKDAY_NAMES[selectedWeekday]} to…</h2>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4, 5, 6, 0].filter((d) => d !== selectedWeekday).map((d) => {
                const checked = copyTargets.includes(d)
                return (
                  <button
                    key={d}
                    onClick={() =>
                      setCopyTargets(checked ? copyTargets.filter((x) => x !== d) : [...copyTargets, d])
                    }
                    className={cn(
                      'py-2.5 rounded-xl border text-xs font-semibold min-h-[44px]',
                      checked ? 'bg-purple-500 text-white border-purple-500' : 'border-[var(--border)]'
                    )}
                  >
                    {WEEKDAY_NAMES[d]}
                  </button>
                )
              })}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setCopyModalOpen(false)} className="flex-1 py-2.5 rounded-xl border border-[var(--border)] text-sm">
                Cancel
              </button>
              <button onClick={handleCopyDay} className="flex-1 py-2.5 rounded-xl bg-purple-500 text-white text-sm font-semibold">
                Copy
              </button>
            </div>
          </div>
        </div>
      )}
      {demoExercise && (
        <ExerciseDemoModal exercise={demoExercise} onClose={() => setDemoExercise(null)} />
      )}
    </div>
  )
}

