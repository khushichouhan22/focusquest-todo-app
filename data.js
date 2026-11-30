/**
 * Wellness, Habit, Reading, Introvert Growth & Communication Data for FocusQuest.
 */

const COMMUNICATION_SCENARIOS = [
  {
    id: 'comm-1',
    context: 'Team Project Delay',
    prompt: 'You will miss a group deadline by one day because of a bug. What is the clearest, most helpful message to send your teammate?',
    options: [
      'Sorry, I am busy today. Maybe tomorrow.',
      'Hey! I ran into a bug on my part and need an extra day. I will share the working update by 5 PM tomorrow—let me know if that affects your section.',
      'This task is too hard and I cannot finish it right now.',
      'Just letting you know it is not done yet.'
    ],
    bestIndex: 1,
    tip: 'Great communication shares the issue early, gives a specific new time, and checks how it affects the other person.'
  },
  {
    id: 'comm-2',
    context: 'Asking a Mentor or Teacher for Help',
    prompt: 'You have been stuck on a coding problem for an hour. How should you ask for help?',
    options: [
      'My code does not work. Can you fix it?',
      'Hi! I am working on the login form. I expected clicking Submit to save the user, but I get an undefined error on line 24. I already tried checking the input ID. Could you take a quick look?',
      'Help please, urgent!!',
      'I think the computer is broken because nothing runs.'
    ],
    bestIndex: 1,
    tip: 'State what you are trying to do, what actually happened, and what you already tried—this saves everyone time.'
  },
  {
    id: 'comm-3',
    context: 'Giving Constructive Feedback',
    prompt: 'A friend asks for feedback on their presentation slides, which have way too much text. How do you reply kindly?',
    options: [
      'Your slides are boring and nobody will read all that text.',
      'Looks fine, no changes needed.',
      'You have great points here! If you trim each slide to 3 short bullets, the audience can focus even more on what you are saying.',
      'Why did you write an entire essay on every slide?'
    ],
    bestIndex: 2,
    tip: 'Start with a genuine strength, then give one specific, actionable suggestion focused on helping the audience.'
  },
  {
    id: 'comm-4',
    context: 'Polite Follow-Up',
    prompt: 'You sent an email about an internship three days ago and haven’t heard back yet. What should you write?',
    options: [
      'Why haven’t you replied to my email?',
      'Hi [Name], I hope your week is going well. I’m following up on my application sent on Monday—I’m very excited about the role and happy to share any extra details. Thank you!',
      'Please reply ASAP.',
      'Did you even read my first message?'
    ],
    bestIndex: 1,
    tip: 'A polite follow-up stays warm, reminds them of the context, and avoids sounding impatient.'
  },
  {
    id: 'comm-5',
    context: 'Disagreeing Respectfully',
    prompt: 'In a team discussion, someone suggests an idea you think will slow the project down. How do you respond?',
    options: [
      'That makes no sense at all.',
      'Whatever, do what you want.',
      'I see why that could help with quality. My concern is our Friday deadline—could we try a simpler version first and add that later?',
      'No, we are definitely not doing that.'
    ],
    bestIndex: 2,
    tip: 'Acknowledge their goal first, state your concern calmly, and offer a practical middle ground.'
  },
  {
    id: 'comm-6',
    context: 'Introducing Yourself',
    prompt: 'You meet a senior developer at a tech meetup who asks, "What are you working on?" What is the strongest short answer?',
    options: [
      'Just random beginner stuff, nothing special.',
      'I’m learning web development and currently building a gamified To-Do app with quizzes in JavaScript to practice organizing state and clean UI.',
      'I want to be a software engineer someday.',
      'I don’t really know yet.'
    ],
    bestIndex: 1,
    tip: 'Avoid underselling yourself! Mention what you are learning, what you are building right now, and why.'
  }
];

const COMMUNICATION_PROMPTS = [
  {
    id: 'prompt-1',
    title: '30-Second Self Introduction',
    prompt: 'Introduce yourself as if you are meeting a new study group or team: share your name, what you are currently learning, and one goal for this month.'
  },
  {
    id: 'prompt-2',
    title: 'Explain It Simply',
    prompt: 'Explain how your favorite app or game works to a 10-year-old in 3 clear sentences—without using technical jargon.'
  },
  {
    id: 'prompt-3',
    title: 'Pitch Your Project',
    prompt: 'Describe the To-Do + Quiz app you are building in 30 seconds: who it is for, what problem it solves, and what makes it fun.'
  },
  {
    id: 'prompt-4',
    title: 'Thank-You Note',
    prompt: 'Write or say a short thank-you message to someone who helped you learn something new recently, mentioning one specific thing you appreciated.'
  },
  {
    id: 'prompt-5',
    title: 'Clarifying a Question',
    prompt: 'Practice turning a vague question ("I don’t understand JavaScript") into a specific, clear question someone can answer in 2 minutes.'
  },
  {
    id: 'prompt-6',
    title: 'Daily Standup Update',
    prompt: 'Give a crisp 3-part daily update: (1) What I finished yesterday, (2) What I am focusing on today, and (3) Any blocker I need help with.'
  }
];

