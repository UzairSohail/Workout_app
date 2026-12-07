import type { Exercise } from '../types';
import MORE from './moreExercises.json';

/**
 * Common gym exercises missing from free-exercise-db, written for this app. No photos yet,
 * so they show a placeholder and a link to a form video.
 */
type Row = [
  name: string,
  equipment: string,
  mechanic: 'compound' | 'isolation',
  primary: string[],
  secondary: string[],
  instructions: string[],
  category?: string,
];

const ROWS: Row[] = [
  // Legs and glutes
  ['Machine Hip Thrust', 'machine', 'compound', ['glutes'], ['hamstrings'], [
    'Sit with your upper back against the pad and the belt across your hips, feet flat and shoulder-width apart.',
    'Drive through your heels to lift your hips until your body is straight from shoulders to knees.',
    'Squeeze your glutes for a second at the top, then lower under control.',
  ]],
  ['Dumbbell Hip Thrust', 'dumbbell', 'compound', ['glutes'], ['hamstrings'], [
    'Sit with your upper back against a bench and a dumbbell resting on your hips.',
    'Plant your feet and drive your hips up until your thighs and torso are level.',
    'Pause and squeeze your glutes, then lower slowly.',
  ]],
  ['Bulgarian Split Squat', 'dumbbell', 'compound', ['quadriceps'], ['glutes', 'hamstrings'], [
    'Hold a dumbbell in each hand and stand a stride in front of a bench, resting the top of your back foot on it.',
    'Lower straight down until your front thigh is about parallel to the floor.',
    'Push through your front foot to stand back up. Finish all reps, then switch legs.',
  ]],
  ['Hack Squat Machine', 'machine', 'compound', ['quadriceps'], ['glutes'], [
    'Stand on the platform with your back and shoulders against the pads, feet shoulder-width apart.',
    'Release the safety handles and bend your knees to lower until your thighs are at least parallel to the platform.',
    'Drive through your whole foot to straighten your legs without locking your knees.',
  ]],
  ['Pendulum Squat', 'machine', 'compound', ['quadriceps'], ['glutes'], [
    'Set your shoulders under the pads and feet in the middle of the platform.',
    'Unlock the machine and sit down as deep as you can while keeping your heels down.',
    'Press back up to just short of locking your knees.',
  ]],
  ['Belt Squat', 'machine', 'compound', ['quadriceps'], ['glutes', 'adductors'], [
    'Attach the belt around your hips and stand on the platform with feet a little wider than shoulder-width.',
    'Squat down while keeping your chest up, letting the belt pull your hips straight down.',
    'Stand back up by driving through your feet.',
  ]],
  ['Seated Leg Press (Pin-Loaded)', 'machine', 'compound', ['quadriceps'], ['glutes', 'hamstrings'], [
    'Set the weight with the pin in the stack and adjust the seat so your knees start bent to about 90 degrees.',
    'Sit with your back against the pad and your feet flat on the platform, hip-width apart.',
    'Push the platform away until your legs are almost straight, without locking your knees.',
    'Let it come back slowly until the weight stack nearly touches down, then press again.',
  ]],
  ['Single-Leg Leg Press', 'machine', 'compound', ['quadriceps'], ['glutes', 'hamstrings'], [
    'Sit in the leg press and place one foot in the middle of the platform.',
    'Release the safeties and lower until your knee is bent to about 90 degrees.',
    'Press back up without locking your knee. Finish all reps, then switch legs.',
  ]],
  ['Pause Squat', 'barbell', 'compound', ['quadriceps'], ['glutes', 'hamstrings', 'lower back'], [
    'Set up as for a normal back squat with the bar on your upper back.',
    'Squat down to your usual depth and hold the bottom position still for 2–3 seconds while staying tight.',
    'Drive back up without bouncing.',
  ]],
  ['Heel-Elevated Goblet Squat', 'dumbbell', 'compound', ['quadriceps'], ['glutes'], [
    'Stand with your heels on a small plate or wedge, holding a dumbbell vertically against your chest.',
    'Squat down with your knees travelling forward over your toes, keeping your chest tall.',
    'Stand back up by pushing through the middle of your feet.',
  ]],
  ['Cossack Squat', 'body only', 'compound', ['adductors'], ['quadriceps', 'glutes'], [
    'Stand with your feet very wide and toes slightly out.',
    'Shift your weight to one side and squat down on that leg while the other stays straight with its toes up.',
    'Push back to the middle and repeat on the other side.',
  ]],
  ['Curtsy Lunge', 'dumbbell', 'compound', ['glutes'], ['quadriceps', 'adductors'], [
    'Stand tall holding dumbbells at your sides.',
    'Step one foot diagonally behind the other, as if curtsying, and lower until your front thigh is near parallel.',
    'Push through your front foot to return to standing. Alternate sides.',
  ]],
  ['Dumbbell Romanian Deadlift', 'dumbbell', 'compound', ['hamstrings'], ['glutes', 'lower back'], [
    'Stand holding dumbbells in front of your thighs, knees slightly bent.',
    'Push your hips back and slide the dumbbells down your legs, keeping your back flat, until you feel a strong stretch in your hamstrings.',
    'Drive your hips forward to stand back up and squeeze your glutes.',
  ]],
  ['Single-Leg Romanian Deadlift', 'dumbbell', 'compound', ['hamstrings'], ['glutes', 'lower back'], [
    'Stand on one leg holding a dumbbell in the opposite hand.',
    'Hinge at the hip, letting your free leg extend behind you, until your torso is close to parallel with the floor.',
    'Return to standing by driving your hips forward. Finish all reps, then switch sides.',
  ]],
  ['Nordic Hamstring Curl', 'body only', 'isolation', ['hamstrings'], ['glutes'], [
    'Kneel on a pad with your ankles anchored under something solid or held by a partner.',
    'Keeping your body straight from knees to head, lower yourself toward the floor as slowly as you can.',
    'Catch yourself with your hands, then push off lightly and pull back up with your hamstrings.',
  ]],
  ['Glute Kickback Machine', 'machine', 'isolation', ['glutes'], ['hamstrings'], [
    'Set up on the machine with your forearms or chest on the pad and one foot against the lever.',
    'Push the lever back and up by extending your hip until your leg is in line with your body.',
    'Squeeze your glute, then return slowly. Finish all reps, then switch legs.',
  ]],
  ['Tibialis Raise', 'body only', 'isolation', ['calves'], [], [
    'Lean your back against a wall with your heels about a foot in front of you.',
    'Lift your toes as high as you can toward your shins, keeping your heels on the floor.',
    'Lower slowly and repeat.',
  ]],
  ['Seated Calf Raise Machine', 'machine', 'isolation', ['calves'], [], [
    'Sit with the balls of your feet on the platform and the pad on your lower thighs.',
    'Release the safety and lower your heels as far as they go for a full stretch.',
    'Push up onto your toes as high as you can, pause, and lower slowly.',
  ]],
  // Chest
  ['Low-to-High Cable Fly', 'cable', 'isolation', ['chest'], ['shoulders'], [
    'Set both pulleys at the bottom and hold a handle in each hand, palms facing forward.',
    'With a slight bend in your elbows, sweep your hands up and together to chin height.',
    'Lower back to the start under control.',
  ]],
  ['High-to-Low Cable Fly', 'cable', 'isolation', ['chest'], ['shoulders'], [
    'Set both pulleys high, take a handle in each hand and step forward into a split stance.',
    'With a slight bend in your elbows, bring your hands down and together in front of your hips.',
    'Return slowly until you feel a stretch across your chest.',
  ]],
  ['Dumbbell Squeeze Press', 'dumbbell', 'compound', ['chest'], ['triceps'], [
    'Lie on a flat bench and press two dumbbells together over your chest, palms facing each other.',
    'Keep squeezing them together as you lower them to your chest.',
    'Press back up while keeping the dumbbells touching.',
  ]],
  ['Assisted Dip', 'machine', 'compound', ['triceps'], ['chest', 'shoulders'], [
    'Set the assistance weight, kneel or stand on the platform and grip the dip handles.',
    'Lower yourself until your elbows are bent to about 90 degrees, leaning slightly forward.',
    'Press back up to straight arms. More assistance weight makes it easier.',
  ]],
  // Back
  ['Assisted Pull-Up', 'machine', 'compound', ['lats'], ['biceps', 'middle back'], [
    'Set the assistance weight, kneel or stand on the platform and grip the bar a little wider than your shoulders.',
    'Pull yourself up until your chin clears the bar, driving your elbows down.',
    'Lower all the way down with control. More assistance weight makes it easier.',
  ]],
  ['Neutral-Grip Lat Pulldown', 'cable', 'compound', ['lats'], ['biceps', 'middle back'], [
    'Attach a close neutral-grip handle and sit with your thighs under the pads.',
    'Pull the handle to your upper chest, leaning back slightly and driving your elbows down.',
    'Let it rise slowly until your arms are straight.',
  ]],
  ['Single-Arm Cable Row', 'cable', 'compound', ['middle back'], ['lats', 'biceps'], [
    'Attach a single handle to a low or mid pulley and sit or stand facing it.',
    'Row the handle to your side, keeping your elbow close and your torso still.',
    'Reach forward slowly for a stretch. Finish all reps, then switch arms.',
  ]],
  ['Chest-Supported Machine Row', 'machine', 'compound', ['middle back'], ['lats', 'biceps', 'shoulders'], [
    'Set the seat so the pad supports your chest and you can just reach the handles.',
    'Pull the handles back, squeezing your shoulder blades together.',
    'Return slowly until your arms are straight.',
  ]],
  ['T-Bar Row', 'barbell', 'compound', ['middle back'], ['lats', 'biceps', 'lower back'], [
    'Straddle a landmine or T-bar row machine and grab the handles with your back flat and hips hinged.',
    'Row the weight to your chest, squeezing your shoulder blades.',
    'Lower until your arms are straight without rounding your back.',
  ]],
  ['Pendlay Row', 'barbell', 'compound', ['middle back'], ['lats', 'biceps', 'lower back'], [
    'Hinge until your torso is close to parallel with the floor, the bar resting on the ground.',
    'Pull the bar explosively to your lower chest.',
    'Lower it back to the floor and reset before each rep.',
  ]],
  ['Seal Row', 'barbell', 'compound', ['middle back'], ['lats', 'biceps'], [
    'Lie face down on a raised bench with the bar or dumbbells hanging below you.',
    'Row the weight up until it touches the bench, keeping your chest on the pad.',
    'Lower all the way down for a full stretch.',
  ]],
  ['Meadows Row', 'barbell', 'compound', ['middle back'], ['lats', 'biceps'], [
    'Stand side-on to a landmine bar, stagger your stance and grab the end of the bar with an overhand grip.',
    'Row the bar up and back toward your hip, keeping your torso still.',
    'Lower with control. Finish all reps, then switch sides.',
  ]],
  ['Kroc Row', 'dumbbell', 'compound', ['middle back'], ['lats', 'biceps', 'forearms'], [
    'Brace one hand on a bench and hold a heavy dumbbell in the other.',
    'Row it hard to your hip, allowing a little body movement, for high reps.',
    'Lower all the way down each rep. Switch arms when done.',
  ]],
  // Shoulders
  ['Machine Lateral Raise', 'machine', 'isolation', ['shoulders'], [], [
    'Sit with the pads against the outside of your upper arms.',
    'Raise your arms out to the sides until they reach shoulder height.',
    'Lower slowly.',
  ]],
  ['Single-Arm Cable Lateral Raise', 'cable', 'isolation', ['shoulders'], [], [
    'Stand side-on to a low pulley and take the handle in your far hand.',
    'Raise your arm out to the side to shoulder height with a slight bend in the elbow.',
    'Lower slowly. Finish all reps, then switch arms.',
  ]],
  ['Cable Y Raise', 'cable', 'isolation', ['shoulders'], ['traps'], [
    'Set both pulleys low and cross the cables, holding the left handle in your right hand and vice versa.',
    'Raise your arms up and out into a Y shape, thumbs up.',
    'Lower under control.',
  ]],
  ['Landmine Press', 'barbell', 'compound', ['shoulders'], ['chest', 'triceps'], [
    'Hold the end of a landmine bar at shoulder height in one hand, staggered stance.',
    'Press the bar up and forward until your arm is straight.',
    'Lower back to your shoulder. Finish all reps, then switch sides.',
  ]],
  ['Z Press', 'barbell', 'compound', ['shoulders'], ['triceps', 'abdominals'], [
    'Sit on the floor with your legs straight out and the bar racked at shoulder height.',
    'Press the bar overhead without leaning back.',
    'Lower it back to your upper chest.',
  ]],
  ['Landmine Squat to Press', 'barbell', 'compound', ['quadriceps'], ['shoulders', 'glutes', 'triceps'], [
    'Hold the end of a landmine bar with both hands at your chest, feet shoulder-width apart.',
    'Squat down, keeping your chest up and the bar close.',
    'Drive up out of the squat and use that momentum to press the bar up and forward until your arms are straight.',
    'Lower the bar back to your chest and go straight into the next squat.',
  ]],
  ['Landmine Squat', 'barbell', 'compound', ['quadriceps'], ['glutes'], [
    'Hold the end of a landmine bar at your chest with both hands, feet shoulder-width apart.',
    'Squat down between your knees, keeping your torso upright.',
    'Stand back up by driving through your feet.',
  ]],
  // Arms
  ['Bayesian Cable Curl', 'cable', 'isolation', ['biceps'], [], [
    'Stand facing away from a low pulley holding the handle behind you, arm stretched back.',
    'Curl the handle forward and up while keeping your elbow back.',
    'Lower slowly into the stretch. Finish all reps, then switch arms.',
  ]],
  ['Cable Triceps Kickback', 'cable', 'isolation', ['triceps'], [], [
    'Hinge forward next to a low pulley and hold the cable with your upper arm tucked by your side.',
    'Straighten your elbow until your arm points straight back.',
    'Return slowly without moving your upper arm.',
  ]],
  ['Single-Arm Cable Pushdown', 'cable', 'isolation', ['triceps'], [], [
    'Attach a single handle to a high pulley and keep your elbow tight to your side.',
    'Push the handle down until your arm is straight.',
    'Let it rise slowly to about 90 degrees. Finish all reps, then switch arms.',
  ]],
  // Core
  ["Captain's Chair Knee Raise", 'body only', 'isolation', ['abdominals'], [], [
    'Support yourself on the forearm pads of the captain\'s chair with your back against the pad.',
    'Lift your knees toward your chest, curling your pelvis up.',
    'Lower slowly without swinging.',
  ]],
  ['Hanging Knee Raise', 'body only', 'isolation', ['abdominals'], [], [
    'Hang from a pull-up bar with straight arms.',
    'Bring your knees up toward your chest, tilting your pelvis.',
    'Lower slowly without swinging.',
  ]],
  ['Hollow Body Hold', 'body only', 'isolation', ['abdominals'], [], [
    'Lie on your back with arms overhead and legs straight.',
    'Press your lower back into the floor and lift your shoulders and legs a few inches.',
    'Hold the position while breathing steadily.',
  ]],
  ['Bird Dog', 'body only', 'isolation', ['lower back'], ['abdominals', 'glutes'], [
    'Start on hands and knees with a flat back.',
    'Extend one arm forward and the opposite leg back until both are level with your body.',
    'Pause, return, and switch sides.',
  ]],
  ['Decline Sit-Up', 'body only', 'isolation', ['abdominals'], [], [
    'Lie on a decline bench with your feet hooked under the pads.',
    'Curl up until your torso is upright.',
    'Lower slowly back down.',
  ]],
  ['Copenhagen Plank', 'body only', 'isolation', ['adductors'], ['abdominals'], [
    'Lie on your side with your top leg resting on a bench and your forearm on the floor.',
    'Lift your hips so your body is in a straight line, held up by your top leg.',
    'Hold, then switch sides.',
  ]],
  ['Suitcase Carry', 'dumbbell', 'compound', ['abdominals'], ['forearms', 'traps'], [
    'Pick up a heavy dumbbell or kettlebell in one hand.',
    'Walk with it at your side, staying tall without leaning toward the weight.',
    'Switch hands and repeat.',
  ]],
  // Conditioning
  ['Burpee', 'body only', 'compound', ['quadriceps'], ['chest', 'shoulders', 'abdominals'], [
    'From standing, squat down and place your hands on the floor.',
    'Jump your feet back to a push-up position, do a push-up if you like, then jump your feet back in.',
    'Jump up with your arms overhead.',
  ], 'cardio'],
  ['Ski Erg', 'machine', 'compound', ['lats'], ['triceps', 'abdominals'], [
    'Stand facing the machine holding both handles overhead.',
    'Pull the handles down to your thighs, hinging at the hips.',
    'Return to the top and repeat at a steady rhythm.',
  ], 'cardio'],
  ['Incline Treadmill Walk', 'machine', 'compound', ['glutes'], ['calves', 'hamstrings'], [
    'Set the treadmill to a steep incline and a brisk walking pace.',
    'Walk without holding the rails, standing tall.',
  ], 'cardio'],
  ['Jumping Jacks', 'body only', 'compound', ['calves'], ['shoulders'], [
    'Stand with your feet together and arms at your sides.',
    'Jump your feet out while raising your arms overhead.',
    'Jump back to the start and repeat quickly.',
  ], 'cardio'],
  // Batch 2: variations people commonly ask for
  ['Landmine Row', 'barbell', 'compound', ['middle back'], ['lats', 'biceps'], [
    'Straddle a landmine bar, hinge forward with a flat back and hold the bar just behind the plates with both hands.',
    'Row the bar to your chest, squeezing your shoulder blades.',
    'Lower until your arms are straight.',
  ]],
  ['Landmine Romanian Deadlift', 'barbell', 'compound', ['hamstrings'], ['glutes', 'lower back'], [
    'Stand facing the end of a landmine bar and hold it with both hands at your hips.',
    'Push your hips back and lower the bar along your legs with a flat back.',
    'Drive your hips forward to stand tall.',
  ]],
  ['Landmine Reverse Lunge', 'barbell', 'compound', ['quadriceps'], ['glutes'], [
    'Hold the end of a landmine bar at your chest with both hands.',
    'Step one foot back and lower until both knees are bent to about 90 degrees.',
    'Push through your front foot to return. Alternate legs.',
  ]],
  ['Landmine Thruster', 'barbell', 'compound', ['quadriceps'], ['shoulders', 'glutes', 'triceps'], [
    'Hold the end of a landmine bar at your chest with both hands.',
    'Squat down, then drive up and press the bar overhead and forward in one movement.',
    'Lower the bar to your chest as you go into the next squat.',
  ]],
  ['Barbell Thruster', 'barbell', 'compound', ['quadriceps'], ['shoulders', 'glutes', 'triceps'], [
    'Hold a barbell in the front rack position on your shoulders.',
    'Front squat down, then drive up and use the momentum to press the bar overhead.',
    'Bring the bar back to your shoulders as you squat into the next rep.',
  ]],
  ['Dumbbell Thruster', 'dumbbell', 'compound', ['quadriceps'], ['shoulders', 'glutes', 'triceps'], [
    'Hold dumbbells at your shoulders.',
    'Squat down, then drive up and press the dumbbells overhead in one movement.',
    'Lower them to your shoulders as you go into the next squat.',
  ]],
  ['Dumbbell Clean and Press', 'dumbbell', 'compound', ['shoulders'], ['quadriceps', 'glutes', 'traps'], [
    'Start with dumbbells hanging at your sides.',
    'Hinge and explosively pull the dumbbells up to your shoulders, dipping your knees to catch them.',
    'Press them overhead, then lower back down to your sides.',
  ]],
  ['Dumbbell Snatch', 'dumbbell', 'compound', ['shoulders'], ['glutes', 'hamstrings', 'traps'], [
    'Stand over a dumbbell, squat down and grab it with one hand.',
    'Explode up through your hips and pull the dumbbell straight overhead in one motion, locking your arm out.',
    'Lower it to the floor under control. Alternate arms or finish one side first.',
  ]],
  ['Kettlebell Romanian Deadlift', 'kettlebells', 'compound', ['hamstrings'], ['glutes', 'lower back'], [
    'Hold a kettlebell in both hands in front of your thighs.',
    'Push your hips back and lower the bell along your legs with a flat back.',
    'Stand back up by driving your hips forward.',
  ]],
  ['Kettlebell Sumo Deadlift', 'kettlebells', 'compound', ['glutes'], ['quadriceps', 'adductors', 'hamstrings'], [
    'Stand wide with toes out and a kettlebell between your feet.',
    'Squat down, grab the handle with both hands and keep your chest up.',
    'Stand up by pushing through your feet and squeezing your glutes.',
  ]],
  ['Smith Machine Reverse Lunge', 'machine', 'compound', ['quadriceps'], ['glutes'], [
    'Set the bar on your upper back in the Smith machine and unrack it.',
    'Step one foot back and lower until both knees are at about 90 degrees.',
    'Push through your front foot to return. Finish one side, then switch.',
  ]],
  ['Smith Machine Hip Thrust', 'machine', 'compound', ['glutes'], ['hamstrings'], [
    'Sit with your upper back against a bench placed inside the Smith machine and the bar padded across your hips.',
    'Drive through your heels to lift your hips until your body is straight from shoulders to knees.',
    'Squeeze, then lower under control.',
  ]],
  ['Lateral Lunge', 'dumbbell', 'compound', ['adductors'], ['quadriceps', 'glutes'], [
    'Stand holding a dumbbell at your chest.',
    'Take a big step to the side and sit back into that hip, keeping the other leg straight.',
    'Push back to the start and repeat on the other side.',
  ]],
  ['Barbell Reverse Lunge', 'barbell', 'compound', ['quadriceps'], ['glutes', 'hamstrings'], [
    'Hold a barbell on your upper back.',
    'Step one foot back and lower until your back knee nearly touches the floor.',
    'Drive through your front foot to return. Alternate legs.',
  ]],
  ['Deficit Reverse Lunge', 'dumbbell', 'compound', ['glutes'], ['quadriceps', 'hamstrings'], [
    'Stand on a low step or plate holding dumbbells.',
    'Step back off the platform and lower deeper than a normal lunge.',
    'Push through your front foot to step back up.',
  ]],
  ['Front-Foot-Elevated Split Squat', 'dumbbell', 'compound', ['quadriceps'], ['glutes'], [
    'Put your front foot on a low step and the back foot behind you, holding dumbbells.',
    'Lower straight down as far as you comfortably can.',
    'Push through your front foot to stand back up. Finish one side, then switch.',
  ]],
  ['Lateral Step-Up', 'dumbbell', 'compound', ['quadriceps'], ['glutes'], [
    'Stand side-on to a box holding dumbbells.',
    'Step up sideways with the near foot and stand tall on the box.',
    'Lower slowly back down. Finish one side, then switch.',
  ]],
  ['Wall Sit', 'body only', 'isolation', ['quadriceps'], ['glutes'], [
    'Lean your back against a wall and slide down until your thighs are parallel to the floor.',
    'Hold the position with your knees over your ankles.',
  ]],
  ['Spanish Squat', 'bands', 'isolation', ['quadriceps'], [], [
    'Loop a heavy band around a rack and behind your knees, then step back so it is tight.',
    'Sit back and down with your shins vertical, letting the band hold your knees.',
    'Stand back up, keeping tension on the band.',
  ]],
  ['Wide-Stance Leg Press', 'machine', 'compound', ['glutes'], ['quadriceps', 'adductors'], [
    'Place your feet wide and high on the leg press platform, toes slightly out.',
    'Lower until your knees are bent to about 90 degrees.',
    'Press back up without locking your knees.',
  ]],
  ['Single-Leg Lying Leg Curl', 'machine', 'isolation', ['hamstrings'], [], [
    'Lie face down on the leg curl machine with one ankle under the pad.',
    'Curl the pad toward your glutes.',
    'Lower slowly. Finish one side, then switch.',
  ]],
  ['Single-Leg Seated Leg Curl', 'machine', 'isolation', ['hamstrings'], [], [
    'Sit in the leg curl machine with one leg on the pad.',
    'Curl your heel down and back as far as you can.',
    'Return slowly. Finish one side, then switch.',
  ]],
  ['Kneeling Leg Curl Machine', 'machine', 'isolation', ['hamstrings'], [], [
    'Kneel on the machine with one leg under the roller pad.',
    'Curl your heel toward your glutes.',
    'Lower slowly. Finish one side, then switch.',
  ]],
  ['Slider Hamstring Curl', 'body only', 'isolation', ['hamstrings'], ['glutes'], [
    'Lie on your back with your heels on sliders or towels and lift your hips.',
    'Slide your heels out until your legs are almost straight, keeping your hips up.',
    'Pull your heels back in.',
  ]],
  ['Frog Pump', 'body only', 'isolation', ['glutes'], [], [
    'Lie on your back with the soles of your feet together and knees out wide.',
    'Squeeze your glutes to lift your hips.',
    'Lower and repeat for high reps.',
  ]],
  ['Banded Lateral Walk', 'bands', 'isolation', ['abductors'], ['glutes'], [
    'Put a mini band around your legs just above the knees or at the ankles and get into a quarter squat.',
    'Step sideways, keeping tension on the band.',
    'Take the set number of steps one way, then come back.',
  ]],
  ['Clamshell', 'bands', 'isolation', ['abductors'], ['glutes'], [
    'Lie on your side with knees bent and a band around your thighs.',
    'Keeping your feet together, open your top knee as far as you can.',
    'Close slowly. Finish one side, then switch.',
  ]],
  ['Fire Hydrant', 'body only', 'isolation', ['abductors'], ['glutes'], [
    'Start on hands and knees.',
    'Lift one knee out to the side, keeping it bent, until your thigh is level with your hip.',
    'Lower slowly. Finish one side, then switch.',
  ]],
  ['Donkey Kick', 'body only', 'isolation', ['glutes'], ['hamstrings'], [
    'Start on hands and knees.',
    'Keeping your knee bent, push one foot up toward the ceiling until your thigh is level with your body.',
    'Lower slowly. Finish one side, then switch.',
  ]],
  ['Cable Hip Abduction', 'cable', 'isolation', ['abductors'], ['glutes'], [
    'Attach an ankle strap to a low pulley and stand side-on with the strap on your outside ankle.',
    'Raise your leg out to the side, keeping your body upright.',
    'Return slowly. Finish one side, then switch.',
  ]],
  ['Standing Hip Abduction Machine', 'machine', 'isolation', ['abductors'], ['glutes'], [
    'Stand in the machine with the pad on the outside of your working leg.',
    'Push the leg out to the side as far as you comfortably can.',
    'Return slowly. Finish one side, then switch.',
  ]],
  ['Snatch-Grip Deadlift', 'barbell', 'compound', ['hamstrings'], ['lower back', 'traps', 'glutes'], [
    'Set up for a deadlift with a very wide grip, hands near the ends of the bar.',
    'Push the floor away, keeping your back flat and the bar close.',
    'Stand tall, then lower the bar with control.',
  ]],
  ['Block Pull', 'barbell', 'compound', ['lower back'], ['glutes', 'hamstrings', 'traps'], [
    'Set the bar on blocks or plates so it starts around knee height.',
    'Grip it like a deadlift and stand up, driving your hips forward.',
    'Lower back to the blocks.',
  ]],
  ['B-Stance Romanian Deadlift', 'dumbbell', 'compound', ['hamstrings'], ['glutes'], [
    'Stand with most of your weight on one leg and the other foot slightly back on its toes for balance.',
    'Hinge at the hips with dumbbells in your hands until you feel a stretch in the front leg.',
    'Stand back up. Finish one side, then switch.',
  ]],
  ['Hex Press', 'dumbbell', 'compound', ['chest'], ['triceps'], [
    'Lie on a bench and press two hex dumbbells together over your chest.',
    'Lower them to your chest while squeezing them together.',
    'Press back up, still squeezing.',
  ]],
  ['Single-Arm Cable Chest Press', 'cable', 'compound', ['chest'], ['triceps', 'shoulders'], [
    'Stand facing away from a cable set at chest height, holding the handle beside your chest.',
    'Press it forward until your arm is straight, keeping your torso still.',
    'Return slowly. Finish one side, then switch.',
  ]],
  ['Single-Arm Cable Fly', 'cable', 'isolation', ['chest'], ['shoulders'], [
    'Stand side-on to a cable at chest height and hold the handle with your arm out to the side.',
    'Sweep the handle across your body with a slight bend in the elbow.',
    'Return slowly for a stretch. Finish one side, then switch.',
  ]],
  ['Decline Cable Fly', 'cable', 'isolation', ['chest'], [], [
    'Lie on a decline bench between two low cables and hold a handle in each hand.',
    'With a slight bend in your elbows, bring your hands together over your chest.',
    'Lower slowly.',
  ]],
  ['Deficit Push-Up', 'body only', 'compound', ['chest'], ['triceps', 'shoulders'], [
    'Place your hands on two plates or push-up handles.',
    'Lower your chest below hand level for a deeper stretch.',
    'Push back up to straight arms.',
  ]],
  ['Weighted Push-Up', 'other', 'compound', ['chest'], ['triceps', 'shoulders'], [
    'Get into a push-up position with a plate on your upper back or wearing a weight vest.',
    'Lower your chest to the floor with a tight core.',
    'Push back up.',
  ]],
  ['Archer Push-Up', 'body only', 'compound', ['chest'], ['triceps', 'shoulders'], [
    'Start in a wide push-up position.',
    'Lower toward one hand while the other arm stays straight out to the side.',
    'Push back up and alternate sides.',
  ]],
  ['Pike Push-Up', 'body only', 'compound', ['shoulders'], ['triceps'], [
    'Start in a push-up position and walk your feet in until your hips are high.',
    'Bend your elbows to lower the top of your head toward the floor.',
    'Push back up.',
  ]],
  ['Neutral-Grip Pull-Up', 'body only', 'compound', ['lats'], ['biceps', 'middle back'], [
    'Hang from parallel handles with palms facing each other.',
    'Pull yourself up until your chin clears the handles.',
    'Lower all the way down.',
  ]],
  ['Weighted Chin-Up', 'other', 'compound', ['lats'], ['biceps'], [
    'Attach weight with a dip belt or hold a dumbbell between your feet.',
    'Hang with palms facing you and pull until your chin clears the bar.',
    'Lower all the way down.',
  ]],
  ['Negative Pull-Up', 'body only', 'compound', ['lats'], ['biceps', 'middle back'], [
    'Jump or step up so your chin is over the bar.',
    'Lower yourself as slowly as you can, 3 to 5 seconds, until your arms are straight.',
    'Step back up and repeat.',
  ]],
  ['Kneeling Lat Pulldown', 'cable', 'compound', ['lats'], ['biceps'], [
    'Kneel facing a high pulley holding a bar or rope.',
    'Pull down to your upper chest, driving your elbows to your sides.',
    'Let it rise slowly.',
  ]],
  ['Machine Pullover', 'machine', 'isolation', ['lats'], ['chest'], [
    'Sit in the pullover machine with your elbows on the pads and arms overhead.',
    'Pull your elbows down and forward toward your hips.',
    'Return slowly for a full stretch.',
  ]],
  ['Wide-Grip Seated Cable Row', 'cable', 'compound', ['middle back'], ['lats', 'shoulders', 'biceps'], [
    'Sit at a cable row with a wide bar and slightly bent knees.',
    'Row the bar to your lower chest, elbows flaring out.',
    'Return slowly until your arms are straight.',
  ]],
  ['Incline Y Raise', 'dumbbell', 'isolation', ['shoulders'], ['traps'], [
    'Lie face down on an incline bench holding light dumbbells.',
    'Raise your arms up and out into a Y shape, thumbs up.',
    'Lower slowly.',
  ]],
  ['Leaning Lateral Raise', 'dumbbell', 'isolation', ['shoulders'], [], [
    'Hold a sturdy post with one hand and lean away from it, a dumbbell in the other hand.',
    'Raise the dumbbell out to the side to shoulder height.',
    'Lower slowly. Finish one side, then switch.',
  ]],
  ['Trap Bar Shrug', 'other', 'isolation', ['traps'], ['forearms'], [
    'Stand inside a trap bar holding the handles at your sides.',
    'Shrug your shoulders straight up toward your ears.',
    'Pause, then lower slowly.',
  ]],
  ['Overhead Carry', 'dumbbell', 'compound', ['shoulders'], ['abdominals', 'traps'], [
    'Press a dumbbell or kettlebell overhead and lock your arm out.',
    'Walk with it overhead, keeping your ribs down.',
    'Switch hands and repeat.',
  ]],
  ['Bicep 21s', 'barbell', 'isolation', ['biceps'], ['forearms'], [
    'Hold a barbell or EZ bar with an underhand grip.',
    'Do 7 half reps from the bottom to halfway, then 7 from halfway to the top.',
    'Finish with 7 full reps.',
  ]],
  ['Dumbbell Skull Crusher', 'dumbbell', 'isolation', ['triceps'], [], [
    'Lie on a bench holding dumbbells over your chest, palms facing each other.',
    'Bend your elbows to lower the dumbbells beside your head, keeping your upper arms still.',
    'Straighten your arms to press them back up.',
  ]],
  ['Seated EZ-Bar Overhead Triceps Extension', 'e-z curl bar', 'isolation', ['triceps'], [], [
    'Sit on a bench with back support and hold an EZ bar overhead.',
    'Lower it behind your head by bending your elbows.',
    'Straighten your arms to lift it back up.',
  ]],
  ['Bicycle Crunch', 'body only', 'isolation', ['abdominals'], [], [
    'Lie on your back with hands by your head and legs raised.',
    'Bring one elbow toward the opposite knee while straightening the other leg.',
    'Alternate sides in a pedalling motion.',
  ]],
  ['Toes to Bar', 'body only', 'isolation', ['abdominals'], ['lats'], [
    'Hang from a pull-up bar.',
    'Lift your legs and touch your toes to the bar.',
    'Lower with control without swinging.',
  ]],
  ['Windshield Wiper', 'body only', 'isolation', ['abdominals'], [], [
    'Lie on your back with arms out wide and legs raised straight up.',
    'Lower your legs to one side, keeping your shoulders down.',
    'Bring them back up and over to the other side.',
  ]],
  ['Plank Shoulder Tap', 'body only', 'isolation', ['abdominals'], ['shoulders'], [
    'Hold a high plank with feet a little apart.',
    'Tap one hand to the opposite shoulder without rocking your hips.',
    'Alternate sides.',
  ]],
  ['Stir the Pot', 'exercise ball', 'isolation', ['abdominals'], [], [
    'Hold a plank with your forearms on a stability ball.',
    'Move your forearms in small circles, keeping your hips still.',
    'Change direction halfway through.',
  ]],
  ['Dragon Flag', 'body only', 'isolation', ['abdominals'], [], [
    'Lie on a bench and hold the bench behind your head.',
    'Lift your whole body up so only your upper back touches the bench.',
    'Lower your straight body slowly toward the bench without letting your hips sag.',
  ]],
  ['Dead Hang', 'body only', 'isolation', ['forearms'], ['lats'], [
    'Hang from a pull-up bar with straight arms and a shoulder-width grip.',
    'Hold for time, keeping your shoulders active.',
  ]],
  ['Wall Ball', 'medicine ball', 'compound', ['quadriceps'], ['shoulders', 'glutes'], [
    'Stand facing a wall holding a medicine ball at your chest.',
    'Squat down, then drive up and throw the ball to a target high on the wall.',
    'Catch it and go straight into the next squat.',
  ], 'cardio'],
  ['Skater Jump', 'body only', 'compound', ['glutes'], ['quadriceps', 'abductors'], [
    'Stand on one leg.',
    'Leap sideways onto the other foot, swinging the trailing leg behind you.',
    'Bound back and forth.',
  ], 'cardio'],
  ['Assault Bike', 'machine', 'compound', ['quadriceps'], ['shoulders', 'glutes'], [
    'Sit on the fan bike holding the handles.',
    'Push and pull the handles while pedalling.',
    'Go steady or do hard intervals.',
  ], 'cardio'],
  ['Devil\'s Press', 'dumbbell', 'compound', ['shoulders'], ['glutes', 'hamstrings', 'chest'], [
    'Stand with a dumbbell in each hand, drop into a burpee with your hands on the dumbbells and do a push-up.',
    'Jump your feet in, then swing both dumbbells from between your legs straight up overhead in one motion.',
    'Lower them under control and go into the next rep.',
  ], 'cardio'],
  ['Reverse Nordic Curl', 'body only', 'isolation', ['quadriceps'], [], [
    'Kneel on a pad with your feet anchored or under something heavy, body upright.',
    'Keeping a straight line from knees to head, lean back as far as you can control.',
    'Squeeze your thighs to pull yourself back up.',
  ]],
  ['Jefferson Curl', 'barbell', 'isolation', ['lower back'], ['hamstrings'], [
    'Stand on a box or bench holding a light barbell or dumbbell with straight arms.',
    'Tuck your chin and roll down one vertebra at a time, letting the weight sink below your feet.',
    'Roll back up slowly, stacking your spine from the bottom up. Go light.',
  ]],
  ['Pin Squat', 'barbell', 'compound', ['quadriceps'], ['glutes', 'hamstrings'], [
    'Set the safety pins in a squat rack at the depth you want to start from.',
    'Squat the bar down until it rests on the pins and pause there with your body tight.',
    'Drive up from a dead stop.',
  ]],
  ['Larsen Press', 'barbell', 'compound', ['chest'], ['triceps', 'shoulders'], [
    'Lie on a flat bench and lift your legs so your feet do not touch the floor.',
    'Unrack the bar and lower it to your chest without any leg drive.',
    'Press it back up, keeping your upper back tight on the bench.',
  ]],
  ['Swimming', 'other', 'compound', ['lats'], ['shoulders', 'quadriceps'], [
    'Swim laps at a steady pace, or alternate fast and easy lengths.',
    'Log the time you swam.',
  ], 'cardio'],
  // Plate-loaded and pin-loaded versions of common machines. Gyms usually have both, and the
  // numbers you log are not comparable between them, so they are separate exercises.
  ['Incline Chest Press Machine (Pin-Loaded)', 'machine', 'compound', ['chest'], ['shoulders', 'triceps'], [
    'Set the weight with the pin and adjust the seat so the handles line up with your upper chest.',
    'Press the handles up and away until your arms are almost straight.',
    'Lower slowly until you feel a stretch across your chest.',
  ]],
  ['Seated Row Machine (Pin-Loaded)', 'machine', 'compound', ['middle back'], ['lats', 'biceps'], [
    'Set the weight with the pin and adjust the seat and chest pad so the handles are at chest height.',
    'Pull the handles toward you, squeezing your shoulder blades together.',
    'Let your arms straighten slowly for a full stretch.',
  ]],
  ['Back Extension Machine (Pin-Loaded)', 'machine', 'isolation', ['lower back'], ['glutes', 'hamstrings'], [
    'Set the weight with the pin and sit with the pad across your upper back.',
    'Push back until your body is upright or slightly past it.',
    'Return slowly, keeping your back straight.',
  ]],
  ['Rotary Torso Machine', 'machine', 'isolation', ['abdominals'], [], [
    'Set the weight with the pin and sit with your chest against the pad and knees locked in.',
    'Rotate your torso to one side under control, then return.',
    'Do all reps, then switch the machine to the other side.',
  ]],
  ['Glide Board Knee Tuck', 'machine', 'isolation', ['abdominals'], [], [
    'Set the incline glide board low. Put your forearms on the fixed platform at the top and your knees or feet on the sliding board, body in a straight plank.',
    'Pull your knees in toward your chest, rounding your lower back so the board slides up.',
    'Let the board slide back slowly to a straight plank without your hips sagging.',
  ]],
  ['Glide Board Pike', 'machine', 'isolation', ['abdominals'], ['shoulders'], [
    'Start in a plank with your forearms or hands on the fixed platform at the top and your feet on the sliding board.',
    'Keep your legs straight and lift your hips high, so the board slides up toward your hands.',
    'Lower your hips slowly back to a straight plank.',
  ]],
  ['Glide Board Oblique Knee Tuck', 'machine', 'isolation', ['abdominals'], [], [
    'Start in a plank with your forearms on the fixed platform at the top and your knees or feet on the sliding board.',
    'Pull your knees in toward one elbow, twisting your hips so the side of your waist does the work.',
    'Slide back to a straight plank, then tuck toward the other side.',
  ]],
  ['Glide Board Plank Hold', 'machine', 'isolation', ['abdominals'], ['shoulders'], [
    'Put your forearms on the fixed platform at the top and your feet on the sliding board.',
    'Brace your abs and squeeze your glutes so your body is straight and the board does not move.',
    'Hold for time. Raise the incline to make it harder.',
  ]],
  ['Machine Oblique Crunch', 'machine', 'isolation', ['abdominals'], [], [
    'Sit in the ab crunch machine, set a light weight and hold the handles.',
    'Crunch down while turning your ribs toward one hip, so one side of your waist does the work.',
    'Return slowly, then do the same toward the other hip (or do all reps on one side first).',
  ]],
  ['Machine Reverse Crunch', 'machine', 'isolation', ['abdominals'], [], [
    'Sit or lie in the reverse crunch (lower ab) machine with your shins behind the pads and hold the handles.',
    'Curl your hips and knees up toward your chest, lifting your lower back off the pad.',
    'Lower slowly without letting the weight stack touch.',
  ]],
  ['Machine Kneeling Crunch', 'machine', 'isolation', ['abdominals'], [], [
    'Kneel on the pad of the kneeling ab machine and hook your arms over the chest pads or hold the handles.',
    'Crunch down, curling your ribs toward your hips while your hips stay still.',
    'Come back up slowly until your abs are stretched.',
  ]],
  ['Multi-Hip Machine', 'machine', 'isolation', ['glutes'], ['abductors', 'adductors'], [
    'Set the weight with the pin and adjust the pad height to just above your knee.',
    'Standing on one leg, push the pad back, out to the side or across, depending on the muscle you want.',
    'Return slowly and switch legs after your reps.',
  ]],
  ['Lat Pulldown (Plate-Loaded)', 'machine', 'compound', ['lats'], ['biceps', 'middle back'], [
    'Load plates on the horns, sit down and lock your thighs under the pads.',
    'Pull the handles down toward your shoulders, driving your elbows down.',
    'Let the handles rise slowly until your arms are straight.',
  ]],
  ['Low Row (Plate-Loaded)', 'machine', 'compound', ['middle back'], ['lats', 'biceps'], [
    'Load plates on the horns and sit with your chest against the pad.',
    'Pull the handles low toward your hips, squeezing your shoulder blades together.',
    'Return slowly until your arms are straight.',
  ]],
  ['Leg Extension (Plate-Loaded)', 'machine', 'isolation', ['quadriceps'], [], [
    'Load plates on the horn and sit with the pad on your lower shins.',
    'Straighten your legs fully and squeeze your thighs.',
    'Lower slowly.',
  ]],
  ['Lying Leg Curl (Plate-Loaded)', 'machine', 'isolation', ['hamstrings'], ['calves'], [
    'Load plates on the horn and lie face down with the pad just above your heels.',
    'Curl your heels toward your glutes, keeping your hips on the pad.',
    'Lower slowly.',
  ]],
  ['Lateral Raise (Plate-Loaded)', 'machine', 'isolation', ['shoulders'], [], [
    'Load plates on the horns and sit with the pads against the outside of your arms.',
    'Raise your arms out to the sides until they reach shoulder height.',
    'Lower slowly.',
  ]],
  ['Preacher Curl (Plate-Loaded)', 'machine', 'isolation', ['biceps'], [], [
    'Load plates on the horns and sit with the backs of your upper arms on the pad.',
    'Curl the handles up toward your shoulders.',
    'Lower slowly until your arms are almost straight.',
  ]],
  ['Seated Dip (Plate-Loaded)', 'machine', 'compound', ['triceps'], ['chest', 'shoulders'], [
    'Load plates on the horns and sit with the handles beside your hips.',
    'Push the handles down until your arms are straight.',
    'Let them rise slowly until your elbows are bent to about 90 degrees.',
  ]],
  ['Hip Thrust (Plate-Loaded)', 'machine', 'compound', ['glutes'], ['hamstrings'], [
    'Load plates on the machine, sit with your upper back on the pad and the pad across your hips.',
    'Drive through your heels to lift your hips until your body is straight from shoulders to knees.',
    'Squeeze your glutes at the top, then lower under control.',
  ]],
  ['V-Squat (Plate-Loaded)', 'machine', 'compound', ['quadriceps'], ['glutes'], [
    'Load plates, stand on the platform with your shoulders under the pads, facing the machine.',
    'Release the safety and squat down until your thighs are at least parallel.',
    'Drive back up without locking your knees.',
  ]],
  ['Pigeon Stretch', 'body only', 'isolation', ['glutes'], ['abductors'], [
    'From hands and knees, bring one knee forward behind your wrist and extend the other leg back.',
    'Lower your hips toward the floor and lean forward.',
    'Hold, then switch sides.',
  ], 'stretching'],
];

