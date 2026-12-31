// Everything you'd want to change lives here.

export const USER = 'ShreeyashPatil2708';

export const PROFILE = {
  name: 'Shreeyash Patil',
  tagline: 'Cloud and SRE · AWS, Terraform, CI/CD · final-year CE student at PCCOE Pune',
  location: 'Pune, India',
  website: 'https://portfolio.patilshreeyash2708.workers.dev',
};

// The four repos shown in the projects row, in order.
export const PINNED_PROJECTS = ['kestrel', 'slo-tracker', 'Intently', 'resume-tailor'];

// Pune. Used for the window and for the clock on the wall.
export const CITY = {
  name: 'Pune',
  latitude: 18.5204,
  longitude: 73.8567,
  timezone: 'Asia/Kolkata',
};

export const CAT_NAME = 'Oreo';

// How many commits scroll past on the monitor.
export const COMMIT_COUNT = 12;

export const COLORS = {
  bg: '#0d1117',
  panel: '#161b22',
  panelEdge: '#30363d',
  wall: '#1c2333',
  wallStripe: '#222a3d',
  floor: '#2a2118',
  desk: '#8b5a2b',
  deskDark: '#6b4420',
  text: '#e6edf3',
  dim: '#8b949e',
  accent: '#3fb950',
  screen: '#0a1a12',
  screenText: '#5ce08a',
};

// GitHub's own language colours, for the book spines and the project cards.
export const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Go: '#00ADD8',
  'Go Template': '#00ADD8',
  Shell: '#89e051',
  HTML: '#e34c26',
  CSS: '#563d7c',
  Astro: '#ff5a03',
  Java: '#b07219',
  'C++': '#f34b7d',
  C: '#555555',
  Rust: '#dea584',
  Ruby: '#701516',
  Dockerfile: '#384d54',
  HCL: '#844FBA',
};

export function languageColor(name) {
  return LANGUAGE_COLORS[name] || '#8b949e';
}