const PCOD_WORKOUT_STEPS = [
  {
    id: 'pcod-1',
    title: 'Butterfly Pose (Baddha Konasana)',
    durationSec: 120,
    durationLabel: '2 min',
    reps: 'Gentle seated flap',
    benefit: 'Increases pelvic blood circulation and eases lower-abdomen stiffness without raising cortisol.'
  },
  {
    id: 'pcod-2',
    title: 'Cat-Cow Stretch (Marjaryasana)',
    durationSec: 120,
    durationLabel: '2 min',
    reps: '12 slow breaths',
    benefit: 'Mobilizes the spine, reduces bloating, and relieves lower-back tension.'
  },
  {
    id: 'pcod-3',
    title: 'Brisk Morning / Incline Walk',
    durationSec: 900,
    durationLabel: '15–20 min',
    reps: 'Steady pace',
    benefit: 'Improves insulin sensitivity—one of the most effective daily habits for PCOD/PCOS.'
  },
  {
    id: 'pcod-4',
    title: 'Glute Bridges + Bodyweight Squats',
    durationSec: 300,
    durationLabel: '5 min',
    reps: '3 sets × 12 reps',
    benefit: 'Builds lower-body lean muscle so cells absorb glucose more efficiently.'
  },
  {
    id: 'pcod-5',
    title: 'Cobra Pose + Anulom Vilom Breathing',
    durationSec: 300,
    durationLabel: '5 min',
    reps: 'Slow alternate-nostril breath',
    benefit: 'Lowers stress hormones (cortisol) and supports calmer hormonal balance.'
  }
];

const SKIN_CARE_TIPS = [
  {
    id: 'skin-1',
    type: 'Homemade Mask',
    title: 'Besan + Pinch of Haldi + Curd/Rosewater',
    frequency: '2× per week',
    howTo: 'Mix 1 tbsp gram flour (besan), a tiny pinch of pure turmeric, and 1.5 tbsp curd or rosewater. Apply 10 mins, rinse gently with lukewarm water.',
    tip: 'Brightens dullness and gently lifts excess oil without harsh scrubbing.'
  },
  {
    id: 'skin-2',
    type: 'Soothing Spot Care',
    title: 'Pure Aloe Vera Gel + Raw Honey',
    frequency: '3× per week',
    howTo: 'Apply a thin layer of fresh aloe vera gel mixed with ½ tsp raw honey on clean skin for 15 mins before rinsing.',
    tip: 'Calms active acne redness and hydrates a damaged skin barrier.'
  },
  {
    id: 'skin-3',
    type: 'Barrier Calm',
    title: 'Oatmeal + Milk / Rosewater Compress',
    frequency: '1–2× per week',
    howTo: 'Soak 1 tbsp finely ground oats in rosewater or chilled milk to make a soft paste; leave 10 mins and rinse gently.',
    tip: 'Great for sensitive or flaky skin—soothes inflammation without clogging pores.'
  },
  {
    id: 'skin-4',
    type: 'Daily Golden Rules',
    title: 'Hydrate, SPF 30+, Clean Pillowcase',
    frequency: 'Every day',
    howTo: 'Drink 8 glasses of water, apply broad-spectrum sunscreen every morning, change pillowcases every 3–4 days, and avoid direct lemon/baking soda on skin.',
    tip: 'Consistency beats expensive products—never pop pimples or sleep with sunscreen on.'
  }
];

