export const PIT_BANDS_OLD = [
  { min: 0, max: 300000, rate: 0.07 },
  { min: 300000, max: 600000, rate: 0.11 },
  { min: 600000, max: 1100000, rate: 0.15 },
  { min: 1100000, max: 1600000, rate: 0.19 },
  { min: 1600000, max: 3200000, rate: 0.21 },
  { min: 3200000, max: Infinity, rate: 0.24 },
];

export const PIT_BANDS_NEW = [
  { min: 0, max: 800000, rate: 0.0 },
  { min: 800000, max: 2800000, rate: 0.15 },
  { min: 2800000, max: 4800000, rate: 0.18 },
  { min: 4800000, max: 6800000, rate: 0.2 },
  { min: 6800000, max: 50000000, rate: 0.23 },
  { min: 50000000, max: Infinity, rate: 0.25 },
];
