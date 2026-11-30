import { ExerciseType, PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const EXERCISES: Array<{
  name: string
  muscleGroup: string
  type: ExerciseType
  defaultSets: number
  defaultReps?: number
  defaultDurationSec?: number
  defaultRestSec: number
  instructions: string
}> = [
  // CHEST
  { name: 'Push-Up', muscleGroup: 'chest', type: 'REPS', defaultSets: 3, defaultReps: 15, defaultRestSec: 60, instructions: 'Start in plank position, lower your chest to the floor, then push back up.' },
  { name: 'Bench Press', muscleGroup: 'chest', type: 'REPS', defaultSets: 4, defaultReps: 8, defaultRestSec: 90, instructions: 'Lie on bench, grip bar slightly wider than shoulder-width, lower to chest, press up.' },
  { name: 'Incline Push-Up', muscleGroup: 'chest', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Hands elevated on a bench or surface, perform a push-up.' },
  { name: 'Chest Fly', muscleGroup: 'chest', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Lie on bench, hold dumbbells above chest, lower arms wide, bring back together.' },
  
  // BACK
  { name: 'Pull-Up', muscleGroup: 'back', type: 'REPS', defaultSets: 3, defaultReps: 8, defaultRestSec: 90, instructions: 'Hang from bar, pull yourself up until chin is over bar.' },
  { name: 'Bent-Over Row', muscleGroup: 'back', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 75, instructions: 'Hinge at hips, hold weights, pull them to your ribcage.' },
  { name: 'Lat Pulldown', muscleGroup: 'back', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Sit at cable machine, pull bar down to upper chest.' },
  { name: 'Superman', muscleGroup: 'back', type: 'REPS', defaultSets: 3, defaultReps: 15, defaultRestSec: 45, instructions: 'Lie face down, lift arms and legs off ground simultaneously.' },
  
  // LEGS
  { name: 'Squat', muscleGroup: 'legs', type: 'REPS', defaultSets: 4, defaultReps: 10, defaultRestSec: 90, instructions: 'Stand feet shoulder-width apart, lower hips back and down until thighs are parallel.' },
  { name: 'Lunge', muscleGroup: 'legs', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Step forward, lower back knee toward ground, return to start. Alternate legs.' },
  { name: 'Romanian Deadlift', muscleGroup: 'legs', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 75, instructions: 'Hold weights, hinge at hips keeping back straight, lower weights along legs.' },
  { name: 'Calf Raise', muscleGroup: 'legs', type: 'REPS', defaultSets: 3, defaultReps: 20, defaultRestSec: 45, instructions: 'Stand on edge of step, raise heels as high as possible, lower slowly.' },
  { name: 'Glute Bridge', muscleGroup: 'legs', type: 'REPS', defaultSets: 3, defaultReps: 15, defaultRestSec: 60, instructions: 'Lie on back, feet flat, push hips toward ceiling squeezing glutes.' },
  { name: 'Step-Up', muscleGroup: 'legs', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Step onto a box or bench one foot at a time, step back down.' },
  { name: 'Wall Sit', muscleGroup: 'legs', type: 'TIMED', defaultSets: 3, defaultDurationSec: 45, defaultRestSec: 60, instructions: 'Slide down a wall until thighs are parallel to floor. Hold.' },
  
  // SHOULDERS
  { name: 'Overhead Press', muscleGroup: 'shoulders', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 75, instructions: 'Press dumbbells or barbell from shoulder height to overhead.' },
  { name: 'Lateral Raise', muscleGroup: 'shoulders', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Hold dumbbells at sides, raise arms to shoulder height keeping slight bend in elbow.' },
  { name: 'Front Raise', muscleGroup: 'shoulders', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Hold weights at thighs, raise forward to shoulder height with straight arms.' },
  { name: 'Face Pull', muscleGroup: 'shoulders', type: 'REPS', defaultSets: 3, defaultReps: 15, defaultRestSec: 60, instructions: 'Using cable or band at face height, pull toward face with elbows high.' },
  
  // ARMS / BICEPS
  { name: 'Bicep Curl', muscleGroup: 'arms', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Hold dumbbells, curl toward shoulders keeping elbows at sides.' },
  { name: 'Hammer Curl', muscleGroup: 'arms', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Hold dumbbells in neutral grip, curl up. Targets brachialis.' },
  { name: 'Concentration Curl', muscleGroup: 'arms', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 60, instructions: 'Seated, rest elbow on inner thigh, curl dumbbell to shoulder.' },
  
  // ARMS / TRICEPS
  { name: 'Tricep Pushdown', muscleGroup: 'arms', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Using cable or band, push hands down keeping elbows at sides.' },
  { name: 'Diamond Push-Up', muscleGroup: 'arms', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 60, instructions: 'Push-up with hands close together forming diamond shape.' },
  { name: 'Overhead Tricep Extension', muscleGroup: 'arms', type: 'REPS', defaultSets: 3, defaultReps: 12, defaultRestSec: 60, instructions: 'Hold dumbbell overhead, lower behind head, extend back up.' },
  
  // CORE
  { name: 'Plank', muscleGroup: 'core', type: 'TIMED', defaultSets: 3, defaultDurationSec: 30, defaultRestSec: 60, instructions: 'Hold push-up position on forearms or hands, body straight, engage core.' },
  { name: 'Crunch', muscleGroup: 'core', type: 'REPS', defaultSets: 3, defaultReps: 20, defaultRestSec: 45, instructions: 'Lie on back, hands behind head, curl shoulders toward knees.' },
  { name: 'Mountain Climber', muscleGroup: 'core', type: 'TIMED', defaultSets: 3, defaultDurationSec: 30, defaultRestSec: 45, instructions: 'In plank position, alternate driving knees to chest rapidly.' },
  { name: 'Russian Twist', muscleGroup: 'core', type: 'REPS', defaultSets: 3, defaultReps: 20, defaultRestSec: 45, instructions: 'Seated, lean back slightly, twist torso side to side.' },
  { name: 'Leg Raise', muscleGroup: 'core', type: 'REPS', defaultSets: 3, defaultReps: 15, defaultRestSec: 60, instructions: 'Lie flat, raise straight legs to 90°, lower slowly without touching floor.' },
  { name: 'Dead Bug', muscleGroup: 'core', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 60, instructions: 'Lie on back, extend opposite arm and leg, return and alternate.' },
  { name: 'Side Plank', muscleGroup: 'core', type: 'TIMED', defaultSets: 3, defaultDurationSec: 20, defaultRestSec: 45, instructions: 'Lie on side, prop up on forearm, hold body in straight line. Each side.' },
  { name: 'Bicycle Crunch', muscleGroup: 'core', type: 'REPS', defaultSets: 3, defaultReps: 20, defaultRestSec: 45, instructions: 'Crunch while bringing opposite elbow to opposite knee, alternating.' },
  
  // CARDIO
  { name: 'Jumping Jacks', muscleGroup: 'cardio', type: 'TIMED', defaultSets: 3, defaultDurationSec: 30, defaultRestSec: 30, instructions: 'Jump feet wide while raising arms overhead, then return.' },
  { name: 'Burpee', muscleGroup: 'cardio', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 60, instructions: 'Squat, jump feet back to plank, do push-up, jump feet forward, leap up.' },
  { name: 'High Knees', muscleGroup: 'cardio', type: 'TIMED', defaultSets: 3, defaultDurationSec: 30, defaultRestSec: 30, instructions: 'Run in place driving knees as high as possible.' },
  { name: 'Jump Rope', muscleGroup: 'cardio', type: 'TIMED', defaultSets: 3, defaultDurationSec: 60, defaultRestSec: 30, instructions: 'Jump rope for the duration, stay on balls of feet.' },
  { name: 'Box Jump', muscleGroup: 'cardio', type: 'REPS', defaultSets: 3, defaultReps: 8, defaultRestSec: 60, instructions: 'Jump with both feet onto a box, land softly, step back down.' },
  
  // FLEXIBILITY / STRETCH
  { name: 'Hip Flexor Stretch', muscleGroup: 'flexibility', type: 'TIMED', defaultSets: 2, defaultDurationSec: 30, defaultRestSec: 15, instructions: 'Kneel on one knee, push hips forward feeling stretch in front hip. Each side.' },
  { name: 'Hamstring Stretch', muscleGroup: 'flexibility', type: 'TIMED', defaultSets: 2, defaultDurationSec: 30, defaultRestSec: 15, instructions: 'Seated or standing, hinge forward toward toes keeping back straight.' },
  { name: 'Child\'s Pose', muscleGroup: 'flexibility', type: 'TIMED', defaultSets: 1, defaultDurationSec: 60, defaultRestSec: 0, instructions: 'Kneel, sit back on heels, extend arms forward on floor, relax.' },
  { name: 'Cat-Cow Stretch', muscleGroup: 'flexibility', type: 'TIMED', defaultSets: 2, defaultDurationSec: 30, defaultRestSec: 15, instructions: 'On hands and knees, alternate arching back up (cat) and dipping it down (cow).' },
  { name: 'Shoulder Cross Stretch', muscleGroup: 'flexibility', type: 'TIMED', defaultSets: 2, defaultDurationSec: 20, defaultRestSec: 10, instructions: 'Cross one arm in front of chest, hold with other arm. Each side.' },
  { name: 'Pigeon Pose', muscleGroup: 'flexibility', type: 'TIMED', defaultSets: 2, defaultDurationSec: 45, defaultRestSec: 15, instructions: 'From plank, bring one knee to wrist, extend other leg back, lower to ground.' },
  { name: 'Thoracic Rotation', muscleGroup: 'flexibility', type: 'REPS', defaultSets: 2, defaultReps: 10, defaultRestSec: 30, instructions: 'Seated or on hands/knees, rotate upper body to each side.' },
  
  // FULL BODY
  { name: 'Kettlebell Swing', muscleGroup: 'full-body', type: 'REPS', defaultSets: 3, defaultReps: 15, defaultRestSec: 60, instructions: 'Hip hinge, swing kettlebell between legs then drive hips to swing it to shoulder height.' },
  { name: 'Thrusters', muscleGroup: 'full-body', type: 'REPS', defaultSets: 3, defaultReps: 10, defaultRestSec: 75, instructions: 'Front squat into an overhead press in one fluid movement.' },
  { name: 'Turkish Get-Up', muscleGroup: 'full-body', type: 'REPS', defaultSets: 2, defaultReps: 5, defaultRestSec: 90, instructions: 'From lying with one arm extended holding weight, stand up keeping weight overhead.' },
  { name: 'Bear Crawl', muscleGroup: 'full-body', type: 'TIMED', defaultSets: 3, defaultDurationSec: 30, defaultRestSec: 45, instructions: 'On hands and feet (knees slightly off ground), crawl forward alternating arm and leg.' },
]

async function main() {
  console.log('🌱 Seeding database...')
  
  // Upsert exercises (safe to re-run)
  for (const ex of EXERCISES) {
    await prisma.exercise.upsert({
      where: { id: `prebuilt-${ex.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}` },
      update: ex,
      create: {
        id: `prebuilt-${ex.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`,
        ...ex,
        isCustom: false,
        ownerId: null,
      },
    })
  }
  
  console.log(`✅ Seeded ${EXERCISES.length} exercises`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