const HAIR_CARE_TIPS = [
  {
    id: 'hair-1',
    type: 'Pre-Wash Oil Ritual',
    title: 'Warm Coconut/Almond Oil + Rosemary Infusion',
    frequency: '2× per week',
    howTo: 'Warm 2 tbsp coconut or sweet almond oil with 2–3 drops diluted rosemary oil (or dried rosemary). Massage scalp gently with fingertips for 5 mins; wash after 1–2 hours.',
    tip: 'Boosts scalp blood flow without suffocating follicles overnight.'
  },
  {
    id: 'hair-2',
    type: 'Anti-Hairfall Mask',
    title: 'Soaked Methi (Fenugreek) + Aloe Vera Paste',
    frequency: '1× per week',
    howTo: 'Soak 2 tbsp methi seeds overnight, blend with 2 tbsp fresh aloe vera gel into a smooth paste. Apply to scalp for 25 mins, then rinse with mild shampoo.',
    tip: 'Methi is rich in nicotinic acid and protein that help strengthen roots and reduce shedding.'
  },
  {
    id: 'hair-3',
    type: 'Shine & Strength Rinse',
    title: 'Fermented Rice Water or Curry Leaf Rinse',
    frequency: '1× per week',
    howTo: 'After shampooing, pour strained rice water (soaked 12 hrs, diluted 1:1) over lengths, wait 5 mins, and rinse with cool water.',
    tip: 'Adds slip and reduces breakage during detangling.'
  },
  {
    id: 'hair-4',
    type: 'Daily Protection',
    title: 'Wide-Tooth Comb, Microfiber Dry & Protein',
    frequency: 'Every day',
    howTo: 'Detangle from tips upward when damp, dry with a soft cotton T-shirt, sleep in a loose braid on a satin pillowcase, and eat soaked almonds, pumpkin seeds & dal.',
    tip: 'Healthy hair length starts with preventing mechanical breakage and eating enough protein & iron.'
  }
];

const MEAL_TIMELINE = [
  {
    id: 'meal-morning',
    slot: 'Early Morning',
    startHour: 5,
    endHour: 8,
    timeLabel: '6:30 – 8:00 AM',
    goal: 'Gentle gut wake-up & hormone support',
    options: [
      'Warm water with overnight-soaked methi (fenugreek) seeds + 5 soaked almonds & 2 walnuts',
      'Jeera + cinnamon warm water (helps insulin sensitivity for PCOD) + 1 tsp soaked chia seeds'
    ],
    avoid: 'Avoid starting the day with sugary tea/coffee on an empty stomach.'
  },
  {
    id: 'meal-breakfast',
    slot: 'Breakfast',
    startHour: 8,
    endHour: 11,
    timeLabel: '8:00 – 10:30 AM',
    goal: 'High-protein, low-GI energy for clear skin & stable mood',
    options: [
      '2 Moong Dal Chillas stuffed with grated paneer + mint chutney',
      'Rolled Oats cooked with milk/water, 1 tbsp flax/pumpkin seeds, apple & cinnamon',
      '2 Besan veggie chillas with a bowl of plain curd',
      '2 Boiled eggs or tofu bhurji + 1 multigrain toast + cucumber slices'
    ],
    avoid: 'Skip white bread, sugary cereals, and deep-fried snacks early morning.'
  },
  {
    id: 'meal-midmorning',
    slot: 'Mid-Morning',
    startHour: 11,
    endHour: 13,
    timeLabel: '11:00 AM – 12:30 PM',
    goal: 'Antioxidants for glowing skin & hair nutrition',
    options: [
      '1 whole seasonal low-GI fruit (guava, apple, pomegranate, or papaya)',
      'Coconut water or buttermilk (chaas) + 1 tbsp roasted pumpkin & sunflower seeds'
    ],
    avoid: 'Avoid packaged fruit juices (drink whole fruit for fiber).'
  },
  {
    id: 'meal-lunch',
    slot: 'Balanced Lunch',
    startHour: 13,
    endHour: 16,
    timeLabel: '1:00 – 2:30 PM',
    goal: '50% veggies + 25% protein + 25% complex carbs',
    options: [
      'Cucumber-carrot salad + 1 bowl dal/rajma/chole + 2 jowar/multigrain rotis + sabzi + curd',
      'Brown rice or quinoa bowl with palak paneer / grilled tofu & sautéed veggies'
    ],
    avoid: 'Avoid eating heavy refined rice alone without protein & fiber.'
  },
  {
    id: 'meal-snack',
    slot: 'Evening Snack',
    startHour: 16,
    endHour: 19,
    timeLabel: '4:30 – 6:00 PM',
    goal: 'Beat evening cravings & support PCOS balance',
    options: [
      '1 cup Spearmint tea or Green tea (spearmint is known for PCOS support) + roasted makhana',
      'Sprouted moong chaat with lemon, tomato & coriander + roasted chana'
    ],
    avoid: 'Avoid biscuits, chips, and cold sugary drinks.'
  },
  {
    id: 'meal-dinner',
    slot: 'Light Dinner',
    startHour: 19,
    endHour: 24,
    timeLabel: '7:30 – 8:45 PM',
    goal: 'Light, early meal 2 hrs before sleep for better skin repair',
    options: [
      'Moong dal vegetable khichdi with 1 tsp ghee + cucumber raita',
      'Warm veggie & lentil soup + grilled paneer/tofu or sautéed broccoli & carrots'
    ],
    avoid: 'Avoid late-night heavy fried food or desserts right before bed.'
  }
];

