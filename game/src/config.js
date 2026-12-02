// Sunroot Garden — tuning and content tables: every crop, season and number
// the world runs on lives here, so balancing is one file to edit.

// Logical canvas size. The page scales it to fit the window.
export const VIEW_W = 1280;
export const VIEW_H = 720;

// The garden beds: 6 columns x 3 rows of plots.
export const COLS = 6;
export const ROWS = 3;
export const PLOT_W = 150;
export const PLOT_H = 104;
export const GRID_X = 100;
export const GRID_Y = 150;
export const PLOT_GAP = 16;

// One in-game day, in seconds, and days per season.
export const DAY_SECONDS = 50;
export const DAYS_PER_SEASON = 4;
export const MAX_HEARTS = 3;

// Water: the can holds 100; one watering costs 10; the tank trickles back.
export const TANK_MAX = 100;
export const WATER_COST = 10;
export const TANK_TRICKLE_PER_SEC = 1.5;
export const WELL_REFILL = 100;
export const WELL_COOLDOWN_SEC = 4;

// A ripe crop left unpicked rots after this long and costs a heart.
export const RIPE_ROT_SECONDS = 22;
// A pest left on a crop eats it after this long and costs a heart.
export const PEST_EAT_SECONDS = 9;
// Harvests chained inside this window raise the combo.
export const COMBO_WINDOW_SEC = 4;

// Crops: each pays off on its own schedule. points = waterings to ripen.
// stages: 0 seed, 1 sprout, 2 growing, 3 ripe. featured = the season that
// doubles its harvest value, so the season's calendar is a real choice.
export const CROPS = {
  sunberry: {
    key: 'sunberry', name: 'Sunberry', points: 2, value: 40, seeds: 5,
    color: '#ff5d5d', leaf: '#3f9e4d', desc: 'Fast · 2 waterings',
  },
  moonmelon: {
    key: 'moonmelon', name: 'Moonmelon', points: 4, value: 120, seeds: 3,
    color: '#7ec8ff', leaf: '#2f7d5b', desc: 'Steady · 4 waterings',
  },
  goldpumpkin: {
    key: 'goldpumpkin', name: 'Goldpumpkin', points: 6, value: 300, seeds: 2,
    color: '#ffb52e', leaf: '#4a7d2f', desc: 'Slow · 6 waterings',
  },
};
export const CROP_ORDER = ['sunberry', 'moonmelon', 'goldpumpkin'];

export const SEASONS = [
  { key: 'spring', name: 'Spring', featured: 'sunberry', sky: '#bfe8c9', ground: '#7fae62' },
  { key: 'summer', name: 'Summer', featured: 'moonmelon', sky: '#ffe9a8', ground: '#8fae4e' },
  { key: 'autumn', name: 'Autumn', featured: 'goldpumpkin', sky: '#ffd2a0', ground: '#a8874e' },
  { key: 'winter', name: 'Winter', featured: 'goldpumpkin', sky: '#dfe9f5', ground: '#9db3a4' },
];

export const SEASON_NAMES = SEASONS.map((s) => s.name);

// First pest after this many seconds of a day, then roughly every interval.
export const PEST_FIRST_SEC = 14;
export const PEST_INTERVAL_SEC = 16;
// First weed after this many seconds, then roughly every interval.
export const WEED_FIRST_SEC = 20;
export const WEED_INTERVAL_SEC = 22;
// Chance a pulled weed drops a bonus seed.
export const WEED_SEED_CHANCE = 0.45;

// Points for the small jobs, before any combo multiplier.
export const PEST_SQUASH_POINTS = 15;
export const WEED_PULL_POINTS = 5;
// Every 10 harvests earns a bonus heart (up to the max).
export const HEART_EVERY_HARVESTS = 10;