const slug = (s: string) => s.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');

/**
 * A larger batch of common gym exercises, written for this app and kept as data.
 * Same fields as ROWS, plus optional everyday aliases and a similar library exercise for photos.
 */
interface MoreRow {
  name: string;
  equipment: string;
  mechanic: string;
  primary: string[];
  secondary: string[];
  instructions: string[];
  category?: string;
  aliases?: string[];
  similarTo?: string;
}
const MORE_ROWS = MORE as MoreRow[];
for (const m of MORE_ROWS) {
  ROWS.push([m.name, m.equipment, m.mechanic as Row[2], m.primary, m.secondary, m.instructions, m.category]);
}

export const EXTRA_EXERCISES: Exercise[] = ROWS.map(([name, equipment, mechanic, primaryMuscles, secondaryMuscles, instructions, category]) => ({
  id: `x_${slug(name)}`,
  name,
  category: category ?? 'strength',
  equipment,
  level: 'intermediate',
  mechanic,
  primaryMuscles,
  secondaryMuscles,
  instructions,
  images: [],
}));

/** Everyday gym names for library exercises whose official names are different. Keys are exercise ids. */
export const ALIASES: Record<string, string[]> = {
  Butterfly: ['pec deck', 'chest fly machine', 'pec fly machine', 'machine fly'],
  Reverse_Machine_Flyes: ['reverse pec deck', 'rear delt machine'],
  Thigh_Abductor: ['hip abduction', 'abductor machine'],
  Thigh_Adductor: ['hip adduction', 'adductor machine'],
  Leverage_Chest_Press: ['hammer strength chest press'],
  Machine_Bench_Press: ['chest press machine', 'machine chest press', 'selectorized chest press'],
  Leverage_Incline_Chest_Press: ['hammer strength incline press'],
  Leverage_Shoulder_Press: ['hammer strength shoulder press'],
  Machine_Shoulder_Military_Press: ['shoulder press machine', 'machine shoulder press'],
  Leverage_Iso_Row: ['iso row', 'hammer strength row'],
  Leverage_High_Row: ['high row machine'],
  Romanian_Deadlift: ['rdl'],
  'Stiff-Legged_Dumbbell_Deadlift': ['dumbbell rdl'],
  Standing_Military_Press: ['ohp', 'overhead press', 'barbell shoulder press'],
  Seated_Dumbbell_Press: ['seated dumbbell shoulder press'],
  Tricep_Dumbbell_Kickback: ['triceps kickback', 'dumbbell kickback'],
  Standing_Dumbbell_Triceps_Extension: ['dumbbell overhead triceps extension', 'overhead dumbbell extension', 'dumbbell tricep extension', 'dumbbell triceps extension'],
  'Push-Ups_-_Close_Triceps_Position': ['diamond push up', 'close grip push up'],
  Dip_Machine: ['triceps dip machine', 'seated dip machine'],
  Dumbbell_Incline_Row: ['chest supported row', 'chest supported dumbbell row'],
  // Plain names plan apps such as Fitbod use for the standard version.
  'Wide-Grip_Lat_Pulldown': ['lat pulldown', 'cable lat pulldown'],
  'One-Arm_Dumbbell_Row': ['dumbbell row', 'single arm dumbbell row'],
  x_Seated_Row_Machine_Pin_Loaded: ['machine row', 'seated row machine'],
  Pullups: ['pull up', 'pull-up'],
  Pushups: ['push up', 'push-up', 'push ups', 'pushup'],
  'Dips_-_Triceps_Version': ['dip', 'dips', 'parallel bar dip', 'tricep dip'],
  'Dips_-_Chest_Version': ['chest dip'],
  x_Low_to_High_Cable_Fly: ['low cable chest fly', 'low cable fly', 'low to high cable fly'],
  x_High_to_Low_Cable_Fly: ['high cable chest fly', 'high cable fly', 'high to low cable fly'],
  Cable_Crossover: ['cable fly', 'standing cable fly', 'cable crossover fly'],
  Barbell_Hip_Thrust: ['hip thrust'],
  'One-Legged_Cable_Kickback': ['cable glute kickback', 'cable kickback'],
  Pull_Through: ['cable pull through'],
  Hyperextensions_Back_Extensions: ['back extension', '45 degree hyperextension', 'roman chair'],
  Calf_Press_On_The_Leg_Press_Machine: ['leg press calf raise'],
  Standing_Calf_Raises: ['standing calf raise machine', 'calf raise machine', 'calf raise'],
  Ab_Roller: ['ab wheel', 'ab wheel rollout'],
  Standing_Cable_Wood_Chop: ['woodchopper', 'cable chop', 'cable woodchop', 'high to low woodchop', 'high to low wood chop', 'high to low cable chop'],
  x_Captain_s_Chair_Knee_Raise: ['captain chair knee raise', 'vertical knee raise', 'vkr', 'roman chair knee raise'],
  Landmine_180s: ['landmine rotation', 'landmine twist'],
  Battling_Ropes: ['battle ropes'],
  Rowing_Stationary: ['rowing machine', 'rower', 'erg'],
  Bicycling_Stationary: ['stationary bike', 'exercise bike', 'spin bike'],
  Stairmaster: ['stair climber', 'stair machine'],
  Rope_Jumping: ['jump rope', 'skipping'],
  Goblet_Squat: ['kettlebell goblet squat'],
  'EZ-Bar_Skullcrusher': ['skull crusher', 'lying triceps extension'],
  // Fitbod's "Cable Rope Tricep Extension" is the rope pushdown, not the overhead version.
  'Triceps_Pushdown_-_Rope_Attachment': ['rope pushdown', 'cable rope tricep extension', 'cable rope triceps extension', 'rope tricep extension', 'rope tricep pushdown'],
  Ab_Crunch_Machine: ['machine crunch', 'crunch machine', 'ab machine', 'abs machine', 'abdominal machine', 'ab crunch machine', 'seated ab crunch'],
  x_Glide_Board_Knee_Tuck: ['scrunch', 'scrunch machine', 'incline board crunch', 'total gym crunch', 'total gym knee tuck', 'sliding board knee tuck'],
  x_Glide_Board_Pike: ['scrunch machine pike', 'total gym pike', 'sliding board pike'],
  x_Glide_Board_Oblique_Knee_Tuck: ['scrunch machine oblique', 'total gym oblique crunch', 'oblique scrunch'],
  x_Glide_Board_Plank_Hold: ['scrunch machine plank', 'total gym plank'],
  x_Machine_Oblique_Crunch: ['oblique crunch machine', 'twisting machine crunch'],
  x_Machine_Reverse_Crunch: ['reverse crunch machine', 'lower ab machine', 'hip lift machine'],
  x_Machine_Kneeling_Crunch: ['kneeling crunch machine', 'kneeling ab machine'],
  x_Rotary_Torso_Machine: ['torso rotation machine', 'oblique machine', 'ab twist machine'],
  'Straight-Arm_Pulldown': ['lat prayer'],
  'Band_Assisted_Pull-Up': ['band pull up'],
  Dumbbell_Rear_Lunge: ['reverse lunge dumbbell', 'dumbbell reverse lunge', 'goblet reverse lunge'],
  Plie_Dumbbell_Squat: ['sumo squat', 'dumbbell sumo squat'],
  Dumbbell_Lunges: ['dumbbell walking lunge', 'walking lunge dumbbell'],
  Farmers_Walk: ['farmers carry', 'farmer carry'],
  'Reverse_Grip_Bent-Over_Rows': ['underhand barbell row', 'yates row', 'barbell row underhand'],
  Underhand_Cable_Pulldowns: ['reverse grip lat pulldown', 'underhand lat pulldown'],
  One_Arm_Lat_Pulldown: ['single arm lat pulldown'],
  'Bent_Over_Two-Dumbbell_Row': ['two arm dumbbell row'],
  'Lying_T-Bar_Row': ['chest supported t bar row'],
  Inverted_Row_with_Straps: ['trx row', 'suspension row', 'ring row', 'gymnastic ring row'],
  'Suspended_Push-Up': ['trx push up', 'suspension push up', 'feet in straps push up'],
  Suspended_Reverse_Crunch: ['trx knee tuck', 'suspension knee tuck', 'trx crunch', 'ring knee tuck'],
  Suspended_Split_Squat: ['trx lunge', 'trx split squat', 'suspended lunge', 'trx bulgarian split squat'],
  Suspended_Fallout: ['trx fallout', 'trx rollout', 'ring rollout', 'suspension rollout'],
  Suspended_Row: ['trx inverted row', 'ring inverted row'],
  x_Pin_Squat: ['anderson squat', 'bottom up squat'],
  Reverse_Flyes: ['reverse fly dumbbell', 'bent over reverse fly', 'rear delt fly dumbbell'],
  Face_Pull: ['face pull rope'],
  External_Rotation: ['dumbbell external rotation'],
  Preacher_Curl: ['ez bar preacher curl', 'barbell preacher curl', 'scott curl'],
  x_Bayesian_Cable_Curl: ['behind the back curl', 'behind the back cable curl', 'cable behind the back curl', 'behind the back bicep curl'],
  Reverse_Barbell_Curl: ['reverse grip ez bar curl', 'reverse curl'],
  'Palms-Down_Wrist_Curl_Over_A_Bench': ['reverse wrist curl'],
  Triceps_Pushdown: ['straight bar pushdown'],
  'Dumbbell_One-Arm_Triceps_Extension': ['single arm overhead dumbbell extension'],
  'One-Arm_Kettlebell_Swings': ['single arm kettlebell swing'],
  'Sled_Drag_-_Harness': ['sled pull'],
  Standing_Long_Jump: ['broad jump'],
  Ball_Leg_Curl: ['stability ball hamstring curl'],
  Barbell_Step_Ups: ['box step up'],
  Dumbbell_Step_Ups: ['box step up'],
  Hanging_Pike: ['toes to bar pike'],
  Power_Jerk: ['push jerk'],
  Intermediate_Hip_Flexor_and_Quad_Stretch: ['couch stretch', 'hip flexor stretch'],
  Standing_Dumbbell_Press: ['dumbbell shoulder press standing', 'standing dumbbell shoulder press'],
  Seated_Barbell_Military_Press: ['seated barbell shoulder press'],
  'Smith_Single-Leg_Split_Squat': ['smith machine split squat'],
  'Smith_Machine_Stiff-Legged_Deadlift': ['smith machine romanian deadlift', 'smith machine rdl'],
  Dumbbell_Alternate_Bicep_Curl: ['alternating dumbbell curl'],
  'Rope_Straight-Arm_Pulldown': ['cable pullover'],
  Air_Bike: ['bicycle crunch'],
  Weighted_Pull_Ups: ['weighted pull up'],
  Dumbbell_Bench_Press: ['flat dumbbell press', 'flat dumbbell bench press'],
  Incline_Dumbbell_Press: ['incline dumbbell press', 'dumbbell incline press', 'dumbbell incline bench press'],
  Barbell_Squat: ['back squat', 'barbell back squat'],
  Side_Bridge: ['side plank'],
  Leg_Press: ['sled leg press', '45 degree leg press'],
  x_Hip_Thrust_Plate_Loaded: ['glute drive', 'hip thrust machine'],
  x_Seated_Leg_Press_Pin_Loaded: ['leg press machine', 'seated leg press', 'pin loaded leg press', 'selectorized leg press', 'stack leg press'],
  Leg_Extensions: ['quad extension'],
  'Barbell_Bench_Press_-_Medium_Grip': ['bench press', 'barbell bench press', 'flat bench press'],
  'Barbell_Incline_Bench_Press_-_Medium_Grip': ['incline bench press', 'incline barbell bench press'],
  Side_Lateral_Raise: ['lateral raise', 'dumbbell lateral raise', 'side raise', 'lat raise', 'side delt raise'],
  Side_Laterals_to_Front_Raise: ['lateral to front raise', 'side to front raise', 'lat to front raise', 'lateral front raise'],
  Barbell_Deadlift: ['deadlift', 'conventional deadlift'],
  // Names from the wger exercise list (wger.de) for exercises the app already has.
  x_B_Stance_Romanian_Deadlift: ['kickstand rdl', 'kickstand romanian deadlift'],
  x_Clamshell: ['banded clamshell'],
  Cat_Stretch: ['cat cow', 'cat-cow'],
  Overhead_Slam: ['ball slam', 'medicine ball slam'],
  // Other common gym names, so the plain name finds the standard version first.
  Bent_Over_Barbell_Row: ['barbell row', 'bent over row'],
  Seated_Cable_Rows: ['cable row', 'seated row'],
  Barbell_Shrug: ['shrug'],
  Lying_Leg_Curls: ['leg curl', 'hamstring curl'],
  Butt_Lift_Bridge: ['glute bridge', 'bodyweight glute bridge'],
  Smith_Machine_Squat: ['smith squat'],
  Front_Dumbbell_Raise: ['front raise', 'dumbbell front raise'],
  Incline_Dumbbell_Curl: ['incline curl', 'incline bicep curl'],
  Crunches: ['crunch', 'ab crunch'],
  Lying_Triceps_Press: ['french press', 'lying barbell triceps extension'],
  Inverted_Row: ['australian pull up', 'body row', 'bodyweight row'],
  Dumbbell_Bicep_Curl: ['bicep curl', 'dumbbell curl'],
  Barbell_Curl: ['straight bar curl', 'barbell bicep curl'],
  Hammer_Curls: ['hammer curl', 'neutral grip curl'],
  Plank: ['front plank', 'forearm plank'],
  Dumbbell_Flyes: ['dumbbell chest fly', 'flat dumbbell fly'],
  Front_Squat_Clean_Grip: ['front squat', 'barbell front squat'],
  Bodyweight_Squat: ['air squat'],
  'Chin-Up': ['underhand pull up'],
  Upright_Barbell_Row: ['upright row', 'barbell upright row'],
  Dumbbell_Shoulder_Press: ['dumbbell overhead press'],
  x_Single_Leg_Romanian_Deadlift: ['single leg deadlift', 'one leg rdl'],
  x_Leaning_Lateral_Raise: ['lean away lateral raise', 'egyptian lateral raise'],
};