const DRESSING_GUIDE = [
  {
    id: 'style-1',
    occasion: 'College & Everyday',
    title: 'Clean Neutrals + 1 Sage/Pastel Accent',
    palette: ['#f5f4ef', '#4a5d48', '#191b18'],
    formula: 'Relaxed high-waist trousers or straight jeans + fitted ribbed tee/kurti tucked cleanly + crisp white sneakers.',
    rule: 'Rule of Thirds: keep top (1/3) and bottoms (2/3) balanced so your silhouette looks tall and intentional.'
  },
  {
    id: 'style-2',
    occasion: 'Presentation & Interview',
    title: 'Structured Monochrome Polish',
    palette: ['#191b18', '#e8e6de', '#6e7f6b'],
    formula: 'Tailored shirt or solid kurti + structured blazer/overshirt + clean watch + closed-toe flats or loafers.',
    rule: 'Stick to the 3-Color Rule (max 3 colors total) and iron collars/cuffs the night before.'
  },
  {
    id: 'style-3',
    occasion: 'Casual Day Out',
    title: 'Effortless Breathable Layers',
    palette: ['#efe6da', '#8c6d53', '#2f3e34'],
    formula: 'Linen/cotton button-down worn open over a neutral tank + wide-leg pants + minimal hoop earrings & crossbody bag.',
    rule: 'Good fit beats expensive brands—roll sleeves neatly to mid-forearm for an instant styled look.'
  },
  {
    id: 'style-4',
    occasion: 'Ethnic & Festive',
    title: 'Minimalist Grace',
    palette: ['#f2e9e4', '#5c4b51', '#c9a66b'],
    formula: 'Solid A-line kurta set in breathable cotton/silk blend + statement jhumkas (skip heavy necklace if earrings are bold) + juttis.',
    rule: 'Pick 1 focal accessory (either bold earrings OR bold bangles) so the outfit looks classy, not crowded.'
  }
];

const READING_GUIDE = [
  {
    id: 'read-news',
    type: 'Daily News (10 min)',
    title: 'Calm Morning Headlines — No Doomscrolling',
    frequency: 'Every Morning',
    howTo: 'Spend 10 minutes reading 3–5 verified headlines (tech, economy, or world affairs) from one calm newsletter or newspaper—avoid infinite social media feeds.',
    tip: 'Summarize 1 news story in 2 sentences out loud; this builds awareness and interview confidence.'
  },
  {
    id: 'read-atomic',
    type: 'Self-Analysis Book',
    title: 'Atomic Habits — James Clear',
    frequency: '10 pages / day',
    howTo: 'Learn how tiny 1% daily habits compound and how to design your environment so good routines feel effortless.',
    tip: 'Pick 1 habit cue from today’s reading and attach it to your morning water or night skincare.'
  },
  {
    id: 'read-quiet',
    type: 'Introvert Strength',
    title: 'Quiet — Susan Cain',
    frequency: '10 pages / day',
    howTo: 'Understand why deep thinking, listening, and calm preparation are superpowers—not flaws—for introverted people.',
    tip: 'Write down 1 quiet strength you noticed in yourself today.'
  },
  {
    id: 'read-mountain',
    type: 'Self-Analysis & Healing',
    title: 'The Mountain Is You — Brianna Wiest',
    frequency: '10 pages / day',
    howTo: 'Explore emotional patterns, overthinking, and self-sabotage gently, turning alone time into clarity instead of self-criticism.',
    tip: 'Highlight 1 line that resonated and journal 2 lines on how it applies to your week.'
  }
];

