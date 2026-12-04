// Astral Survey: every number that tunes the game lives here, so the world, the renderer and
// the screenshot autopilot all read the same truth.
export const STEP = 1 / 60;
export const BEST_KEY = 'astral-survey-best';

// The star system the ship explores: one screen never shows it all, so the minimap matters.
export const WORLD = { width: 3600, height: 2600 };

// Ship handling: strong enough to cross the system, light enough that stopping takes planning.
export const SHIP = {
  radius: 14,
  accel: 150,
  turn: 3.4,
  maxSpeed: 270,
  drag: 0.35,
  brake: 220,
  fuelMax: 100,
  fuelBurn: 1.5,
  hullMax: 100,
  asteroidDamage: 18,
};

// The scan answers from a distance; the survey needs a slow, close pass.
export const SCAN_RANGE = 340;
export const SURVEY_RANGE = 44;
export const SURVEY_SPEED = 70;
export const SURVEY_SECONDS = 1.2;

// Fuel canisters drifting in the dark: the only fuel away from Meridian Station.
export const CANISTER_FUEL = 50;

export const STATION = { x: 1800, y: 1300, radius: 46 };

// Six worlds, each with its own look, resource and story. None of them is a place from another game.
export const PLANETS = [
  { id: 'thalassa', name: 'Thalassa', kind: 'ocean', x: 700, y: 500, radius: 92, color: '#2f7fd0', dark: '#123a6b', resource: 'ice', amount: 40, blurb: 'endless oceans under thin cloud' },
  { id: 'cinder', name: 'Cinder', kind: 'volcanic', x: 2900, y: 600, radius: 70, color: '#e05a2a', dark: '#5e1f08', resource: 'ore', amount: 50, blurb: 'lava rivers between black basalt' },
  { id: 'verdant', name: 'Verdant', kind: 'garden', x: 600, y: 2000, radius: 86, color: '#4da34d', dark: '#1d4a22', resource: 'data', amount: 30, blurb: 'forests that sing in radio' },
  { id: 'frostbite', name: 'Frostbite', kind: 'ice', x: 3000, y: 2000, radius: 64, color: '#bfe3f2', dark: '#5d8ba3', resource: 'ice', amount: 50, blurb: 'glaciers over a buried sea' },
  { id: 'aurum', name: 'Aurum', kind: 'mineral', x: 1800, y: 350, radius: 76, color: '#d9a93b', dark: '#6b4d10', resource: 'ore', amount: 60, blurb: 'golden veins in open canyons' },
  { id: 'hollow', name: 'The Hollow', kind: 'anomaly', x: 1800, y: 2250, radius: 56, color: '#9a6fd0', dark: '#3d2360', resource: 'data', amount: 50, blurb: 'a derelict ring, still broadcasting' },
];

export const CANISTERS = [
  { x: 1200, y: 900 },
  { x: 2400, y: 900 },
  { x: 1200, y: 1750 },
  { x: 2400, y: 1750 },
  { x: 900, y: 1300 },
  { x: 2700, y: 1300 },
];

export const ASTEROID_COUNT = 26;

// Where the HUD's clickable SCAN button sits, in screen pixels from the bottom-right corner.
export const SCAN_BUTTON = { width: 132, height: 44, marginRight: 228, marginBottom: 16 };