/**
 * Library exercise whose photos show a close enough movement, keyed by extra exercise name.
 * Shown with a "Similar movement" label; people can swap in their own photo.
 */
export const SIMILAR_PHOTOS: Record<string, string> = {
  "Machine Hip Thrust": "Barbell Hip Thrust",
  "Dumbbell Hip Thrust": "Barbell Hip Thrust",
  "Smith Machine Hip Thrust": "Barbell Hip Thrust",
  "Bulgarian Split Squat": "Split Squat with Dumbbells",
  "Front-Foot-Elevated Split Squat": "Split Squat with Dumbbells",
  "Hack Squat Machine": "Hack Squat",
  "Pendulum Squat": "Hack Squat",
  "Seated Leg Press (Pin-Loaded)": "Leg Press",
  "Incline Chest Press Machine (Pin-Loaded)": "Leverage Incline Chest Press",
  "Seated Row Machine (Pin-Loaded)": "Seated Cable Rows",
  "Back Extension Machine (Pin-Loaded)": "Hyperextensions (Back Extensions)",
  "Multi-Hip Machine": "Thigh Abductor",
  "Lat Pulldown (Plate-Loaded)": "Wide-Grip Lat Pulldown",
  "Low Row (Plate-Loaded)": "Leverage Iso Row",
  "Leg Extension (Plate-Loaded)": "Leg Extensions",
  "Lying Leg Curl (Plate-Loaded)": "Lying Leg Curls",
  "Lateral Raise (Plate-Loaded)": "Side Lateral Raise",
  "Preacher Curl (Plate-Loaded)": "Machine Preacher Curls",
  "Seated Dip (Plate-Loaded)": "Dip Machine",
  "Hip Thrust (Plate-Loaded)": "Barbell Hip Thrust",
  "V-Squat (Plate-Loaded)": "Hack Squat",
  "Single-Leg Leg Press": "Leg Press",
  "Wide-Stance Leg Press": "Leg Press",
  "Devil's Press": "Dumbbell Clean",
  "Pin Squat": "Barbell Full Squat",
  "Larsen Press": "Barbell Bench Press - Medium Grip",
  "Pause Squat": "Barbell Full Squat",
  "Heel-Elevated Goblet Squat": "Goblet Squat",
  "Spanish Squat": "Bodyweight Squat",
  "Curtsy Lunge": "Crossover Reverse Lunge",
  "Deficit Reverse Lunge": "Dumbbell Rear Lunge",
  "Barbell Reverse Lunge": "Barbell Lunge",
  "Landmine Reverse Lunge": "Barbell Lunge",
  "Lateral Step-Up": "Dumbbell Step Ups",
  "Dumbbell Romanian Deadlift": "Romanian Deadlift",
  "Landmine Romanian Deadlift": "Romanian Deadlift",
  "B-Stance Romanian Deadlift": "Romanian Deadlift",
  "Single-Leg Romanian Deadlift": "Kettlebell One-Legged Deadlift",
  "Kettlebell Romanian Deadlift": "Kettlebell One-Legged Deadlift",
  "Snatch-Grip Deadlift": "Snatch Deadlift",
  "Block Pull": "Rack Pulls",
  "Nordic Hamstring Curl": "Natural Glute Ham Raise",
  "Single-Leg Lying Leg Curl": "Lying Leg Curls",
  "Single-Leg Seated Leg Curl": "Seated Leg Curl",
  "Kneeling Leg Curl Machine": "Standing Leg Curl",
  "Slider Hamstring Curl": "Ball Leg Curl",
  "Glute Kickback Machine": "Glute Kickback",
  "Donkey Kick": "Glute Kickback",
  "Frog Pump": "Butt Lift (Bridge)",
  "Fire Hydrant": "Hip Circles (prone)",
  "Cable Hip Abduction": "Cable Hip Adduction",
  "Standing Hip Abduction Machine": "Thigh Abductor",
  "Seated Calf Raise Machine": "Seated Calf Raise",
  "Low-to-High Cable Fly": "Low Cable Crossover",
  "Decline Cable Fly": "Low Cable Crossover",
  "High-to-Low Cable Fly": "Cable Crossover",
  "Single-Arm Cable Fly": "Single-Arm Cable Crossover",
  "Single-Arm Cable Chest Press": "Cable Chest Press",
  "Dumbbell Squeeze Press": "Dumbbell Bench Press with Neutral Grip",
  "Hex Press": "Dumbbell Bench Press with Neutral Grip",
  "Deficit Push-Up": "Pushups",
  "Weighted Push-Up": "Pushups",
  "Archer Push-Up": "Pushups (Close and Wide Hand Positions)",
  "Pike Push-Up": "Handstand Push-Ups",
  "Assisted Dip": "Dip Machine",
  "Assisted Pull-Up": "Band Assisted Pull-Up",
  "Neutral-Grip Pull-Up": "V-Bar Pullup",
  "Weighted Chin-Up": "Chin-Up",
  "Negative Pull-Up": "Pullups",
  "Dead Hang": "Pullups",
  "Neutral-Grip Lat Pulldown": "Close-Grip Front Lat Pulldown",
  "Kneeling Lat Pulldown": "Wide-Grip Lat Pulldown",
  "Machine Pullover": "Straight-Arm Pulldown",
  "Single-Arm Cable Row": "Seated One-arm Cable Pulley Rows",
  "Wide-Grip Seated Cable Row": "Seated Cable Rows",
  "Chest-Supported Machine Row": "Lying T-Bar Row",
  "T-Bar Row": "T-Bar Row with Handle",
  "Landmine Row": "T-Bar Row with Handle",
  "Pendlay Row": "Bent Over Barbell Row",
  "Seal Row": "Lying Cambered Barbell Row",
  "Meadows Row": "One-Arm Long Bar Row",
  "Kroc Row": "One-Arm Dumbbell Row",
  "Machine Lateral Raise": "Seated Side Lateral Raise",
  "Single-Arm Cable Lateral Raise": "Cable Seated Lateral Raise",
  "Leaning Lateral Raise": "One-Arm Side Laterals",
  "Cable Y Raise": "Front Cable Raise",
  "Z Press": "Seated Barbell Military Press",
  "Landmine Squat to Press": "Landmine Linear Jammer",
  "Landmine Thruster": "Landmine Linear Jammer",
  "Barbell Thruster": "Front Squat (Clean Grip)",
  "Dumbbell Thruster": "Dumbbell Squat",
  "Dumbbell Clean and Press": "Dumbbell Clean",
  "Dumbbell Snatch": "One-Arm Kettlebell Snatch",
  "Trap Bar Shrug": "Barbell Shrug",
  "Suitcase Carry": "Farmer's Walk",
  "Overhead Carry": "Farmer's Walk",
  "Bayesian Cable Curl": "Standing Biceps Cable Curl",
  "Bicep 21s": "Barbell Curl",
  "Cable Triceps Kickback": "Cable One Arm Tricep Extension",
  "Single-Arm Cable Pushdown": "Cable One Arm Tricep Extension",
  "Dumbbell Skull Crusher": "Lying Dumbbell Tricep Extension",
  "Seated EZ-Bar Overhead Triceps Extension": "Seated Triceps Press",
  "Hanging Knee Raise": "Hanging Leg Raise",
  "Toes to Bar": "Hanging Leg Raise",
  "Decline Sit-Up": "Decline Crunch",
  "Copenhagen Plank": "Side Bridge",
  "Bicycle Crunch": "Air Bike",
  "Plank Shoulder Tap": "Plank",
  "Dragon Flag": "Flat Bench Lying Leg Raise",
  "Ski Erg": "Rowing, Stationary",
  "Incline Treadmill Walk": "Walking, Treadmill",
  "Assault Bike": "Bicycling, Stationary",
  "Jumping Jacks": "Star Jump",
};

