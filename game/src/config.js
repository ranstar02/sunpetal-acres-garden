// Sunpetal Acres — every tuning number, crop, season and colour in one place.
// The garden is a fixed 1280x800 logical area; the renderer scales it to the window.

export const FIELD = { width: 1280, height: 800 };

export const ROWS = 4;
export const COLS = 6;
export const PLOT_COUNT = ROWS * COLS;

// Garden bed geometry (logical pixels).
export const GARDEN = { x: 55, y: 132, plotW: 185, plotH: 100, gapX: 12, gapY: 12 };

// Six original crops. growDays = watered days to mature. season = the season
// that pays a +50% sell bonus for this crop. seedCost is the shop price.
export const CROPS = [
  { id: 'sunpetal', name: 'Sunpetal', key: 'Q', growDays: 2, seedCost: 4, sell: 10, season: 'Spring', petal: '#ffd23f', leaf: '#3f9e4d', stem: '#2e7d32', shape: 'flower' },
  { id: 'moonberry', name: 'Moonberry', key: 'W', growDays: 3, seedCost: 6, sell: 16, season: 'Autumn', petal: '#b388ff', leaf: '#4a7c59', stem: '#2e7d32', shape: 'berry' },
  { id: 'embercarrot', name: 'Ember Carrot', key: 'E', growDays: 3, seedCost: 5, sell: 14, season: 'Summer', petal: '#ff7043', leaf: '#66bb6a', stem: '#2e7d32', shape: 'carrot' },
  { id: 'starturnip', name: 'Star Turnip', key: 'R', growDays: 4, seedCost: 7, sell: 20, season: 'Spring', petal: '#fff176', leaf: '#43a047', stem: '#2e7d32', shape: 'turnip' },
  { id: 'cloudmelon', name: 'Cloud Melon', key: 'T', growDays: 5, seedCost: 12, sell: 34, season: 'Summer', petal: '#80d8ff', leaf: '#388e3c', stem: '#2e7d32', shape: 'melon' },
  { id: 'frostpea', name: 'Frost Pea', key: 'Y', growDays: 2, seedCost: 5, sell: 12, season: 'Winter', petal: '#b3e5fc', leaf: '#7cb342', stem: '#2e7d32', shape: 'pea' },
];

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const SEASON_DAYS = 7; // days per season
export const WEATHERS = ['Sunny', 'Cloudy', 'Rain'];

// Tools: 1-4 keys. Each tool does one job when clicked on a plot.
export const TOOLS = [
  { id: 'trowel', name: 'Trowel', key: '1', hint: 'Plant seed' },
  { id: 'water', name: 'Watering Can', key: '2', hint: 'Water soil' },
  { id: 'basket', name: 'Harvest Basket', key: '3', hint: 'Harvest crop' },
  { id: 'shovel', name: 'Shovel', key: '4', hint: 'Clear plot' },
];

export const GOAL_HARVESTS = 40; // harvests to become Master Gardener
export const START_COINS = 60;
export const START_SEEDS = 5; // of each crop

export const PALETTE = {
  sky: '#bfe3ff',
  skyDusk: '#f7c98b',
  grass: '#8bc34a',
  grassDark: '#7cb342',
  soilDry: '#8d6e63',
  soilWet: '#5d4037',
  soilTilled: '#a1887f',
  bedWood: '#6d4c41',
  panel: '#fff8e1',
  panelEdge: '#d7ccc8',
  text: '#3e2723',
  muted: '#795548',
  gold: '#ffb300',
  header: '#4e342e',
  headerText: '#ffecb3',
  button: '#ffb300',
  buttonText: '#3e2723',
  sellButton: '#66bb6a',
  endButton: '#ff8f00',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const BEST_KEY = 'sunpetal-acres.best-harvests';
