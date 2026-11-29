/**
 * Question bank and communication challenges for FocusQuest.
 * Beginner-friendly data file: you can easily add more questions or prompts here!
 */

const GK_QUESTIONS = [
  // Science (5)
  {
    id: 'sci-1',
    category: 'Science',
    question: 'Which planet in our solar system is known as the "Red Planet"?',
    options: ['Venus', 'Mars', 'Jupiter', 'Mercury'],
    correctIndex: 1,
    explanation: 'Mars looks reddish because its surface is rich in iron oxide (rust).'
  },
  {
    id: 'sci-2',
    category: 'Science',
    question: 'What gas do plants primarily absorb from the air for photosynthesis?',
    options: ['Oxygen', 'Nitrogen', 'Carbon Dioxide', 'Hydrogen'],
    correctIndex: 2,
    explanation: 'Plants use carbon dioxide, water, and sunlight to produce glucose and oxygen.'
  },
  {
    id: 'sci-3',
    category: 'Science',
    question: 'What is the chemical symbol for Gold?',
    options: ['Go', 'Gd', 'Ag', 'Au'],
    correctIndex: 3,
    explanation: 'Au comes from the Latin word for gold, "aurum".'
  },
  {
    id: 'sci-4',
    category: 'Science',
    question: 'How many bones does an adult human body typically have?',
    options: ['186', '206', '226', '256'],
    correctIndex: 1,
    explanation: 'Babies are born with about 270 bones, many of which fuse together into 206 by adulthood.'
  },
  {
    id: 'sci-5',
    category: 'Science',
    question: 'Which part of a cell is often called its "powerhouse"?',
    options: ['Nucleus', 'Ribosome', 'Mitochondria', 'Cytoplasm'],
    correctIndex: 2,
    explanation: 'Mitochondria generate most of the chemical energy (ATP) needed by the cell.'
  },

  // Geography (5)
  {
    id: 'geo-1',
    category: 'Geography',
    question: 'Which is the largest ocean on Earth?',
    options: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean', 'Pacific Ocean'],
    correctIndex: 3,
    explanation: 'The Pacific Ocean covers roughly one-third of Earth’s entire surface.'
  },
  {
    id: 'geo-2',
    category: 'Geography',
    question: 'Which country has the city of Kyoto, famous for its historic temples?',
    options: ['South Korea', 'Japan', 'Thailand', 'China'],
    correctIndex: 1,
    explanation: 'Kyoto served as Japan’s imperial capital for more than a thousand years.'
  },
  {
    id: 'geo-3',
    category: 'Geography',
    question: 'Which desert is the largest hot desert in the world?',
    options: ['Gobi Desert', 'Kalahari Desert', 'Sahara Desert', 'Thar Desert'],
    correctIndex: 2,
    explanation: 'The Sahara spans roughly 9.2 million square kilometers across North Africa.'
  },
  {
    id: 'geo-4',
    category: 'Geography',
    question: 'What is the capital city of Australia?',
    options: ['Sydney', 'Melbourne', 'Canberra', 'Perth'],
    correctIndex: 2,
    explanation: 'Canberra was chosen as Australia’s capital in 1908 as a compromise between Sydney and Melbourne.'
  },
  {
    id: 'geo-5',
    category: 'Geography',
    question: 'Through which continent does the Amazon River flow?',
    options: ['Africa', 'South America', 'Asia', 'Europe'],
    correctIndex: 1,
    explanation: 'The Amazon flows mainly through Peru and Brazil in South America.'
  },

  // Tech (5)
  {
    id: 'tech-1',
    category: 'Tech',
    question: 'What does "HTML" stand for in web development?',
    options: [
      'HyperText Markup Language',
      'High Tech Machine Learning',
      'Hyperlink Text Management Layer',
      'Home Tool Markup Language'
    ],
    correctIndex: 0,
    explanation: 'HTML stands for HyperText Markup Language and defines the structure of web pages.'
  },
  {
    id: 'tech-2',
    category: 'Tech',
    question: 'Which data structure follows the "Last In, First Out" (LIFO) rule?',
    options: ['Queue', 'Stack', 'Array', 'Hash Map'],
    correctIndex: 1,
    explanation: 'Think of a stack of plates: the last plate placed on top is the first one taken off.'
  },
  {
    id: 'tech-3',
    category: 'Tech',
    question: 'In computing, how many bits make up one byte?',
    options: ['4', '8', '16', '32'],
    correctIndex: 1,
    explanation: 'One byte equals 8 bits, capable of representing 256 different values.'
  },
  {
    id: 'tech-4',
    category: 'Tech',
    question: 'What does "HTTP" stand for?',
    options: [
      'HyperText Transfer Protocol',
      'High Transfer Text Process',
      'Host Tracking Transport Path',
      'Hyperlink Terminal Transfer Program'
    ],
    correctIndex: 0,
    explanation: 'HTTP is the protocol web browsers and servers use to exchange web pages and data.'
  },
  {
    id: 'tech-5',
    category: 'Tech',
    question: 'Which company originally created the TypeScript programming language?',
    options: ['Google', 'Meta', 'Microsoft', 'Apple'],
    correctIndex: 2,
    explanation: 'Microsoft released TypeScript in 2012 to add optional static typing to JavaScript.'
  },

  // World & History (5)
  {
    id: 'his-1',
    category: 'World & History',
    question: 'In which year did humans first land on the Moon during the Apollo 11 mission?',
    options: ['1965', '1969', '1972', '1959'],
    correctIndex: 1,
    explanation: 'Neil Armstrong and Buzz Aldrin walked on the Moon on July 20, 1969.'
  },
  {
    id: 'his-2',
    category: 'World & History',
    question: 'Who painted the famous artwork "The Starry Night"?',
    options: ['Pablo Picasso', 'Claude Monet', 'Vincent van Gogh', 'Leonardo da Vinci'],
    correctIndex: 2,
    explanation: 'Vincent van Gogh painted The Starry Night in 1889.'
  },
  {
    id: 'his-3',
    category: 'World & History',
    question: 'Which ancient civilization built Machu Picchu in the Andes mountains?',
    options: ['Maya', 'Aztec', 'Inca', 'Roman'],
    correctIndex: 2,
    explanation: 'Machu Picchu was built by the Inca Empire in the 15th century in modern-day Peru.'
  },
  {
    id: 'his-4',
    category: 'World & History',
    question: 'Which invention is Johannes Gutenberg famous for introducing in Europe around 1440?',
    options: ['Steam engine', 'Movable-type printing press', 'Compass', 'Telescope'],
    correctIndex: 1,
    explanation: 'Gutenberg’s printing press made books widely accessible and accelerated the spread of knowledge.'
  },
  {
    id: 'his-5',
    category: 'World & History',
    question: 'How often are the Summer Olympic Games normally held?',
    options: ['Every 2 years', 'Every 3 years', 'Every 4 years', 'Every 5 years'],
    correctIndex: 2,
    explanation: 'The Summer Olympics take place once every four years, known as an Olympiad.'
  }
];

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