const INTROVERT_STEPS = [
  {
    id: 'intro-1',
    type: 'Solo Voice Warmup',
    title: 'Read 1 News Paragraph Aloud (2 Min)',
    frequency: 'Daily · Alone at Home',
    howTo: 'Stand or sit straight in your room and read 1 short news paragraph or book page aloud clearly and slowly.',
    tip: 'Trains your vocal cord comfort so speaking in class, meetings, or interviews feels natural instead of sudden.'
  },
  {
    id: 'intro-2',
    type: 'Gentle Social Step',
    title: 'One Low-Pressure Connection',
    frequency: '1 tiny step / day',
    howTo: 'Choose one easy step: reply warmly to a friend’s message, ask 1 specific question in class/chat, or smile and say "Good morning" to someone.',
    tip: 'Introverts thrive with depth and small steps—you never need to be the loudest person in the room.'
  },
  {
    id: 'intro-3',
    type: 'Energy Protection',
    title: 'Guilt-Free Quiet Recharge (20 Min)',
    frequency: 'Every Evening',
    howTo: 'Give yourself 20 quiet minutes without social pressure or scrolling—stretch, sip spearmint tea, read, or listen to soft music.',
    tip: 'Recharging alone is how introverts restore focus and emotional balance.'
  },
  {
    id: 'intro-4',
    type: 'Confidence Prep',
    title: 'Prepare 2 Talking Points Before Any Event',
    frequency: 'Before Meetings / Class',
    howTo: 'Before joining a group discussion or viva, jot down 2 short points or questions in your notes so you never freeze on the spot.',
    tip: 'Preparation replaces social anxiety with calm readiness.'
  }
];

const SPIRITUAL_REMINDERS = [
  'Take one deep breath. Offer this work to God—stay calm, sincere, and unhurried.',
  'Pause for 30 seconds: thank God for today’s strength, mind, and small steps forward.',
  'Whether studying, working, or resting—God is with you. Release worry and focus on the next right step.',
  'Repeat your favorite prayer, mantra, or silent gratitude 5 times before continuing your work.'
];

const SPIRITUAL_PRACTICES = [
  {
    id: 'spirit-1',
    type: 'Morning Intention',
    title: '2-Min Morning Prayer & Gratitude',
    frequency: '6:45 AM · Before Work',
    howTo: 'Sit quietly for 2 minutes after waking. Thank God for a fresh day and dedicate your studies, health, and kindness today.',
    tip: 'Starting with gratitude calms overthinking before the busy day begins.'
  },
  {
    id: 'spirit-2',
    type: 'Anytime During Work',
    title: '60-Second "Remember God" Micro-Pause',
    frequency: 'Between Tasks / Anytime',
    howTo: 'Whenever you feel stressed, distracted, or finish a Focus Timer, tap "🙏 Remember God" at the top to pause for 60 seconds of silent prayer, chanting, or dhikr.',
    tip: 'You do not need an hour of free time—short, heartfelt remembrance during work keeps your heart steady.'
  },
  {
    id: 'spirit-3',
    type: 'Mindful Service',
    title: 'Do One Work Task as an Offering',
    frequency: 'During Study / Work',
    howTo: 'Before starting your Top 3 priority, silently say: "May I do this honestly and peacefully." Focus on effort, not anxiety over results.',
    tip: 'Turns ordinary tasks into peaceful spiritual practice.'
  },
  {
    id: 'spirit-4',
    type: 'Night Surrender',
    title: '3-Breath Night Prayer & Forgiveness',
    frequency: '9:30 PM · Before Sleep',
    howTo: 'Thank God for 1 blessing from today, forgive yourself for anything unfinished, and hand over tomorrow’s worries before sleeping.',
    tip: 'A calm mind before sleep supports deeper rest, clearer skin, and hormonal balance.'
  }
];

const HYGIENE_TIPS = [
  {
    id: 'hyg-1',
    type: 'Morning Freshness',
    title: 'Oral Care, Tongue Scraper & Breathable Clothes',
    frequency: 'Every Morning',
    howTo: 'Brush gently for 2 minutes, use a clean tongue scraper, wash underarms and face, and wear fresh, breathable cotton innerwear and socks.',
    tip: 'Clean morning hygiene lifts mood, confidence, and skin clarity immediately.'
  },
  {
    id: 'hyg-2',
    type: 'Intimate & PCOD Care',
    title: 'Gentle Lukewarm Wash & Cotton Breathability',
    frequency: 'Daily · Extra Care During Periods',
    howTo: 'Use plain lukewarm water externally (avoid scented soaps or harsh washes), pat dry with a clean soft towel, and change pads/liners every 4–6 hours.',
    tip: '100% cotton innerwear helps prevent irritation and keeps you comfortable all day.'
  },
  {
    id: 'hyg-3',
    type: 'Hands, Nails & Devices',
    title: 'Clean Nails, Handwash & Weekly Phone Wipe',
    frequency: 'Daily + Weekly Wipe',
    howTo: 'Wash hands before every meal and after commuting, keep nails trimmed and clean underneath, and wipe your phone screen & earphones weekly.',
    tip: 'A clean phone screen prevents transferring oil and bacteria onto your cheeks.'
  },
  {
    id: 'hyg-4',
    type: 'Night & Linen Reset',
    title: 'Post-Workout Rinse & Fresh Pillowcase',
    frequency: 'Evening + Every 3–4 Days',
    howTo: 'Never stay in sweaty workout clothes—rinse off and change into fresh cotton nightwear, and swap your pillowcase every 3–4 days.',
    tip: 'Fresh sleepwear and pillowcases protect both clear skin and healthy scalp.'
  }
];

