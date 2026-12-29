/** Shared with the calculator forms and the worked examples on each page. */
export const gravelExample = {
  primary: 12,
  secondary: 10,
  depthInches: 2,
  allowancePercent: 10,
  presetId: "pea-gravel",
} as const;

export const mulchExample = {
  primary: 9,
  secondary: 12,
  depthInches: 3,
  allowancePercent: 0,
  presetId: "shredded-hardwood",
} as const;

export const soilExample = {
  primary: 8,
  secondary: 4,
  depthInches: 12,
  allowancePercent: 10,
  presetId: "screened-topsoil",
} as const;

export const sodExample = {
  primary: 30,
  secondary: 15,
  allowancePercent: 5,
  sqFtPerPallet: 450,
  sqFtPerPiece: 10,
} as const;

/** Square-foot total used by the pallet coverage page. */
export const sodPalletExample = {
  areaSqFt: 1000,
  allowancePercent: 5,
  sqFtPerPallet: 450,
  sqFtPerPiece: 10,
} as const;

/** Bag stack used by the mulch bags converter. The area fields are the bed-area mode. */
export const mulchBagExample = {
  bags: 100,
  bagCubicFeet: 2,
  yards: 1,
  areaSqFt: 108,
  depthInches: 3,
  allowancePercent: 0,
} as const;

/** One short ton of crushed stone, used by the ton-coverage page. */
export const gravelTonExample = {
  tons: 1,
  depthInches: 3,
  presetId: "crushed-stone",
  pathWidthFeet: 10,
} as const;

/** One cubic yard of damp hardwood bark, used by the mulch-weight page. */
export const mulchWeightExample = {
  yards: 1,
  bags: 14,
  bagCubicFeet: 2,
  presetId: "hardwood-bark",
  moisture: "damp",
} as const;

/** One 450 square foot pallet at the typical fresh rate, used by the sod-weight page. */
export const sodWeightExample = {
  areaSqFt: 450,
  rolls: 45,
  pallets: 1,
  sqFtPerPallet: 450,
  sqFtPerPiece: 10,
  presetId: "typical",
} as const;

/** One cubic yard of dry crushed stone, used by the yard-to-ton page. */
export const gravelYardExample = {
  yards: 1,
  tons: 1.42,
  presetId: "crushed-stone",
} as const;
