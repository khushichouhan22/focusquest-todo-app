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

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    GK_QUESTIONS,
    COMMUNICATION_SCENARIOS,
    COMMUNICATION_PROMPTS
  };
}