const DEFAULT_HABITS = [
  { id: 'hab-water', title: 'Warm methi/jeera water + 8 glasses hydration', pillar: 'Meals', time: '7:00 AM', xp: 15 },
  { id: 'hab-pcod', title: '20m PCOD low-impact workout & stretches', pillar: 'PCOD Workout', time: '7:30 AM', xp: 25 },
  { id: 'hab-breakfast', title: 'High-protein low-GI breakfast', pillar: 'Meals', time: '8:30 AM', xp: 20 },
  { id: 'hab-skin', title: 'AM cleanse + SPF 30+ sunscreen', pillar: 'Clear Skin', time: '9:00 AM', xp: 15 },
  { id: 'hab-outfit', title: 'Prep tomorrow’s outfit & tidy desk', pillar: 'Style', time: '8:30 PM', xp: 15 },
  { id: 'hab-hair', title: '5m gentle scalp massage / loose night braid', pillar: 'Long Hair', time: '9:15 PM', xp: 15 }
];

const DEFAULT_SCHEDULE = [
  { id: 'sch-1', time: '7:00 AM', title: 'Wake & Methi / Jeera Water', tag: 'Nutrition · 10 min', detail: 'Hydrate first + 5 soaked almonds & 2 walnuts before tea/coffee.', pillar: 'Meals' },
  { id: 'sch-2', time: '7:30 AM', title: 'PCOD Low-Impact Workout', tag: 'Wellness · 25 min', detail: 'Butterfly pose, cat-cow, 15m brisk walk, glute bridges & deep belly breathing.', pillar: 'PCOD Workout' },
  { id: 'sch-3', time: '8:30 AM', title: 'High-Protein Breakfast + AM Skincare', tag: 'Skin & Meals · 30 min', detail: 'Moong dal chilla or oats + flaxseeds. Gentle cleanser + moisturizer + SPF 30+.', pillar: 'Clear Skin' },
  { id: 'sch-4', time: '10:00 AM', title: 'Today’s Top 3 Focus Block', tag: 'Study / Work · 1h 30m', detail: 'Complete your 3 must-do tasks using 25m Focus Sprints.', pillar: 'Focus' },
  { id: 'sch-5', time: '1:30 PM', title: 'Balanced Plate Lunch', tag: 'Nutrition · 30 min', detail: '50% salad/veggies, 25% dal/paneer/curd, 25% multigrain roti or brown rice.', pillar: 'Meals' },
  { id: 'sch-6', time: '5:00 PM', title: 'Spearmint Tea + Brain Break', tag: 'PCOS & Mind · 20 min', detail: 'Roasted makhana + spearmint tea, then 1 round of GK Quiz or 60s Prompt.', pillar: 'Brain Games' },
  { id: 'sch-7', time: '9:00 PM', title: 'PM Skin Wash, Hair Braid & Outfit Prep', tag: 'Night Care · 20 min', detail: 'Wash off SPF, apply soothing aloe if needed, braid hair loosely, pick tomorrow’s outfit.', pillar: 'Long Hair' }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GK_QUESTIONS,
    COMMUNICATION_SCENARIOS,
    COMMUNICATION_PROMPTS,
    PCOD_WORKOUT_STEPS,
    SKIN_CARE_TIPS,
    HAIR_CARE_TIPS,
    MEAL_TIMELINE,
    DRESSING_GUIDE,
    DEFAULT_HABITS,
    DEFAULT_SCHEDULE
  };
}
