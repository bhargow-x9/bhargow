/* ------------------------------------------------------------------
   YOUR DETAILS. Fill these in; anything left empty stays hidden.
   Sections that would otherwise need invented facts (testimonials,
   education, certifications) only appear once you add real entries.
------------------------------------------------------------------- */

export const PROFILE = {
  name: 'Bhargow Kumar',
  title: 'Student innovator',
  tagline: 'AI, robotics and ideas that solve real problems.',
  /** Where the contact form sends to. Empty: the form is hidden and Instagram is offered instead.
      Bhargow is a school student: use only a parent-approved address. */
  email: '',
  /** Shown in the contact section. */
  availability: 'Open to collaborations and learning opportunities',
};

export const SOCIALS: { label: string; href: string }[] = [
  { label: 'GitHub', href: 'https://github.com/bhargow-x9' },
  { label: 'Instagram', href: 'https://instagram.com/reskull.io9' },
];

/** e.g. { years: '2024 – 2026', title: 'Class 12, Science', place: 'Your school' } */
export const EDUCATION: { years: string; title: string; place: string }[] = [];

/** e.g. { year: '2026', title: 'Course name', by: 'Who issued it', href: 'link to the certificate' } */
export const CERTIFICATIONS: { year: string; title: string; by: string; href?: string }[] = [];

/**
 * Only real reviews, with the person's permission. e.g.
 * { quote: '…', name: 'Name', role: 'Owner, Business', date: '2027-01-12', rating: 5, photo: '/reviews/name.webp' }
 * rating (1-5) and photo are optional; without a photo the card shows the person's initials.
 */
export type Testimonial = { quote: string; name: string; role: string; date: string; rating?: number; photo?: string };
export const TESTIMONIALS: Testimonial[] = [
  { quote: 'The thought-provoking concept and students dedication towards their project. Water powering and stand alone base could be improved.', name: 'Teacher', role: 'On the aeroponics project', date: '' },
  { quote: 'This technique has the potential to solve the global food crisis while also minimising the area needed for agriculture in a time when agriculture areas are shrinking.', name: 'Teacher', role: 'On the aeroponics project', date: '' },
  { quote: 'Less space and more plants can be grown. A great concept for modern urban farming.', name: 'Land Department manager', role: 'On the aeroponics project', date: '' },
  { quote: 'Very clear explanation of the aeroponic concept. This project is extremely important for the future of agriculture. Good work!', name: 'Professor', role: 'On the aeroponics project', date: '' },
  { quote: 'It\u2019s good for future. The project effectively shows environmental benefits like saving water and space.', name: 'Engineer', role: 'On the aeroponics project', date: '' },
  { quote: 'Technology with agriculture - a perfect combination. The presenter communicated ideas very confidently and clearly.', name: 'Doctor', role: 'On the aeroponics project', date: '' },
];

/* Copied from github.com/bhargow-x9; update by hand when badges or repos change. */
export const GITHUB_BADGES = ['Galaxy Brain', 'Quickdraw', 'Pull Shark x2', 'Pair Extraordinaire', 'YOLO'];
export const GITHUB_REPOS = ['bhargow', 'production-audit', 'smart-aeroponics-system', 'Powertree-1', 'Healthcare-bot', 'MAC-widget-wall-clone'];

/* "Smaller things I made": these fly out of the container at the end of the drive. */
export type SmallProject = { name: string; line: string; href: string };
export const SMALL_PROJECTS: SmallProject[] = [
  { name: 'AI Fundamentals', line: 'IBM SkillsBuild certificate, 2025', href: 'https://bhargow.lovable.app/certificates/ibm-ai-fundamentals.pdf' },
  { name: 'National AI Olympiad', line: 'Participation certificate, 2025', href: 'https://bhargow.lovable.app/certificates/naio-2025-certificate.pdf' },
  { name: 'AeroTower site', line: 'Specs, steps and reviews', href: 'https://aeroponis.lovable.app/' },
  { name: 'AeroTower code', line: 'Research paper, parts list and slides', href: 'https://github.com/bhargow-x9/smart-aeroponics-system' },
  { name: 'GitHub', line: 'What I am building', href: 'https://github.com/bhargow-x9' },
  { name: 'Instagram', line: 'The scrapbook of builds', href: 'https://instagram.com/reskull.io9' },
];

