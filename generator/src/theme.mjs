// Shared visual system. Every card pulls colours and sizes from here so the
// profile reads as one piece.

export const W = 846; // GitHub profile README content width at desktop sizes

export const C = {
  bg: '#fffdfb',
  surface: '#fbf7f4',
  border: '#e6dcda',
  hairline: '#e6dcda',
  dotgrid: '#eae0dc',
  text: '#281d1d',
  muted: '#706463',
  faint: '#9b8582',
  off: '#e9dfdc',
  accent: '#ac1c2c',
  primary: '#ac1c2c',
  onPrimary: '#fffdfb',
  onPrimaryMuted: '#fbe8e6',
  rose: '#fbe8e6',
  activity: ['#e4b3b5', '#d87e84', '#c44b56', '#ac1c2c'],
  languages: ['#ac1c2c', '#d46870', '#e8a5a3', '#986567', '#d9ceca'],
  coffee: ['#f2b7b6', '#811825', '#d46870'],
  ink: '#070a08', // "black" lit pixel (creeper face, ghost pupils)
  white: '#eef6ef',
  // Creeper greens, dark to light
  g: ['#0f3d18', '#1a6b28', '#2a9a37', '#45c247', '#7fe060', '#c4f5a3'],
  // Mid-tones that stay readable on both GitHub light and dark backgrounds
  midText: '#8b949e',
  midAccent: '#3fae4a',
};

export const DARK = {
  ...C,
  bg: '#1a1718',
  surface: '#241e20',
  border: '#403235',
  hairline: '#403235',
  text: '#f8eee7',
  muted: '#c6b4b0',
  faint: '#a78c8d',
  off: '#403236',
  accent: '#f18b90',
  primary: '#ae263c',
  onPrimary: '#fff4ed',
  onPrimaryMuted: '#ffe0d8',
  rose: '#38272b',
  activity: ['#824650', '#bf5a66', '#ec858a', '#ffe0d1'],
  languages: ['#d65b6a', '#f08f90', '#edd0c0', '#a57d87', '#695859'],
  coffee: ['#f2a6a0', '#801d30', '#d96770'],
};

export const EASE = 'cubic-bezier(.16,1,.3,1)';

// Colour keys usable in LED matrix frames
export const LED = {
  a: C.g[1],
  b: C.g[2],
  c: C.g[3],
  d: C.g[4],
  e: C.g[5],
  w: C.white,
  k: C.ink,
};