const DEFAULT_HABITS = [
  { id: 'hab-spiritual', title: 'Morning & work-break prayer / remembering God', pillar: 'Spirituality', time: '6:45 AM', xp: 15 },
  { id: 'hab-pcod', title: '20m PCOD low-impact workout & stretches', pillar: 'PCOD Workout', time: '7:30 AM', xp: 25 },
  { id: 'hab-hygiene', title: 'Morning hygiene, face cleanse & SPF 30+ sunscreen', pillar: 'Hygiene', time: '8:05 AM', xp: 15 },
  { id: 'hab-nutrition', title: 'Warm methi/jeera water + high-protein low-GI breakfast', pillar: 'Meals', time: '8:30 AM', xp: 20 },
  { id: 'hab-reading', title: '15m Reading (10m calm news + 10p self-analysis book)', pillar: 'Reading', time: '9:20 AM', xp: 20 },
  { id: 'hab-introvert', title: '1 Introvert growth step (read aloud 2m or 1 kind check-in)', pillar: 'Introvert Care', time: '5:15 PM', xp: 20 }
];

const DEFAULT_SCHEDULE = [
  { id: 'sch-0', time: '6:45 AM', title: 'Morning Prayer & Gratitude', tag: 'Spirituality · 5 min', detail: 'Sit calmly, remember God, offer gratitude for a new day, and set a peaceful intention.', pillar: 'Spirituality' },
  { id: 'sch-1', time: '7:00 AM', title: 'Wake & Methi / Jeera Water', tag: 'Nutrition · 10 min', detail: 'Hydrate first + 5 soaked almonds & 2 walnuts before tea/coffee.', pillar: 'Meals' },
  { id: 'sch-2', time: '7:30 AM', title: 'PCOD Low-Impact Workout', tag: 'Wellness · 25 min', detail: 'Butterfly pose, cat-cow, 15m brisk walk, glute bridges & deep belly breathing.', pillar: 'PCOD Workout' },
  { id: 'sch-hyg', time: '8:00 AM', title: 'Shower, Oral Care & Personal Hygiene', tag: 'Hygiene · 20 min', detail: 'Post-workout bath, brush + tongue clean, cotton innerwear, clean nails & fresh outfit.', pillar: 'Hygiene' },
  { id: 'sch-3', time: '8:30 AM', title: 'High-Protein Breakfast + AM Skincare', tag: 'Skin & Meals · 30 min', detail: 'Moong dal chilla or oats + flaxseeds. Gentle cleanser + moisturizer + SPF 30+.', pillar: 'Clear Skin' },
  { id: 'sch-4', time: '9:15 AM', title: 'Calm News + Self-Analysis Book Reading', tag: 'Reading · 20 min', detail: 'Read 3 verified news headlines (read 1 paragraph aloud!) + 10 pages of a self-growth book.', pillar: 'Reading' },
  { id: 'sch-5', time: '10:00 AM', title: 'Today’s Top 3 Focus Block + Spiritual Pauses', tag: 'Study / Work · 1h 30m', detail: 'Complete your 3 priorities using 25m Focus Timers with a 60s "Remember God" pause after each.', pillar: 'Focus' },
  { id: 'sch-6', time: '1:30 PM', title: 'Balanced Plate Lunch', tag: 'Nutrition · 30 min', detail: '50% salad/veggies, 25% dal/paneer/curd, 25% multigrain roti or brown rice.', pillar: 'Meals' },
  { id: 'sch-7', time: '5:00 PM', title: 'Spearmint Tea + Introvert Voice Practice', tag: 'Confidence · 20 min', detail: 'Roasted makhana + spearmint tea, then practice 1 calm 60s speaking prompt or gentle social step.', pillar: 'Introvert Care' },
  { id: 'sch-8', time: '9:00 PM', title: 'Night Hygiene, Journal, Prayer & Hair Care', tag: 'Night Care · 25 min', detail: 'Wash off SPF, brush teeth, wipe phone if needed, 3-line reflection, night prayer & loose braid.', pillar: 'Spirituality' }
];