/* The road in the Journey section, in order. 'mark' is painted on the road (keep it short);
   'when' is the full date shown on the card. Education and certifications above join the end of the road. */
export type Milestone = { mark: string; when: string; title: string; text: string; href?: string };
export const JOURNEY: Milestone[] = [
  { mark: '2023', when: '2023', title: 'Green Olympiad', text: 'Certificate of Merit from TERI.' },
  { mark: '2024', when: '2024', title: 'Green Olympiad, again', text: 'A second Certificate of Merit from TERI.' },
  { mark: 'QUIZ', when: '2024', title: 'School quizzes', text: 'Certificates of Merit in the Constitution Quiz and the Artificial Intelligence Quiz at Chinmaya Vidyalaya.' },
  { mark: 'JAN 2025', when: '18 Jan 2025', title: 'Zesco', text: 'A four-wheeled robot car that avoids obstacles with an ultrasonic sensor.' },
  { mark: 'IBM', when: '2025', title: 'AI Fundamentals', text: 'IBM SkillsBuild: machine learning, neural networks, language processing and computer vision.' },
  { mark: 'NAIO', when: '2025', title: 'National AI Olympiad', text: 'Took part in the Foundation category, run by Accenture LearnVantage and TalentSprint.' },
  { mark: 'INSPIRE', when: '2025', title: 'INSPIRE Awardee', text: 'INSPIRE-MANAK (DST and NIF, Government of India), with a Rs 10,000 grant to build a prototype.' },
  { mark: 'NCSC', when: '', title: 'NCSC state-level winner', text: 'Won at the state level and was shortlisted for the national level.' },
  { mark: 'CBSE', when: '', title: 'CBSE Regional Expo', text: 'Took part successfully in the CBSE regional expo.' },
  { mark: 'PREP', when: '', title: 'BoardPrep', text: 'Built and shipped with a team to Chinmaya Vidyalaya, Bokaro, running on an indigenous server.', href: 'https://boardprep.dpdns.org' },
  { mark: 'NOW', when: 'Now', title: 'Building and learning', text: `${PROFILE.availability}.` },
];



export type Project = {
  name: string;
  /** Short subtitle under the big title in the showcase. */
  line: string;
  /** Card border and dot colour. */
  color: string;
  year?: number;
  /** Real numbers only, shown large in the open case. Leave out if there are none. */
  facts?: [string, string][];
  summary: string;
  tech: string[];
  img: { src: string; dark?: string; w: number; h: number; alt: string };
  live?: { label: string; href: string };
  code?: string;
  note?: string;
};

