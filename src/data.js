export const contact = {
  email: 'kabishs0609@gmail.com',
  linkedin: 'https://www.linkedin.com/in/kabishs',
  location: 'Coimbatore, India',
}

export const about = {
  name: 'Kabish S',
  identity: ['AI & ML Developer', 'Agentic AI Enthusiast'],
  intro:
    'I am an Artificial Intelligence and Machine Learning student passionate about building intelligent systems, exploring emerging technologies, and transforming innovative ideas into practical applications.',
  education: { degree: 'BSc Artificial Intelligence & Machine Learning', school: 'Rathinam University', years: '2025–2028' },
  focus: ['Machine Learning', 'Agentic AI', 'Large Language Models', 'AI Automation', 'IoT', 'Emerging Technologies'],
}

// `built` lists only what the project is confirmed to use. An empty list hides that part of the details panel.
export const projects = [
  {
    id: 'p1',
    title: ['OrbitAI'],
    kind: 'Machine Learning',
    line: 'Machine Learning-based rocket flight time prediction and launch analysis.',
    more: 'An educational ML project exploring rocket launch conditions, weather factors and launch-time prediction.',
    built: ['Machine Learning'],
  },
  {
    id: 'p2',
    title: ['Minas', 'AI'],
    kind: 'Local AI assistant',
    line: 'Local AI assistant powered by Ollama and Qwen.',
    more: 'Designed for local AI interactions, Tamil–English communication and personalised assistance.',
    built: ['Ollama', 'Qwen'],
  },
  {
    id: 'p3',
    title: ['AI Voice', 'Agent'],
    kind: 'Voice AI & agents',
    line: 'Real-time AI voice assistant using LiveKit.',
    more: 'Exploring real-time voice interactions and what an intelligent agent can do with them.',
    built: ['LiveKit'],
  },
  {
    id: 'p4',
    title: ['OTT User', 'Analytics'],
    kind: 'Data & Machine Learning',
    line: 'Machine Learning and K-Means clustering for OTT user segmentation.',
    more: 'A machine learning project that groups streaming users to identify personas and behavioural patterns.',
    built: ['Machine Learning', 'K-Means clustering'],
  },
  {
    id: 'p5',
    title: ['Water', 'Filtration', 'System'],
    kind: 'Engineering concept',
    line: 'Three-layer water filtration concept.',
    more: 'Designed to explore practical water purification solutions.',
    built: [],
  },
  {
    id: 'p6',
    title: ['Water', 'Leakage', 'Detection'],
    kind: 'Experimental concept',
    line: 'Experimental X-ray-inspired water leakage detection concept.',
    more: 'An experimental concept exploring an X-ray-inspired approach to identifying water leakage.',
    built: [],
  },
]

export const experience = { role: 'AI Architect Intern', company: 'AIC RAISE' }

export const achievements = [
  { mark: '1st', place: 'Special Prize (1st Place)', event: 'Rathinam University Hackathon' },
  { mark: '2nd', place: '2nd Place', event: 'Website Design Competition' },
  { mark: null, place: 'Completed', event: 'AWS Cloud Quest', lines: ['AWS Cloud', 'Quest'] },
  { mark: null, place: 'Completed', event: 'Think Program', lines: ['Think', 'Program'] },
]

// `rows` is how each group breaks into full-width lines on a wide screen
export const skills = [
  {
    group: 'AI & Machine Learning',
    rows: [
      ['Python', 'Machine Learning'],
      ['Scikit-learn', 'Pandas'],
    ],
  },
  {
    group: 'Agentic AI',
    rows: [
      ['AI Agents', 'LLM Concepts'],
      ['Ollama', 'LiveKit'],
    ],
  },
  { group: 'Cloud', rows: [['AWS Fundamentals'], ['Azure Fundamentals']] },
  {
    group: 'Development',
    rows: [
      ['JavaScript', 'HTML'],
      ['CSS', 'Java'],
    ],
  },
]