// ============================================================================
// Men's Profile Mode Data (Workout, Beard & Hair, Meals, Style, Habits)
// ============================================================================
const MEN_WORKOUT_STEPS = [
  {
    id: 'men-wrk-1',
    title: 'Incline / Classic Push-Ups & Plank',
    durationSec: 180,
    durationLabel: '3 min',
    reps: '3 sets × 10–15 reps + 30s plank',
    benefit: 'Wakes up chest, shoulders, triceps, and deep core posture after sitting.'
  },
  {
    id: 'men-wrk-2',
    title: 'Bodyweight Squats & Reverse Lunges',
    durationSec: 240,
    durationLabel: '4 min',
    reps: '3 sets × 12 reps each',
    benefit: 'Builds lower-body strength, boosts energy, and supports healthy metabolism.'
  },
  {
    id: 'men-wrk-3',
    title: 'Brisk Walk, Jog or Stair Cardio',
    durationSec: 900,
    durationLabel: '15–20 min',
    reps: 'Steady aerobic pace',
    benefit: 'Improves stamina, heart health, and clears mental fog before study or work.'
  },
  {
    id: 'men-wrk-4',
    title: 'Glute Bridges + Superman Back Hold',
    durationSec: 240,
    durationLabel: '4 min',
    reps: '3 sets × 12 reps',
    benefit: 'Counters desk slouch by strengthening your lower back, glutes, and posture.'
  },
  {
    id: 'men-wrk-5',
    title: 'Shoulder Rolls & Box Breathing (4-4-4-4)',
    durationSec: 180,
    durationLabel: '3 min',
    reps: '6 slow calm rounds',
    benefit: 'Releases neck tension and lowers stress so focus stays steady all day.'
  }
];

const MEN_HAIR_TIPS = [
  {
    id: 'mhair-1',
    type: 'Scalp & Hair Wash',
    title: 'Light Rosemary/Coconut Massage + Gentle Wash',
    frequency: '2–3× per week',
    howTo: 'Massage 1 tbsp light coconut or almond oil into your scalp for 5 mins an hour before showering; rinse thoroughly with lukewarm water and mild shampoo.',
    tip: 'Clean scalp + gentle circulation keeps hair thicker without heavy buildup.'
  },
  {
    id: 'mhair-2',
    type: 'Beard & Neckline',
    title: 'Clean Beard Line, Wash & 2 Drops Oil',
    frequency: 'Daily / Trim every 3–4 days',
    howTo: 'Wash beard gently after commuting or gym, pat dry completely, brush downward, and apply 2 drops jojoba/almond oil on damp skin beneath.',
    tip: 'A tidy cheek & neckline right above your Adam’s apple instantly sharpens your face.'
  },
  {
    id: 'mhair-3',
    type: 'Sweat & Dandruff Care',
    title: 'Post-Gym Scalp Rinse & Clean Helmet Liner',
    frequency: 'After every workout',
    howTo: 'Rinse away gym sweat promptly with cool or lukewarm water and wipe helmet/cap sweatbands weekly so oil and dust do not clog follicles.',
    tip: 'Most male dandruff & forehead acne comes from trapped sweat and dirty headgear.'
  },
  {
    id: 'mhair-4',
    type: 'Hair Strength Food',
    title: 'Protein, Zinc & Hydration Every Day',
    frequency: 'Every day',
    howTo: 'Include eggs/paneer/dal daily, a handful of pumpkin seeds & walnuts, and 8 glasses of water while keeping hot showers short.',
    tip: 'Avoid vigorous towel-rubbing on wet hair—pat dry gently to prevent thinning breakage.'
  }
];

const MEN_DRESSING_GUIDE = [
  {
    id: 'mstyle-1',
    occasion: 'College & Everyday',
    title: 'Fitted Crew Tee + Clean Chinos / Jeans',
    palette: ['#f5f4ef', '#4a5d48', '#191b18'],
    formula: 'Well-fitted solid tee (sage, navy, or off-white) + tapered dark jeans or chinos + clean white or neutral sneakers.',
    rule: 'Shoulder seams should hit right at your shoulder bone—avoid overly baggy sleeves for an effortless clean frame.'
  },
  {
    id: 'mstyle-2',
    occasion: 'Presentation & Interview',
    title: 'Crisp Oxford / Linen Shirt + Loafers',
    palette: ['#191b18', '#e8e6de', '#3d4c53'],
    formula: 'Pressed button-down shirt neatly tucked into tailored trousers + matching belt and shoes + minimalist analog watch.',
    rule: 'Stick to the 3-Color Rule and match belt leather tone with your shoes.'
  },
  {
    id: 'mstyle-3',
    occasion: 'Smart-Casual Day Out',
    title: 'Neutral Layering Overshirt',
    palette: ['#efe6da', '#6e7f6b', '#191b18'],
    formula: 'Open linen overshirt or zip polo over a crisp white crew tee + relaxed straight trousers + clean canvas sneakers.',
    rule: 'Roll overshirt cuffs cleanly twice to mid-forearm for structured casual polish.'
  },
  {
    id: 'mstyle-4',
    occasion: 'Ethnic & Festive',
    title: 'Tailored Kurta + Mandarin Polish',
    palette: ['#f2e9e4', '#2f3e34', '#8c6d53'],
    formula: 'Solid breathable cotton or linen kurta with rolled cuffs + crisp pajama or tailored trousers + neat juttis or loafers.',
    rule: 'Well-groomed beard/hair + crisp collar beat flashy embroidery every time.'
  }
];