/** In the order they appear. */
export const PROJECTS: Project[] = [
  {
    name: 'AeroTower',
    line: 'Plants grown on mist, not soil',
    color: '#3ddc84',
    facts: [['24\u201336', 'plant slots'], ['15\u201320 L', 'tank']],
    summary: 'An automated aeroponics tower that feeds plant roots with a nutrient-rich mist instead of soil. It mists on a timer and recirculates the water, saving water and space. It is a prototype, being tested for water efficiency and plant response. Sensor-based automation and a mobile app are planned.',
    tech: ['Arduino Uno', 'Timed misting', 'Water recirculation'],
    img: { src: '/img/aerotower-build.webp', w: 1600, h: 1000, alt: 'The AeroTower prototype: four white towers of seedlings on a yellow pipe base' },
    live: { label: 'Visit the site', href: 'https://aeroponis.lovable.app/' },
    code: 'https://github.com/bhargow-x9/smart-aeroponics-system',
  },
  {
    name: 'Hydrosynth',
    line: 'An algae bioreactor',
    color: '#33c6ff',
    summary: 'A low-cost, semi-automated prototype where microalgae, air bubbles and LED light take in carbon dioxide and release oxygen. Made for sustainability awareness in schools, farms and urban spaces.',
    tech: ['Microalgae', 'LED lighting', 'Air bubbling'],
    img: { src: '/img/hydrosynth-reactor.webp', w: 960, h: 600, alt: 'The Hydrosynth algae bioreactor, a lit tank of green microalgae' },
  },
  {
    name: 'Wireless Charging cum Parking',
    line: 'Parking with wireless charging',
    color: '#ffc61a',
    summary: 'A smart parking system with wireless mobile charging built in: vehicles parked in order, phones charged without cables. It was appreciated in the INSPIRE Awards.',
    tech: ['Sensors', 'Wireless power', 'Automation'],
    img: { src: '/img/charge-park-car.webp', w: 900, h: 563, alt: 'A car parked above a glowing wireless charging coil' },
    note: 'Prototype in progress.',
  },
  {
    name: 'Zesco',
    line: 'A robot car that avoids obstacles',
    color: '#ff8a1f',
    year: 2025,
    summary: 'A four-wheeled autonomous vehicle that uses an ultrasonic sensor to avoid obstacles.',
    tech: ['Robotics', 'Ultrasonic sensor'],
    img: { src: '/img/zesco.webp', w: 1600, h: 1004, alt: 'Title card for the Zesco obstacle avoidance vehicle' },
  },
];

/* The 3D keyboard in the Skills section. One key per entry, six to a row, in this order.
   icon: a white SVG in public/keyboard/logos/ named after the key. line: shown when the key is pressed.
   Keycap colours come from the site theme (components/keyboard/scene.ts, PALETTE). */
export type KeySkill = { name: string; label: string; line: string; icon: string; shortcut?: string };
const key = (name: string, label: string, line: string): KeySkill =>
  ({ name, label, line, icon: `/keyboard/logos/${name}.svg` });

export const KEYBOARD: KeySkill[] = [
  key('ai', 'Artificial Intelligence', 'One of my interests, with an IBM SkillsBuild certificate.'),
  key('ml', 'Machine Learning', 'Part of IBM AI Fundamentals.'),
  key('neural', 'Neural Networks', 'Part of IBM AI Fundamentals.'),
  key('vision', 'Computer Vision', 'Part of IBM AI Fundamentals.'),
  key('language', 'Language Processing', 'Part of IBM AI Fundamentals.'),
  key('design', 'Graphic Design', 'Creative design for my ideas and projects.'),
  key('robotics', 'Robotics', 'Zesco, my obstacle-avoiding car.'),
  key('arduino', 'Arduino Uno', 'Runs the AeroTower\u2019s misting.'),
  key('sensor', 'Ultrasonic Sensor', 'How Zesco sees what is in front of it.'),
  key('wireless', 'Wireless Power', 'Charging in the smart parking system.'),
  key('aeroponics', 'Aeroponics', 'Growing on mist in the AeroTower.'),
  key('algae', 'Algae Bioreactor', 'Carbon capture in Hydrosynth.'),
];

export const SERVICES: { name: string; detail: string }[] = [
  { name: 'AI and machine learning', detail: 'Learning how machines see, read and decide, and where that helps people.' },
  { name: 'Robotics and electronics', detail: 'Boards, sensors and motors put together into things that move and react.' },
  { name: 'Sustainable tech', detail: 'Ideas that save water and space, or clean the air: aeroponics and algae.' },
  { name: 'Problem solving', detail: 'Starting from a real problem, testing an idea by hand and improving it.' },
  { name: 'Graphic design', detail: 'Making a project clear and good to look at, so people understand it.' },
];

export const NAV = [
  { label: 'Work', href: '#work' },
  { label: 'About', href: '#about' },
  { label: 'Skills', href: '#skills' },
  { label: 'Interests', href: '#services' },
  { label: 'Journey', href: '#journey' },
  { label: 'Contact', href: '#contact' },
];