for (const m of MORE_ROWS) {
  if (m.aliases?.length) ALIASES[`x_${slug(m.name)}`] = m.aliases;
  if (m.similarTo) SIMILAR_PHOTOS[m.name] = m.similarTo;
}

/**
 * Clearer names for machines, keyed by id: pin-loaded ones start with "Machine" and plate-loaded
 * ones end in "(Plate-Loaded)".
 * Logged workouts store ids, so renaming is safe; the old name stays searchable as an alias.
 */
export const RENAMES: Record<string, string> = {
  // Plate-loaded machines end in "(Plate-Loaded)".
  Leg_Press: 'Leg Press (Plate-Loaded)',
  Leverage_Chest_Press: 'Chest Press (Plate-Loaded)',
  Leverage_Incline_Chest_Press: 'Incline Chest Press (Plate-Loaded)',
  Leverage_Decline_Chest_Press: 'Decline Chest Press (Plate-Loaded)',
  Leverage_Shoulder_Press: 'Shoulder Press (Plate-Loaded)',
  Leverage_Iso_Row: 'Iso-Lateral Row (Plate-Loaded)',
  Leverage_High_Row: 'High Row (Plate-Loaded)',
  Leverage_Shrug: 'Shrug (Plate-Loaded)',
  Leverage_Deadlift: 'Deadlift (Plate-Loaded)',
  x_Triceps_Extension_Machine_Plate_Loaded: 'Triceps Extension (Plate-Loaded)',
  // Pin-loaded (weight stack) machines start with "Machine", the way people ask for them.
  x_Seated_Leg_Press_Pin_Loaded: 'Machine Leg Press',
  Machine_Bench_Press: 'Machine Chest Press',
  x_Incline_Chest_Press_Machine_Pin_Loaded: 'Machine Incline Chest Press',
  x_Decline_Chest_Press_Machine_Pin_Loaded: 'Machine Decline Chest Press',
  Machine_Shoulder_Military_Press: 'Machine Shoulder Press',
  x_Machine_Lateral_Raise: 'Machine Lateral Raise',
  x_Seated_Row_Machine_Pin_Loaded: 'Machine Seated Row',
  x_High_Row_Pin_Loaded: 'Machine High Row',
  x_Chest_Supported_Machine_Row: 'Machine Chest-Supported Row',
  x_Back_Extension_Machine_Pin_Loaded: 'Machine Back Extension',
  Machine_Preacher_Curls: 'Machine Preacher Curl',
  // free-exercise-db's "Preacher Curl" is done with an EZ bar (its own instructions say so).
  Preacher_Curl: 'EZ-Bar Preacher Curl',
  Dip_Machine: 'Machine Triceps Dip',
  Butterfly: 'Machine Chest Fly (Pec Deck)',
  Reverse_Machine_Flyes: 'Machine Rear Delt Fly',
  Leg_Extensions: 'Machine Leg Extension',
  'Single-Leg_Leg_Extension': 'Machine Single-Leg Leg Extension',
  Lying_Leg_Curls: 'Machine Lying Leg Curl',
  Seated_Leg_Curl: 'Machine Seated Leg Curl',
  Standing_Leg_Curl: 'Machine Standing Leg Curl',
  x_Kneeling_Leg_Curl_Machine: 'Machine Kneeling Leg Curl',
  x_Single_Leg_Lying_Leg_Curl: 'Machine Single-Leg Lying Leg Curl',
  x_Single_Leg_Seated_Leg_Curl: 'Machine Single-Leg Seated Leg Curl',
  Thigh_Abductor: 'Machine Hip Abduction',
  Thigh_Adductor: 'Machine Hip Adduction',
  x_Standing_Hip_Abduction_Machine: 'Machine Standing Hip Abduction',
  x_Glute_Kickback_Machine: 'Machine Glute Kickback',
  Ab_Crunch_Machine: 'Machine Ab Crunch',
  x_Rotary_Torso_Machine: 'Machine Rotary Torso',
  x_Multi_Hip_Machine: 'Machine Multi-Hip',
  Standing_Calf_Raises: 'Machine Standing Calf Raise',
  x_Seated_Calf_Raise_Machine: 'Machine Seated Calf Raise',
  x_Hack_Squat_Machine: 'Machine Hack Squat',
  // Plain names for the standard versions, so they come up before the variations.
  Incline_Dumbbell_Press: 'Incline Dumbbell Bench Press',
  Hammer_Grip_Incline_DB_Bench_Press: 'Hammer Grip Incline Dumbbell Bench Press',
  Side_Laterals_to_Front_Raise: 'Lateral Raise to Front Raise',
};

/** Clearer step-by-step instructions for library exercises whose original text is confusing, keyed by id. */
/** Equipment fixes for library entries filed under the wrong kind (so the equipment filter finds them). */
export const EQUIPMENT_FIXES: Record<string, string> = {
  Preacher_Curl: 'e-z curl bar',
};

export const INSTRUCTIONS: Record<string, string[]> = {
  Side_Laterals_to_Front_Raise: [
    'Stand tall with a light dumbbell in each hand at your sides, palms facing in and elbows slightly bent.',
    'Raise the dumbbells out to the sides to shoulder height, like a lateral raise.',
    'Keeping them at shoulder height, sweep your arms forward until the dumbbells meet in front of you.',
    'Lower the dumbbells slowly in front of your thighs. That is one rep.',
    'Use lighter weights than your normal lateral raise, and keep your torso still with no swinging.',
  ],
};