const MEN_MEAL_TIMELINE = MEAL_TIMELINE.map((slot) => {
  if (slot.id === 'meal-morning') {
    return {
      ...slot,
      goal: 'Hydration & clean metabolic wake-up',
      options: [
        'Warm lemon or jeera water + 5 soaked almonds & 2 walnuts',
        'Plain warm water + 1 tsp soaked chia seeds before tea/coffee'
      ]
    };
  }
  if (slot.id === 'meal-snack') {
    return {
      ...slot,
      goal: 'Clean protein snack for sustained gym & study energy',
      options: [
        'Roasted chana or makhana + 1 cup green tea or black coffee (no sugar)',
        'Sprouted moong chaat with lemon, onion & coriander + buttermilk'
      ]
    };
  }
  return slot;
});

const MEN_DEFAULT_HABITS = [
  { id: 'hab-spiritual', title: 'Morning & work-break prayer / remembering God', pillar: 'Spirituality', time: '6:45 AM', xp: 15 },
  { id: 'hab-pcod', title: '20m strength, cardio & posture workout', pillar: 'Fitness & Stamina', time: '7:30 AM', xp: 25 },
  { id: 'hab-hygiene', title: 'Morning hygiene, beard/face cleanse & SPF 30+ sunscreen', pillar: 'Hygiene', time: '8:05 AM', xp: 15 },
  { id: 'hab-nutrition', title: 'Warm hydration + high-protein breakfast & nutrition', pillar: 'Meals', time: '8:30 AM', xp: 20 },
  { id: 'hab-reading', title: '15m Reading (10m calm news + 10p self-analysis book)', pillar: 'Reading', time: '9:20 AM', xp: 20 },
  { id: 'hab-introvert', title: '1 Introvert growth step (read aloud 2m or 1 kind check-in)', pillar: 'Introvert Care', time: '5:15 PM', xp: 20 }
];

const MEN_SCHEDULE = DEFAULT_SCHEDULE.map((slot) => {
  if (slot.id === 'sch-1') {
    return { ...slot, title: 'Wake, Hydrate & Dry Fruits', detail: 'Warm water first + 5 soaked almonds & 2 walnuts before tea/coffee.' };
  }
  if (slot.id === 'sch-2') {
    return { ...slot, title: 'Strength, Core & Cardio Workout', detail: 'Push-ups, squats/lunges, 15m brisk walk/run, core plank & box breathing.', pillar: 'Fitness & Stamina' };
  }
  if (slot.id === 'sch-7') {
    return { ...slot, title: 'Protein Snack + Introvert Voice Practice', detail: 'Roasted chana/sprouts + green tea, then practice 1 calm 60s speaking prompt.' };
  }
  if (slot.id === 'sch-8') {
    return { ...slot, title: 'Night Hygiene, Journal, Prayer & Grooming', detail: 'Wash off SPF, brush teeth, tidy beard/hairline if needed, 3-line reflection & night prayer.' };
  }
  return slot;
});

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    COMMUNICATION_SCENARIOS,
    COMMUNICATION_PROMPTS,
    PCOD_WORKOUT_STEPS,
    MEN_WORKOUT_STEPS,
    SKIN_CARE_TIPS,
    HAIR_CARE_TIPS,
    MEN_HAIR_TIPS,
    MEAL_TIMELINE,
    MEN_MEAL_TIMELINE,
    DRESSING_GUIDE,
    MEN_DRESSING_GUIDE,
    READING_GUIDE,
    INTROVERT_STEPS,
    SPIRITUAL_REMINDERS,
    SPIRITUAL_PRACTICES,
    HYGIENE_TIPS,
    DEFAULT_HABITS,
    MEN_DEFAULT_HABITS,
    DEFAULT_SCHEDULE,
    MEN_SCHEDULE
  };
}
