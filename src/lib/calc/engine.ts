import {
  SOD_POUNDS_PER_SQ_FT_HEAVY,
  SOD_POUNDS_PER_SQ_FT_LIGHT,
  type BagSpec,
} from "./materials";

export type Shape = "rectangle" | "circle" | "triangle";
export type UnitSystem = "us" | "metric";

/** International foot, exactly. */
export const METERS_PER_FOOT = 0.3048;
/** International inch, exactly. */
export const CENTIMETERS_PER_INCH = 2.54;
/** Avoirdupois pound, exactly, in kilograms. */
export const KILOGRAMS_PER_POUND = 0.45359237;
export const CUBIC_FEET_PER_CUBIC_YARD = 27;
export const POUNDS_PER_SHORT_TON = 2000;
/** Square feet covered by 1 cubic yard spread 1 inch deep: 27 × 12. */
export const SQUARE_FEET_PER_CUBIC_YARD_AT_ONE_INCH = 324;
export const KG_PER_M3_PER_LB_PER_FT3 = KILOGRAMS_PER_POUND / METERS_PER_FOOT ** 3;

const SHAPES: readonly Shape[] = ["rectangle", "circle", "triangle"];
const UNIT_SYSTEMS: readonly UnitSystem[] = ["us", "metric"];

export interface CalcFailure {
  ok: false;
  error: string;
  field?: string;
}

export interface CalcSuccess<T> {
  ok: true;
  value: T;
}

export type Result<T> = CalcSuccess<T> | CalcFailure;

export function fail(error: string, field?: string): CalcFailure {
  return field ? { ok: false, error, field } : { ok: false, error };
}

export function unwrap<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

export interface VolumeInput {
  shape: Shape;
  unitSystem: UnitSystem;
  /** Rectangle length, circle diameter, or triangle base. Feet or meters. */
  primary: number;
  /** Rectangle width or triangle height. Feet or meters. Ignored for a circle. */
  secondary?: number;
  /** Inches in US mode, centimeters in metric mode. */
  depth: number;
  poundsPerCubicFoot: number;
  /** Extra fraction for waste, compaction, or settling. 0.1 means 10 percent. */
  allowance: number;
  bags: readonly BagSpec[];
  pricePerCubicYard?: number;
  pricePerShortTon?: number;
  pricePerBag?: number;
  priceBagId?: string;
}

export interface BagResult {
  id: string;
  label: string;
  exact: number;
  count: number;
}

export interface CostLine {
  id: string;
  text: string;
}

export interface VolumeOrder {
  unitSystem: UnitSystem;
  shape: Shape;
  areaSqFt: number;
  areaSqM: number;
  depthInches: number;
  depthCentimeters: number;
  netCubicFeet: number;
  netCubicYards: number;
  netCubicMeters: number;
  allowance: number;
  orderedCubicFeet: number;
  orderedCubicYards: number;
  orderedCubicMeters: number;
  poundsPerCubicFoot: number;
  kilogramsPerCubicMeter: number;
  tonsPerCubicYard: number;
  orderedPounds: number;
  orderedShortTons: number;
  orderedMetricTonnes: number;
  bags: BagResult[];
  costs: CostLine[];
  steps: string[];
}

export interface VolumeFields {
  unitSystem: string;
  shape: string;
  primary: string;
  secondary: string;
  depth: string;
  density: string;
  densityUnit: "lb-per-cu-ft" | "kg-per-cu-m";
  allowancePercent: string;
  pricePerCubicYard: string;
  pricePerShortTon: string;
  pricePerBag: string;
  priceBagId: string;
  bags: readonly BagSpec[];
}

export interface SodInput {
  shape: Shape;
  unitSystem: UnitSystem;
  primary: number;
  secondary?: number;
  allowance: number;
  sqFtPerPallet: number;
  sqFtPerPiece: number;
  /** Noun used in the working, such as "rolls". */
  pieceName?: string;
  pricePerSqFt?: number;
  pricePerPallet?: number;
}

export interface SodOrder {
  unitSystem: UnitSystem;
  shape: Shape;
  areaSqFt: number;
  areaSqYd: number;
  areaSqM: number;
  allowance: number;
  orderedSqFt: number;
  sqFtPerPallet: number;
  sqFtPerPiece: number;
  pieceName: string;
  exactPallets: number;
  palletsToOrder: number;
  exactPieces: number;
  piecesToOrder: number;
  costs: CostLine[];
  steps: string[];
  partialPalletNote: string | null;
}

export interface SodFields {
  unitSystem: string;
  shape: string;
  primary: string;
  secondary: string;
  allowancePercent: string;
  sqFtPerPallet: string;
  sqFtPerPiece: string;
  pieceName: string;
  pricePerSqFt: string;
  pricePerPallet: string;
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(value);
}

export function formatUsd(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Whole bags, pallets, or rolls. Values that are already integers stay put. */
export function orderCount(exact: number): number {
  if (!Number.isFinite(exact) || exact <= 0) return 0;
  const scaled = Math.round(exact * 1_000_000) / 1_000_000;
  if (scaled <= 0) return 0;
  return Math.ceil(scaled - 1e-9);
}

export function parseDecimal(raw: string): number | null {
  const trimmed = raw.trim().replace(/,/g, "");
  if (trimmed === "") return null;
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) ? value : null;
}

export function formatFieldNumber(value: number): string {
  const rounded = Math.round((value + Number.EPSILON) * 10_000) / 10_000;
  return String(rounded);
}

export function tonsPerCubicYard(poundsPerCubicFoot: number): number {
  return (poundsPerCubicFoot * CUBIC_FEET_PER_CUBIC_YARD) / POUNDS_PER_SHORT_TON;
}

export function kilogramsPerCubicMeter(poundsPerCubicFoot: number): number {
  return poundsPerCubicFoot * KG_PER_M3_PER_LB_PER_FT3;
}

export function convertLength(value: number, from: UnitSystem, to: UnitSystem): number {
  if (from === to) return value;
  return from === "us" ? value * METERS_PER_FOOT : value / METERS_PER_FOOT;
}

export function convertDepth(value: number, from: UnitSystem, to: UnitSystem): number {
  if (from === to) return value;
  return from === "us" ? value * CENTIMETERS_PER_INCH : value / CENTIMETERS_PER_INCH;
}

export function densityToDisplay(poundsPerCubicFoot: number, unitSystem: UnitSystem): number {
  return unitSystem === "us"
    ? poundsPerCubicFoot
    : kilogramsPerCubicMeter(poundsPerCubicFoot);
}

export function densityFromDisplay(value: number, unitSystem: UnitSystem): number {
  return unitSystem === "us" ? value : value / KG_PER_M3_PER_LB_PER_FT3;
}

export function sqFtPerCubicYard(depthInches: number): number {
  if (!Number.isFinite(depthInches) || depthInches <= 0) {
    throw new Error("Depth must be a positive number of inches.");
  }
  return SQUARE_FEET_PER_CUBIC_YARD_AT_ONE_INCH / depthInches;
}

export function cubicYardsForArea(
  squareFeet: number,
  depthInches: number,
  allowance = 0,
): number {
  const net = (squareFeet * (depthInches / 12)) / CUBIC_FEET_PER_CUBIC_YARD;
  return net * (1 + allowance);
}

/** Cubic yards in a given number of short tons at a loose density. */
export function cubicYardsFromShortTons(shortTons: number, poundsPerCubicFoot: number): number {
  return (shortTons * POUNDS_PER_SHORT_TON) / (poundsPerCubicFoot * CUBIC_FEET_PER_CUBIC_YARD);
}

/** Square feet one quantity of short tons covers at a depth, before any allowance. */
export function squareFeetFromShortTons(
  shortTons: number,
  poundsPerCubicFoot: number,
  depthInches: number,
): number {
  return cubicYardsFromShortTons(shortTons, poundsPerCubicFoot) * sqFtPerCubicYard(depthInches);
}

export function poundsPerCubicYard(poundsPerCubicFoot: number): number {
  return poundsPerCubicFoot * CUBIC_FEET_PER_CUBIC_YARD;
}

/** Cubic yards in a stack of equal volume bags. Yards = bags × cubic feet per bag ÷ 27. */
export function bagsToCubicYards(bags: number, cubicFeetPerBag: number): number {
  return (bags * cubicFeetPerBag) / CUBIC_FEET_PER_CUBIC_YARD;
}

/** Exact bag count for a volume. Whole bags to buy are `orderCount` of this value. */
export function cubicYardsToExactBags(cubicYards: number, cubicFeetPerBag: number): number {
  return (cubicYards * CUBIC_FEET_PER_CUBIC_YARD) / cubicFeetPerBag;
}

export function summarizeVolume(order: VolumeOrder, materialName: string): string {
  const name = materialName.charAt(0).toLowerCase() + materialName.slice(1);
  if (order.unitSystem === "metric") {
    return `About ${formatNumber(order.orderedCubicMeters, 2)} cubic meters of ${name}: ${formatNumber(order.orderedCubicYards, 2)} cubic yards, or ${formatNumber(order.orderedShortTons, 2)} short tons.`;
  }
  return `About ${formatNumber(order.orderedCubicYards, 2)} cubic yards of ${name}: ${formatNumber(order.orderedCubicFeet, 2)} cubic feet, or ${formatNumber(order.orderedShortTons, 2)} short tons.`;
}

export function allowanceNote(order: VolumeOrder): string {
  if (order.allowance === 0) return "No waste or compaction allowance is included.";
  const percent = formatNumber(order.allowance * 100, 2);
  return `Before the ${percent}% allowance: ${formatNumber(order.netCubicYards, 2)} cubic yards (${formatNumber(order.netCubicFeet, 2)} cubic feet).`;
}

export function sodMeasureNote(order: SodOrder): string {
  const measured = `${formatNumber(order.areaSqFt, 1)} sq ft (${formatNumber(order.areaSqYd, 2)} sq yd, ${formatNumber(order.areaSqM, 2)} sq m)`;
  if (order.allowance === 0) return `Measured area: ${measured}. No waste allowance is included.`;
  return `Measured area before the ${formatNumber(order.allowance * 100, 2)}% allowance: ${measured}.`;
}

export function summarizeSod(order: SodOrder): string {
  const area = formatNumber(order.orderedSqFt, 1);
  const exactLabel = formatNumber(order.exactPallets, 2);
  const palletWord = noun(Number(exactLabel), "pallet", "pallets");
  const pieceSingular = order.pieceName.endsWith("s") ? order.pieceName.slice(0, -1) : order.pieceName;
  const pieceLabel = `${formatNumber(order.piecesToOrder, 0)} ${noun(order.piecesToOrder, pieceSingular, order.pieceName)}`;
  const palletSize = formatNumber(order.sqFtPerPallet, 0);
  const pieceSize = formatNumber(order.sqFtPerPiece, 2);
  const counts = `That is ${exactLabel} ${palletWord} at ${palletSize} sq ft (${formatNumber(order.palletsToOrder, 0)} to order) and ${pieceLabel} at ${pieceSize} sq ft.`;
  if (order.allowance === 0) return `About ${area} square feet of sod. ${counts}`;
  const percent = formatNumber(order.allowance * 100, 2);
  return `About ${area} square feet of sod with a ${percent}% allowance. ${counts}`;
}

function isShape(value: string): value is Shape {
  return SHAPES.includes(value as Shape);
}

function isUnitSystem(value: string): value is UnitSystem {
  return UNIT_SYSTEMS.includes(value as UnitSystem);
}

function requirePositive(value: number, label: string, field: string): CalcFailure | null {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fail(`Enter a number for ${label}.`, field);
  }
  if (value <= 0) return fail(`Enter ${indefiniteArticle(label)} ${label} greater than zero.`, field);
  return null;
}

function optionalPrice(
  value: number | undefined,
  label: string,
  field: string,
): CalcFailure | null {
  if (value === undefined) return null;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fail(`Enter a number for ${label}, or leave it blank.`, field);
  }
  if (value < 0) return fail(`Enter a ${label} of zero or more, or leave it blank.`, field);
  return null;
}

function parseOptionalPrice(raw: string, label: string, field: string): Result<number | undefined> {
  if (raw.trim() === "") return { ok: true, value: undefined };
  const value = parseDecimal(raw);
  if (value === null) return fail(`Enter a number for ${label}, or leave it blank.`, field);
  if (value < 0) return fail(`Enter a ${label} of zero or more, or leave it blank.`, field);
  return { ok: true, value };
}

function feetFactor(unitSystem: UnitSystem): number {
  return unitSystem === "us" ? 1 : 1 / METERS_PER_FOOT;
}

function areaSquareFeet(
  shape: Shape,
  primaryFt: number,
  secondaryFt: number,
): number {
  if (shape === "circle") return Math.PI * (primaryFt / 2) ** 2;
  if (shape === "triangle") return 0.5 * primaryFt * secondaryFt;
  return primaryFt * secondaryFt;
}

function formatPounds(value: number): string {
  const nearest = Math.round(value);
  if (Math.abs(value - nearest) < 0.05) return formatNumber(nearest, 0);
  return formatNumber(value, 1);
}

function noun(count: number, singular: string, pluralWord: string): string {
  return Math.abs(count - 1) < 0.001 ? singular : pluralWord;
}

function indefiniteArticle(label: string): string {
  return /^[aeiou]/i.test(label.trim()) ? "an" : "a";
}

function bagSentence(
  label: string,
  exact: number,
  count: number,
  dividend: string,
  divisor: string,
): string {
  const word = noun(count, "bag", "bags");
  if (Math.abs(exact - count) < 0.001) {
    return `${label}: ${dividend} ÷ ${divisor} = ${formatNumber(count, 0)} ${word}.`;
  }
  return `${label}: ${dividend} ÷ ${divisor} = ${formatNumber(exact, 2)}, so order ${formatNumber(count, 0)} ${word}.`;
}

export function calculateVolumeOrder(input: VolumeInput): Result<VolumeOrder> {
  if (!isShape(input.shape)) return fail("Choose a rectangle, circle, or triangle.", "shape");
  if (!isUnitSystem(input.unitSystem)) return fail("Choose US customary or metric.", "unit");

  const primaryLabel =
    input.shape === "circle" ? "diameter" : input.shape === "triangle" ? "base" : "length";
  const secondaryLabel = input.shape === "triangle" ? "height" : "width";
  const primaryError = requirePositive(input.primary, primaryLabel, "primary");
  if (primaryError) return primaryError;
  if (input.shape !== "circle") {
    const secondaryError = requirePositive(input.secondary ?? Number.NaN, secondaryLabel, "secondary");
    if (secondaryError) return secondaryError;
  }
  const depthError = requirePositive(input.depth, "depth", "depth");
  if (depthError) return depthError;
  const densityError = requirePositive(input.poundsPerCubicFoot, "density", "density");
  if (densityError) return densityError;
  if (!Number.isFinite(input.allowance) || input.allowance < 0 || input.allowance > 1) {
    return fail("Enter an allowance from 0 to 100 percent.", "allowance");
  }
  for (const price of [
    optionalPrice(input.pricePerCubicYard, "price per cubic yard", "pricePerCubicYard"),
    optionalPrice(input.pricePerShortTon, "price per short ton", "pricePerShortTon"),
    optionalPrice(input.pricePerBag, "price per bag", "pricePerBag"),
  ]) {
    if (price) return price;
  }

  const factor = feetFactor(input.unitSystem);
  const primaryFt = input.primary * factor;
  const secondaryFt = (input.secondary ?? 0) * factor;
  const areaSqFt = areaSquareFeet(input.shape, primaryFt, secondaryFt);
  const depthFeet =
    input.unitSystem === "us" ? input.depth / 12 : input.depth / 100 / METERS_PER_FOOT;
  const netCubicFeet = areaSqFt * depthFeet;
  const orderedCubicFeet = netCubicFeet * (1 + input.allowance);
  const kilograms = kilogramsPerCubicMeter(input.poundsPerCubicFoot);
  const orderedPounds = orderedCubicFeet * input.poundsPerCubicFoot;
  const orderedShortTons = orderedPounds / POUNDS_PER_SHORT_TON;
  const orderedMetricTonnes = (orderedPounds * KILOGRAMS_PER_POUND) / 1000;
  const netCubicYards = netCubicFeet / CUBIC_FEET_PER_CUBIC_YARD;
  const orderedCubicYards = orderedCubicFeet / CUBIC_FEET_PER_CUBIC_YARD;
  const cubicMetersPerCubicFoot = METERS_PER_FOOT ** 3;
  const netCubicMeters = netCubicFeet * cubicMetersPerCubicFoot;
  const orderedCubicMeters = orderedCubicFeet * cubicMetersPerCubicFoot;
  const areaSqM = areaSqFt * METERS_PER_FOOT ** 2;
  const depthInches = input.unitSystem === "us" ? input.depth : input.depth / CENTIMETERS_PER_INCH;

  if (
    ![areaSqFt, netCubicFeet, orderedCubicFeet, orderedShortTons, orderedCubicMeters].every(
      Number.isFinite,
    )
  ) {
    return fail("That area is too large to calculate.", "primary");
  }

  const bags: BagResult[] = [];
  for (const bag of input.bags) {
    let exact: number;
    if (bag.cubicFeet !== undefined && bag.cubicFeet > 0) {
      exact = orderedCubicFeet / bag.cubicFeet;
    } else if (bag.pounds !== undefined && bag.pounds > 0) {
      exact = orderedPounds / bag.pounds;
    } else {
      return fail(`The ${bag.label} size needs to be greater than zero.`, "pricePerBag");
    }
    bags.push({ id: bag.id, label: bag.label, exact, count: orderCount(exact) });
  }

  const lengthUnit = input.unitSystem === "us" ? "ft" : "m";
  const primaryText = formatNumber(input.primary, 4);
  const secondaryText = formatNumber(input.secondary ?? 0, 4);
  const steps: string[] = [];
  if (input.shape === "circle") {
    const areaNative = input.unitSystem === "us" ? areaSqFt : areaSqM;
    const areaLabel = input.unitSystem === "us" ? "sq ft" : "sq m";
    steps.push(
      `Area = π × (${primaryText} ${lengthUnit} ÷ 2)² = ${formatNumber(areaNative, 2)} ${areaLabel}.`,
    );
  } else if (input.shape === "triangle") {
    const areaNative = input.unitSystem === "us" ? areaSqFt : areaSqM;
    const areaLabel = input.unitSystem === "us" ? "sq ft" : "sq m";
    steps.push(
      `Area = 1/2 × ${primaryText} ${lengthUnit} × ${secondaryText} ${lengthUnit} = ${formatNumber(areaNative, 2)} ${areaLabel}.`,
    );
  } else {
    const areaNative = input.unitSystem === "us" ? areaSqFt : areaSqM;
    const areaLabel = input.unitSystem === "us" ? "sq ft" : "sq m";
    steps.push(
      `Area = ${primaryText} ${lengthUnit} × ${secondaryText} ${lengthUnit} = ${formatNumber(areaNative, 2)} ${areaLabel}.`,
    );
  }

  if (input.unitSystem === "us") {
    steps.push(`Depth = ${formatNumber(input.depth, 4)} in ÷ 12 = ${formatNumber(depthFeet, 4)} ft.`);
    steps.push(
      `Net volume = ${formatNumber(areaSqFt, 2)} sq ft × (${formatNumber(input.depth, 4)} ÷ 12) ft = ${formatNumber(netCubicFeet, 2)} cu ft (${formatNumber(netCubicYards, 2)} cu yd).`,
    );
  } else {
    steps.push(
      `Depth = ${formatNumber(input.depth, 4)} cm ÷ 100 = ${formatNumber(input.depth / 100, 4)} m.`,
    );
    steps.push(
      `Net volume = ${formatNumber(areaSqM, 2)} sq m × (${formatNumber(input.depth, 4)} ÷ 100) m = ${formatNumber(netCubicMeters, 3)} cu m (${formatNumber(netCubicFeet, 2)} cu ft, ${formatNumber(netCubicYards, 2)} cu yd).`,
    );
  }

  const multiplier = formatNumber(1 + input.allowance, 4);
  if (input.allowance === 0) {
    steps.push(
      input.unitSystem === "us"
        ? `Allowance = 0%, so the order volume equals the net volume, ${formatNumber(netCubicFeet, 2)} cu ft (${formatNumber(netCubicYards, 2)} cu yd).`
        : `Allowance = 0%, so the order volume equals the net volume, ${formatNumber(netCubicMeters, 3)} cu m (${formatNumber(orderedCubicYards, 2)} cu yd).`,
    );
  } else if (input.unitSystem === "us") {
    steps.push(
      `Allowance = ${formatNumber(input.allowance * 100, 2)}%, so order volume = ${formatNumber(netCubicFeet, 2)} cu ft × ${multiplier} = ${formatNumber(orderedCubicFeet, 2)} cu ft (${formatNumber(orderedCubicYards, 2)} cu yd).`,
    );
  } else {
    steps.push(
      `Allowance = ${formatNumber(input.allowance * 100, 2)}%, so order volume = ${formatNumber(netCubicMeters, 3)} cu m × ${multiplier} = ${formatNumber(orderedCubicMeters, 3)} cu m (${formatNumber(orderedCubicFeet, 2)} cu ft, ${formatNumber(orderedCubicYards, 2)} cu yd).`,
    );
  }

  steps.push(
    `Density = ${formatNumber(input.poundsPerCubicFoot, 2)} lb/cu ft (${formatNumber(kilograms, 0)} kg/cu m), or ${formatNumber(tonsPerCubicYard(input.poundsPerCubicFoot), 2)} short tons per cubic yard.`,
  );

  steps.push(
    `Weight = ${formatNumber(orderedCubicFeet, 2)} cu ft × ${formatNumber(input.poundsPerCubicFoot, 2)} lb/cu ft ÷ 2,000 = ${formatNumber(orderedShortTons, 2)} short tons (${formatNumber(orderedMetricTonnes, 3)} metric tonnes).`,
  );

  for (const bag of input.bags) {
    const result = bags.find((item) => item.id === bag.id);
    if (!result) continue;
    if (bag.cubicFeet !== undefined && bag.cubicFeet > 0) {
      steps.push(
        bagSentence(
          bag.label,
          result.exact,
          result.count,
          formatNumber(orderedCubicFeet, 2),
          formatNumber(bag.cubicFeet, 2),
        ),
      );
    } else if (bag.pounds !== undefined && bag.pounds > 0) {
      steps.push(
        bagSentence(
          bag.label,
          result.exact,
          result.count,
          `${formatPounds(orderedPounds)} lb`,
          `${formatNumber(bag.pounds, 2)} lb`,
        ),
      );
    }
  }

  if (input.unitSystem === "us") {
    steps.push(`Metric equivalent: ${formatNumber(orderedCubicMeters, 3)} cubic meters.`);
  } else {
    steps.push(
      `US order units: ${formatNumber(orderedCubicYards, 2)} cubic yards and ${formatNumber(orderedCubicFeet, 2)} cubic feet.`,
    );
  }

  const costs: CostLine[] = [];
  if (input.pricePerCubicYard !== undefined) {
    const amount = roundMoney(input.pricePerCubicYard * orderedCubicYards);
    costs.push({
      id: "yard",
      text: `At ${formatUsd(input.pricePerCubicYard)} per cubic yard for ${formatNumber(orderedCubicYards, 2)} cubic yards, the material estimate is ${formatUsd(amount)}.`,
    });
  }
  if (input.pricePerShortTon !== undefined) {
    const amount = roundMoney(input.pricePerShortTon * orderedShortTons);
    costs.push({
      id: "ton",
      text: `At ${formatUsd(input.pricePerShortTon)} per short ton for ${formatNumber(orderedShortTons, 2)} short tons, the material estimate is ${formatUsd(amount)}.`,
    });
  }
  if (input.pricePerBag !== undefined) {
    const priced = bags.find((bag) => bag.id === input.priceBagId);
    if (!priced) return fail("Choose which bag size that price applies to.", "pricePerBag");
    const amount = roundMoney(input.pricePerBag * priced.count);
    costs.push({
      id: "bag",
      text: `At ${formatUsd(input.pricePerBag)} each for ${formatNumber(priced.count, 0)} ${priced.label.toLowerCase()}, the material estimate is ${formatUsd(amount)}.`,
    });
  }
  for (const line of costs) steps.push(line.text);

  return {
    ok: true,
    value: {
      unitSystem: input.unitSystem,
      shape: input.shape,
      areaSqFt,
      areaSqM,
      depthInches,
      depthCentimeters: depthInches * CENTIMETERS_PER_INCH,
      netCubicFeet,
      netCubicYards,
      netCubicMeters,
      allowance: input.allowance,
      orderedCubicFeet,
      orderedCubicYards,
      orderedCubicMeters,
      poundsPerCubicFoot: input.poundsPerCubicFoot,
      kilogramsPerCubicMeter: kilograms,
      tonsPerCubicYard: tonsPerCubicYard(input.poundsPerCubicFoot),
      orderedPounds,
      orderedShortTons,
      orderedMetricTonnes,
      bags,
      costs,
      steps: steps.filter((step) => step.length > 0),
    },
  };
}

export function volumeOrderFromFields(fields: VolumeFields): Result<VolumeOrder> {
  if (!isUnitSystem(fields.unitSystem)) return fail("Choose US customary or metric.", "unit");
  if (!isShape(fields.shape)) return fail("Choose a rectangle, circle, or triangle.", "shape");

  const primary = parseDecimal(fields.primary);
  if (primary === null) {
    const label = fields.shape === "circle" ? "diameter" : fields.shape === "triangle" ? "base" : "length";
    return fail(`Enter a ${label}.`, "primary");
  }
  let secondary: number | undefined;
  if (fields.shape !== "circle") {
    const parsed = parseDecimal(fields.secondary);
    if (parsed === null) {
      return fail(`Enter a ${fields.shape === "triangle" ? "height" : "width"}.`, "secondary");
    }
    secondary = parsed;
  }
  const depth = parseDecimal(fields.depth);
  if (depth === null) return fail("Enter a depth.", "depth");
  const densityShown = parseDecimal(fields.density);
  if (densityShown === null) return fail("Enter a density.", "density");
  const allowancePercent = parseDecimal(fields.allowancePercent);
  if (allowancePercent === null) return fail("Enter an allowance from 0 to 100 percent.", "allowance");

  const yard = parseOptionalPrice(fields.pricePerCubicYard, "price per cubic yard", "pricePerCubicYard");
  if (!yard.ok) return yard;
  const ton = parseOptionalPrice(fields.pricePerShortTon, "price per short ton", "pricePerShortTon");
  if (!ton.ok) return ton;
  const bag = parseOptionalPrice(fields.pricePerBag, "price per bag", "pricePerBag");
  if (!bag.ok) return bag;

  const densitySystem: UnitSystem = fields.densityUnit === "kg-per-cu-m" ? "metric" : "us";
  return calculateVolumeOrder({
    shape: fields.shape,
    unitSystem: fields.unitSystem,
    primary,
    secondary,
    depth,
    poundsPerCubicFoot: densityFromDisplay(densityShown, densitySystem),
    allowance: allowancePercent / 100,
    bags: fields.bags,
    pricePerCubicYard: yard.value,
    pricePerShortTon: ton.value,
    pricePerBag: bag.value,
    priceBagId: fields.priceBagId,
  });
}

function measureArea(
  shape: Shape,
  unitSystem: UnitSystem,
  primary: number,
  secondary: number | undefined,
): Result<{ areaSqFt: number; stepsPrefix: string[] }> {
  const primaryLabel = shape === "circle" ? "diameter" : shape === "triangle" ? "base" : "length";
  const primaryError = requirePositive(primary, primaryLabel, "primary");
  if (primaryError) return primaryError;
  if (shape !== "circle") {
    const secondaryError = requirePositive(
      secondary ?? Number.NaN,
      shape === "triangle" ? "height" : "width",
      "secondary",
    );
    if (secondaryError) return secondaryError;
  }
  const factor = feetFactor(unitSystem);
  const primaryFt = primary * factor;
  const secondaryFt = (secondary ?? 0) * factor;
  const areaSqFt = areaSquareFeet(shape, primaryFt, secondaryFt);
  if (!Number.isFinite(areaSqFt)) return fail("That area is too large to calculate.", "primary");

  const lengthUnit = unitSystem === "us" ? "ft" : "m";
  const areaNative = unitSystem === "us" ? areaSqFt : areaSqFt * METERS_PER_FOOT ** 2;
  const areaLabel = unitSystem === "us" ? "sq ft" : "sq m";
  const primaryText = formatNumber(primary, 4);
  const secondaryText = formatNumber(secondary ?? 0, 4);
  let areaStep: string;
  if (shape === "circle") {
    areaStep = `Area = π × (${primaryText} ${lengthUnit} ÷ 2)² = ${formatNumber(areaNative, 2)} ${areaLabel}.`;
  } else if (shape === "triangle") {
    areaStep = `Area = 1/2 × ${primaryText} ${lengthUnit} × ${secondaryText} ${lengthUnit} = ${formatNumber(areaNative, 2)} ${areaLabel}.`;
  } else {
    areaStep = `Area = ${primaryText} ${lengthUnit} × ${secondaryText} ${lengthUnit} = ${formatNumber(areaNative, 2)} ${areaLabel}.`;
  }
  return { ok: true, value: { areaSqFt, stepsPrefix: [areaStep] } };
}

export function partialPalletNote(exactPallets: number, sqFtPerPallet: number, pieceName: string): string | null {
  const whole = Math.floor(exactPallets + 1e-9);
  const fraction = exactPallets - whole;
  if (fraction < 0.02 || fraction >= 0.5) return null;
  const leftover = fraction * sqFtPerPallet;
  return `The last pallet would be about ${formatNumber(fraction * 100, 0)}% full (${formatNumber(leftover, 1)} sq ft). Ask the farm whether it sells loose ${pieceName} before paying for a whole extra pallet.`;
}

export function calculateSodOrder(input: SodInput): Result<SodOrder> {
  if (!isShape(input.shape)) return fail("Choose a rectangle, circle, or triangle.", "shape");
  if (!isUnitSystem(input.unitSystem)) return fail("Choose US customary or metric.", "unit");
  const measured = measureArea(input.shape, input.unitSystem, input.primary, input.secondary);
  if (!measured.ok) return measured;
  if (!Number.isFinite(input.allowance) || input.allowance < 0 || input.allowance > 1) {
    return fail("Enter an allowance from 0 to 100 percent.", "allowance");
  }
  const palletError = requirePositive(input.sqFtPerPallet, "pallet size", "pallet");
  if (palletError) return palletError;
  const pieceError = requirePositive(input.sqFtPerPiece, "roll size", "piece");
  if (pieceError) return pieceError;
  const areaPrice = optionalPrice(input.pricePerSqFt, "price per square foot", "pricePerSqFt");
  if (areaPrice) return areaPrice;
  const palletPrice = optionalPrice(input.pricePerPallet, "price per pallet", "pricePerPallet");
  if (palletPrice) return palletPrice;

  const pieceName = input.pieceName?.trim() || "pieces";
  return {
    ok: true,
    value: finishSodOrder({
      unitSystem: input.unitSystem,
      shape: input.shape,
      areaSqFt: measured.value.areaSqFt,
      allowance: input.allowance,
      sqFtPerPallet: input.sqFtPerPallet,
      sqFtPerPiece: input.sqFtPerPiece,
      pieceName,
      stepsPrefix: measured.value.stepsPrefix,
      pricePerSqFt: input.pricePerSqFt,
      pricePerPallet: input.pricePerPallet,
    }),
  };
}

export interface AreaSodInput {
  areaSqFt: number;
  allowance: number;
  sqFtPerPallet: number;
  sqFtPerPiece: number;
  pieceName?: string;
}

/** Pallets and rolls from a square-foot total, rather than from length and width. */
export function calculateAreaSodOrder(input: AreaSodInput): Result<SodOrder> {
  const areaError = requirePositive(input.areaSqFt, "area", "area");
  if (areaError) return areaError;
  if (!Number.isFinite(input.allowance) || input.allowance < 0 || input.allowance > 1) {
    return fail("Enter an allowance from 0 to 100 percent.", "allowance");
  }
  const palletError = requirePositive(input.sqFtPerPallet, "pallet size", "pallet");
  if (palletError) return palletError;
  const pieceError = requirePositive(input.sqFtPerPiece, "roll size", "piece");
  if (pieceError) return pieceError;
  if (!Number.isFinite(input.areaSqFt * (1 + input.allowance))) {
    return fail("That area is too large to calculate.", "area");
  }

  return {
    ok: true,
    value: finishSodOrder({
      unitSystem: "us",
      shape: "rectangle",
      areaSqFt: input.areaSqFt,
      allowance: input.allowance,
      sqFtPerPallet: input.sqFtPerPallet,
      sqFtPerPiece: input.sqFtPerPiece,
      pieceName: input.pieceName?.trim() || "rolls",
      stepsPrefix: [`Area = ${formatNumber(input.areaSqFt, 2)} sq ft.`],
    }),
  };
}

function finishSodOrder(args: {
  unitSystem: UnitSystem;
  shape: Shape;
  areaSqFt: number;
  allowance: number;
  sqFtPerPallet: number;
  sqFtPerPiece: number;
  pieceName: string;
  stepsPrefix: string[];
  pricePerSqFt?: number;
  pricePerPallet?: number;
}): SodOrder {
  const {
    pieceName,
    areaSqFt,
    allowance,
    sqFtPerPallet,
    sqFtPerPiece,
    unitSystem,
    shape,
    stepsPrefix,
  } = args;
  const orderedSqFt = areaSqFt * (1 + allowance);
  const exactPallets = orderedSqFt / sqFtPerPallet;
  const exactPieces = orderedSqFt / sqFtPerPiece;
  const palletsToOrder = orderCount(exactPallets);
  const piecesToOrder = orderCount(exactPieces);
  const areaSqYd = areaSqFt / 9;
  const areaSqM = areaSqFt * METERS_PER_FOOT ** 2;

  const steps = [...stepsPrefix];
  if (unitSystem === "metric") {
    steps.push(`That is ${formatNumber(areaSqFt, 1)} sq ft (${formatNumber(areaSqYd, 2)} sq yd). US sod is sold by the square foot.`);
  } else {
    steps.push(`That is ${formatNumber(areaSqYd, 2)} sq yd.`);
  }
  if (allowance === 0) {
    steps.push(`Allowance = 0%, so the order area equals the measured area, ${formatNumber(orderedSqFt, 1)} sq ft.`);
  } else {
    steps.push(
      `Allowance = ${formatNumber(allowance * 100, 2)}%, so the order area = ${formatNumber(areaSqFt, 1)} sq ft × ${formatNumber(1 + allowance, 4)} = ${formatNumber(orderedSqFt, 1)} sq ft.`,
    );
  }
  const palletExact = formatNumber(exactPallets, 2);
  const palletUnit = noun(Number(palletExact), "pallet", "pallets");
  const orderUnit = noun(palletsToOrder, "pallet", "pallets");
  if (Math.abs(exactPallets - palletsToOrder) < 0.001) {
    steps.push(
      `Pallets at ${formatNumber(sqFtPerPallet, 2)} sq ft: ${formatNumber(orderedSqFt, 1)} ÷ ${formatNumber(sqFtPerPallet, 2)} = ${formatNumber(palletsToOrder, 0)} ${orderUnit}.`,
    );
  } else {
    steps.push(
      `Pallets at ${formatNumber(sqFtPerPallet, 2)} sq ft: ${formatNumber(orderedSqFt, 1)} ÷ ${formatNumber(sqFtPerPallet, 2)} = ${palletExact} ${palletUnit}, so order ${formatNumber(palletsToOrder, 0)} ${orderUnit} if the farm sells only whole pallets.`,
    );
  }
  const pieceSingular = pieceName.endsWith("s") ? pieceName.slice(0, -1) : pieceName;
  const pieceTitle = `${pieceName[0]?.toUpperCase() ?? ""}${pieceName.slice(1)}`;
  if (Math.abs(exactPieces - piecesToOrder) < 0.001) {
    steps.push(
      `${pieceTitle} at ${formatNumber(sqFtPerPiece, 2)} sq ft: ${formatNumber(orderedSqFt, 1)} ÷ ${formatNumber(sqFtPerPiece, 2)} = ${formatNumber(piecesToOrder, 0)} ${noun(piecesToOrder, pieceSingular, pieceName)}.`,
    );
  } else {
    steps.push(
      `${pieceTitle} at ${formatNumber(sqFtPerPiece, 2)} sq ft: ${formatNumber(orderedSqFt, 1)} ÷ ${formatNumber(sqFtPerPiece, 2)} = ${formatNumber(exactPieces, 2)}, so order ${formatNumber(piecesToOrder, 0)} ${noun(piecesToOrder, pieceSingular, pieceName)}.`,
    );
  }

  const costs: CostLine[] = [];
  if (args.pricePerSqFt !== undefined) {
    const amount = roundMoney(args.pricePerSqFt * orderedSqFt);
    const text = `At ${formatUsd(args.pricePerSqFt)} per square foot for ${formatNumber(orderedSqFt, 1)} sq ft, the material estimate is ${formatUsd(amount)}.`;
    costs.push({ id: "area", text });
    steps.push(text);
  }
  if (args.pricePerPallet !== undefined) {
    const amount = roundMoney(args.pricePerPallet * palletsToOrder);
    const text = `At ${formatUsd(args.pricePerPallet)} per pallet for ${formatNumber(palletsToOrder, 0)} pallets, the material estimate is ${formatUsd(amount)}.`;
    costs.push({ id: "pallet", text });
    steps.push(text);
  }

  return {
    unitSystem,
    shape,
    areaSqFt,
    areaSqYd,
    areaSqM,
    allowance,
    orderedSqFt,
    sqFtPerPallet,
    sqFtPerPiece,
    pieceName,
    exactPallets,
    palletsToOrder,
    exactPieces,
    piecesToOrder,
    costs,
    steps,
    partialPalletNote: partialPalletNote(exactPallets, sqFtPerPallet, pieceName),
  };
}

export function sodOrderFromFields(fields: SodFields): Result<SodOrder> {
  if (!isUnitSystem(fields.unitSystem)) return fail("Choose US customary or metric.", "unit");
  if (!isShape(fields.shape)) return fail("Choose a rectangle, circle, or triangle.", "shape");
  const primary = parseDecimal(fields.primary);
  if (primary === null) {
    const label = fields.shape === "circle" ? "diameter" : fields.shape === "triangle" ? "base" : "length";
    return fail(`Enter a ${label}.`, "primary");
  }
  let secondary: number | undefined;
  if (fields.shape !== "circle") {
    const parsed = parseDecimal(fields.secondary);
    if (parsed === null) {
      return fail(`Enter a ${fields.shape === "triangle" ? "height" : "width"}.`, "secondary");
    }
    secondary = parsed;
  }
  const allowancePercent = parseDecimal(fields.allowancePercent);
  if (allowancePercent === null) return fail("Enter an allowance from 0 to 100 percent.", "allowance");
  const pallet = parseDecimal(fields.sqFtPerPallet);
  if (pallet === null) return fail("Enter a pallet size.", "pallet");
  const piece = parseDecimal(fields.sqFtPerPiece);
  if (piece === null) return fail("Enter a roll size.", "piece");
  const areaPrice = parseOptionalPrice(fields.pricePerSqFt, "price per square foot", "pricePerSqFt");
  if (!areaPrice.ok) return areaPrice;
  const palletPrice = parseOptionalPrice(fields.pricePerPallet, "price per pallet", "pricePerPallet");
  if (!palletPrice.ok) return palletPrice;

  return calculateSodOrder({
    shape: fields.shape,
    unitSystem: fields.unitSystem,
    primary,
    secondary,
    allowance: allowancePercent / 100,
    sqFtPerPallet: pallet,
    sqFtPerPiece: piece,
    pieceName: fields.pieceName,
    pricePerSqFt: areaPrice.value,
    pricePerPallet: palletPrice.value,
  });
}

export interface AreaSodFields {
  area: string;
  allowancePercent: string;
  sqFtPerPallet: string;
  sqFtPerPiece: string;
  pieceName: string;
}

export function areaSodOrderFromFields(fields: AreaSodFields): Result<SodOrder> {
  const area = parseDecimal(fields.area);
  if (area === null) return fail("Enter an area in square feet.", "area");
  const allowancePercent = parseDecimal(fields.allowancePercent);
  if (allowancePercent === null) return fail("Enter an allowance from 0 to 100 percent.", "allowance");
  const pallet = parseDecimal(fields.sqFtPerPallet);
  if (pallet === null) return fail("Enter a pallet size.", "pallet");
  const piece = parseDecimal(fields.sqFtPerPiece);
  if (piece === null) return fail("Enter a roll size.", "piece");
  return calculateAreaSodOrder({
    areaSqFt: area,
    allowance: allowancePercent / 100,
    sqFtPerPallet: pallet,
    sqFtPerPiece: piece,
    pieceName: fields.pieceName,
  });
}

export type MulchBagMode = "bags-to-yards" | "yards-to-bags" | "area-to-bags";

export interface MulchBagInput {
  mode: MulchBagMode;
  cubicFeetPerBag: number;
  bags?: number;
  cubicYards?: number;
  areaSqFt?: number;
  depthInches?: number;
  /** Extra fraction for waste. Used by the area mode. 0.1 means 10 percent. */
  allowance?: number;
}

export interface MulchBagOrder {
  mode: MulchBagMode;
  cubicFeetPerBag: number;
  cubicFeet: number;
  cubicYards: number;
  exactBags: number;
  bagsToOrder: number;
  areaSqFt: number | null;
  depthInches: number | null;
  allowance: number;
  steps: string[];
}

export interface MulchBagFields {
  mode: string;
  bagSize: string;
  bags: string;
  yards: string;
  area: string;
  depth: string;
  allowancePercent: string;
}

const MULCH_BAG_MODES: readonly MulchBagMode[] = ["bags-to-yards", "yards-to-bags", "area-to-bags"];

function isMulchBagMode(value: string): value is MulchBagMode {
  return MULCH_BAG_MODES.includes(value as MulchBagMode);
}

export function summarizeMulchBags(order: MulchBagOrder): string {
  const yards = formatNumber(order.cubicYards, 2);
  const feet = formatNumber(order.cubicFeet, 2);
  const size = formatNumber(order.cubicFeetPerBag, 2);
  if (order.mode === "bags-to-yards") {
    return `${yards} cubic yards (${feet} cubic feet) from bags of ${size} cubic feet.`;
  }
  const bags = formatNumber(order.bagsToOrder, 0);
  const exact = formatNumber(order.exactBags, 2);
  const bagWord = noun(order.bagsToOrder, "bag", "bags");
  if (order.mode === "yards-to-bags") {
    return `${bags} ${bagWord} of ${size} cubic feet for ${yards} cubic yards (${exact} before rounding up).`;
  }
  return `${bags} ${bagWord} of ${size} cubic feet. The bed is ${yards} cubic yards (${feet} cubic feet), ${exact} bags before rounding up.`;
}

export function calculateMulchBags(input: MulchBagInput): Result<MulchBagOrder> {
  if (!isMulchBagMode(input.mode)) return fail("Choose a conversion.", "mode");
  const bagError = requirePositive(input.cubicFeetPerBag, "bag size", "bagSize");
  if (bagError) return bagError;
  const allowance = input.allowance ?? 0;
  if (!Number.isFinite(allowance) || allowance < 0 || allowance > 1) {
    return fail("Enter an allowance from 0 to 100 percent.", "allowance");
  }

  const bagSize = input.cubicFeetPerBag;
  let cubicYards = 0;
  let areaSqFt: number | null = null;
  let depthInches: number | null = null;
  const steps: string[] = [];

  if (input.mode === "bags-to-yards") {
    if (typeof input.bags !== "number" || !Number.isFinite(input.bags)) {
      return fail("Enter a number of bags.", "bags");
    }
    if (input.bags < 0) return fail("Enter a bag count of zero or more.", "bags");
    const cubicFeet = input.bags * bagSize;
    cubicYards = cubicFeet / CUBIC_FEET_PER_CUBIC_YARD;
    steps.push(
      `Bag volume = ${formatNumber(input.bags, 2)} × ${formatNumber(bagSize, 2)} cu ft = ${formatNumber(cubicFeet, 2)} cu ft.`,
    );
    steps.push(`Cubic yards = ${formatNumber(cubicFeet, 2)} ÷ 27 = ${formatNumber(cubicYards, 2)}.`);
  } else if (input.mode === "yards-to-bags") {
    if (typeof input.cubicYards !== "number" || !Number.isFinite(input.cubicYards)) {
      return fail("Enter cubic yards.", "yards");
    }
    if (input.cubicYards < 0) return fail("Enter cubic yards of zero or more.", "yards");
    cubicYards = input.cubicYards;
    const cubicFeet = cubicYards * CUBIC_FEET_PER_CUBIC_YARD;
    steps.push(
      `Cubic feet = ${formatNumber(cubicYards, 2)} cu yd × 27 = ${formatNumber(cubicFeet, 2)} cu ft.`,
    );
  } else {
    const areaError = requirePositive(input.areaSqFt ?? Number.NaN, "area", "area");
    if (areaError) return areaError;
    const depthError = requirePositive(input.depthInches ?? Number.NaN, "depth", "depth");
    if (depthError) return depthError;
    areaSqFt = input.areaSqFt as number;
    depthInches = input.depthInches as number;
    const netYards = cubicYardsForArea(areaSqFt, depthInches, 0);
    cubicYards = cubicYardsForArea(areaSqFt, depthInches, allowance);
    steps.push(
      `One cubic yard at ${formatNumber(depthInches, 2)} in covers ${formatNumber(sqFtPerCubicYard(depthInches), 2)} sq ft, because 324 ÷ depth = coverage.`,
    );
    steps.push(
      `Net volume = ${formatNumber(areaSqFt, 2)} sq ft × (${formatNumber(depthInches, 2)} ÷ 12) ÷ 27 = ${formatNumber(netYards, 2)} cu yd.`,
    );
    if (allowance === 0) {
      steps.push(`Allowance = 0%, so the order is ${formatNumber(cubicYards, 2)} cu yd.`);
    } else {
      steps.push(
        `Allowance = ${formatNumber(allowance * 100, 2)}%, so order volume = ${formatNumber(netYards, 2)} × ${formatNumber(1 + allowance, 4)} = ${formatNumber(cubicYards, 2)} cu yd.`,
      );
    }
  }

  const cubicFeet = cubicYards * CUBIC_FEET_PER_CUBIC_YARD;
  const exactBags = cubicFeet / bagSize;
  const bagsToOrder = orderCount(exactBags);
  if (![cubicFeet, cubicYards, exactBags].every(Number.isFinite)) {
    return fail("That quantity is too large to calculate.", "bags");
  }

  if (input.mode === "bags-to-yards") {
    steps.push("The yard figure converts the bags you already counted. It does not round the stack.");
  } else {
    const bagWord = noun(bagsToOrder, "bag", "bags");
    if (Math.abs(exactBags - bagsToOrder) < 0.001) {
      steps.push(
        `Bags at ${formatNumber(bagSize, 2)} cu ft = ${formatNumber(cubicFeet, 2)} ÷ ${formatNumber(bagSize, 2)} = ${formatNumber(bagsToOrder, 0)} ${bagWord}.`,
      );
    } else {
      steps.push(
        `Bags at ${formatNumber(bagSize, 2)} cu ft = ${formatNumber(cubicFeet, 2)} ÷ ${formatNumber(bagSize, 2)} = ${formatNumber(exactBags, 2)}, so order ${formatNumber(bagsToOrder, 0)} ${bagWord}.`,
      );
    }
  }

  return {
    ok: true,
    value: {
      mode: input.mode,
      cubicFeetPerBag: bagSize,
      cubicFeet,
      cubicYards,
      exactBags,
      bagsToOrder,
      areaSqFt,
      depthInches,
      allowance,
      steps,
    },
  };
}

export function mulchBagsFromFields(fields: MulchBagFields): Result<MulchBagOrder> {
  if (!isMulchBagMode(fields.mode)) return fail("Choose a conversion.", "mode");
  const bagSize = parseDecimal(fields.bagSize);
  if (bagSize === null) return fail("Choose a bag size.", "bagSize");
  const allowancePercent = parseDecimal(fields.allowancePercent.trim() === "" ? "0" : fields.allowancePercent);
  if (allowancePercent === null) return fail("Enter an allowance from 0 to 100 percent.", "allowance");
  const allowance = allowancePercent / 100;

  if (fields.mode === "bags-to-yards") {
    const bags = parseDecimal(fields.bags);
    if (bags === null) return fail("Enter a number of bags.", "bags");
    return calculateMulchBags({ mode: fields.mode, cubicFeetPerBag: bagSize, bags, allowance });
  }
  if (fields.mode === "yards-to-bags") {
    const yards = parseDecimal(fields.yards);
    if (yards === null) return fail("Enter cubic yards.", "yards");
    return calculateMulchBags({ mode: fields.mode, cubicFeetPerBag: bagSize, cubicYards: yards, allowance });
  }
  const area = parseDecimal(fields.area);
  if (area === null) return fail("Enter an area in square feet.", "area");
  const depth = parseDecimal(fields.depth);
  if (depth === null) return fail("Enter a depth.", "depth");
  return calculateMulchBags({
    mode: fields.mode,
    cubicFeetPerBag: bagSize,
    areaSqFt: area,
    depthInches: depth,
    allowance,
  });
}

/** Typical half-ton pickup payload used as a hauling check, in pounds. */
export const HALF_TON_PICKUP_PAYLOAD_POUNDS = 1500;

export interface GravelCoverInput {
  shortTons: number;
  depthInches: number;
  poundsPerCubicFoot: number;
  pathWidthFeet: number;
}

export interface GravelCoverOrder {
  shortTons: number;
  pounds: number;
  depthInches: number;
  poundsPerCubicFoot: number;
  cubicFeet: number;
  cubicYards: number;
  areaSqFt: number;
  areaSqM: number;
  pathWidthFeet: number;
  pathLengthFeet: number;
  steps: string[];
}

export interface GravelCoverFields {
  tons: string;
  depth: string;
  density: string;
  pathWidth: string;
}

export function summarizeGravelCover(order: GravelCoverOrder): string {
  const tons = formatNumber(order.shortTons, 2);
  const tonWord = noun(Number(tons), "ton", "tons");
  return `About ${formatNumber(order.areaSqFt, 1)} square feet (${formatNumber(order.areaSqM, 2)} square meters) from ${tons} ${tonWord} at ${formatNumber(order.depthInches, 2)} inches. That is ${formatNumber(order.cubicYards, 2)} cubic yards, or ${formatNumber(order.cubicFeet, 2)} cubic feet.`;
}

export function calculateGravelCover(input: GravelCoverInput): Result<GravelCoverOrder> {
  const tonsError = requirePositive(input.shortTons, "tonnage", "tons");
  if (tonsError) return tonsError;
  const depthError = requirePositive(input.depthInches, "depth", "depth");
  if (depthError) return depthError;
  const densityError = requirePositive(input.poundsPerCubicFoot, "density", "density");
  if (densityError) return densityError;
  const widthError = requirePositive(input.pathWidthFeet, "path width", "pathWidth");
  if (widthError) return widthError;

  const pounds = input.shortTons * POUNDS_PER_SHORT_TON;
  const cubicFeet = pounds / input.poundsPerCubicFoot;
  const cubicYards = cubicFeet / CUBIC_FEET_PER_CUBIC_YARD;
  const areaSqFt = squareFeetFromShortTons(input.shortTons, input.poundsPerCubicFoot, input.depthInches);
  const areaSqM = areaSqFt * METERS_PER_FOOT ** 2;
  const pathLengthFeet = areaSqFt / input.pathWidthFeet;

  if (![pounds, cubicFeet, cubicYards, areaSqFt, areaSqM, pathLengthFeet].every(Number.isFinite)) {
    return fail("That quantity is too large to calculate.", "tons");
  }

  const steps = [
    `Weight = ${formatNumber(input.shortTons, 2)} short tons × 2,000 = ${formatNumber(pounds, 0)} lb.`,
    `Cubic feet = ${formatNumber(pounds, 0)} lb ÷ ${formatNumber(input.poundsPerCubicFoot, 2)} lb/cu ft = ${formatNumber(cubicFeet, 2)} cu ft.`,
    `Cubic yards = ${formatNumber(cubicFeet, 2)} ÷ 27 = ${formatNumber(cubicYards, 2)}.`,
    `One cubic yard at ${formatNumber(input.depthInches, 2)} in covers ${formatNumber(sqFtPerCubicYard(input.depthInches), 2)} sq ft, because 324 ÷ depth = coverage.`,
    `Square feet = ${formatNumber(cubicYards, 2)} × ${formatNumber(sqFtPerCubicYard(input.depthInches), 2)} = ${formatNumber(areaSqFt, 2)}.`,
    `Square meters = ${formatNumber(areaSqFt, 2)} × ${formatNumber(METERS_PER_FOOT ** 2, 4)} = ${formatNumber(areaSqM, 2)}.`,
    `At ${formatNumber(input.pathWidthFeet, 2)} ft wide, length = ${formatNumber(areaSqFt, 2)} ÷ ${formatNumber(input.pathWidthFeet, 2)} = ${formatNumber(pathLengthFeet, 1)} ft.`,
  ];

  return {
    ok: true,
    value: {
      shortTons: input.shortTons,
      pounds,
      depthInches: input.depthInches,
      poundsPerCubicFoot: input.poundsPerCubicFoot,
      cubicFeet,
      cubicYards,
      areaSqFt,
      areaSqM,
      pathWidthFeet: input.pathWidthFeet,
      pathLengthFeet,
      steps,
    },
  };
}

export function gravelCoverFromFields(fields: GravelCoverFields): Result<GravelCoverOrder> {
  const tons = parseDecimal(fields.tons);
  if (tons === null) return fail("Enter tons of gravel.", "tons");
  const depth = parseDecimal(fields.depth);
  if (depth === null) return fail("Enter a depth.", "depth");
  const density = parseDecimal(fields.density);
  if (density === null) return fail("Enter a density.", "density");
  const pathWidth = parseDecimal(fields.pathWidth);
  if (pathWidth === null) return fail("Enter a path width.", "pathWidth");
  return calculateGravelCover({
    shortTons: tons,
    depthInches: depth,
    poundsPerCubicFoot: density,
    pathWidthFeet: pathWidth,
  });
}

export type MulchWeightMode = "yards" | "bags";

export interface MulchWeightInput {
  mode: MulchWeightMode;
  cubicYards?: number;
  bags?: number;
  cubicFeetPerBag?: number;
  poundsPerCubicFoot: number;
  payloadPounds?: number;
}

export interface MulchWeightOrder {
  mode: MulchWeightMode;
  cubicYards: number;
  cubicFeet: number;
  bags: number | null;
  cubicFeetPerBag: number | null;
  poundsPerCubicFoot: number;
  poundsPerYard: number;
  pounds: number;
  shortTons: number;
  kilograms: number;
  payloadPounds: number;
  trips: number;
  fitsOneTrip: boolean;
  bagPounds: number | null;
  haulNote: string;
  steps: string[];
}

export interface MulchWeightFields {
  mode: string;
  yards: string;
  bags: string;
  bagSize: string;
  density: string;
}

const MULCH_WEIGHT_MODES: readonly MulchWeightMode[] = ["yards", "bags"];

function isMulchWeightMode(value: string): value is MulchWeightMode {
  return MULCH_WEIGHT_MODES.includes(value as MulchWeightMode);
}

export function haulNoteForWeight(pounds: number, payloadPounds: number): string {
  const trips = pounds <= 0 ? 0 : Math.ceil(pounds / payloadPounds - 1e-9);
  const payload = formatNumber(payloadPounds, 0);
  if (trips <= 1) {
    return `This load is within a typical half-ton pickup payload of about ${payload} pounds, before passengers, tools, and the weight of a wet bed liner. Check the payload sticker in the truck.`;
  }
  const tripWord = noun(trips, "trip", "trips");
  return `This load is over a typical half-ton pickup payload of about ${payload} pounds. Plan on ${formatNumber(trips, 0)} ${tripWord}, a heavier truck, a trailer rated for the weight, or delivery. Wet mulch is the load that usually forces the extra trip.`;
}

export function summarizeMulchWeight(order: MulchWeightOrder): string {
  const pounds = formatNumber(order.pounds, 0);
  const tons = formatNumber(order.shortTons, 2);
  const kilograms = formatNumber(order.kilograms, 0);
  if (order.mode === "bags" && order.bags !== null && order.cubicFeetPerBag !== null) {
    const bagWord = noun(order.bags, "bag", "bags");
    return `${pounds} pounds (${tons} short tons, ${kilograms} kg) from ${formatNumber(order.bags, 2)} ${bagWord} of ${formatNumber(order.cubicFeetPerBag, 2)} cubic feet.`;
  }
  const yardWord = noun(Number(formatNumber(order.cubicYards, 2)), "yard", "yards");
  return `${pounds} pounds (${tons} short tons, ${kilograms} kg) for ${formatNumber(order.cubicYards, 2)} cubic ${yardWord} of mulch.`;
}

export function calculateMulchWeight(input: MulchWeightInput): Result<MulchWeightOrder> {
  if (!isMulchWeightMode(input.mode)) return fail("Choose yards or bags.", "mode");
  const densityError = requirePositive(input.poundsPerCubicFoot, "density", "density");
  if (densityError) return densityError;
  const payloadPounds = input.payloadPounds ?? HALF_TON_PICKUP_PAYLOAD_POUNDS;
  const payloadError = requirePositive(payloadPounds, "payload", "payload");
  if (payloadError) return payloadError;

  let cubicYards = 0;
  let bags: number | null = null;
  let cubicFeetPerBag: number | null = null;
  const steps: string[] = [];

  if (input.mode === "yards") {
    if (typeof input.cubicYards !== "number" || !Number.isFinite(input.cubicYards)) {
      return fail("Enter cubic yards.", "yards");
    }
    if (input.cubicYards < 0) return fail("Enter cubic yards of zero or more.", "yards");
    cubicYards = input.cubicYards;
    steps.push(`Cubic feet = ${formatNumber(cubicYards, 2)} cu yd × 27 = ${formatNumber(cubicYards * CUBIC_FEET_PER_CUBIC_YARD, 2)} cu ft.`);
  } else {
    const bagError = requirePositive(input.cubicFeetPerBag ?? Number.NaN, "bag size", "bagSize");
    if (bagError) return bagError;
    if (typeof input.bags !== "number" || !Number.isFinite(input.bags)) {
      return fail("Enter a number of bags.", "bags");
    }
    if (input.bags < 0) return fail("Enter a bag count of zero or more.", "bags");
    bags = input.bags;
    cubicFeetPerBag = input.cubicFeetPerBag as number;
    const cubicFeetFromBags = bags * cubicFeetPerBag;
    cubicYards = cubicFeetFromBags / CUBIC_FEET_PER_CUBIC_YARD;
    steps.push(
      `Bag volume = ${formatNumber(bags, 2)} × ${formatNumber(cubicFeetPerBag, 2)} cu ft = ${formatNumber(cubicFeetFromBags, 2)} cu ft.`,
    );
    steps.push(`Cubic yards = ${formatNumber(cubicFeetFromBags, 2)} ÷ 27 = ${formatNumber(cubicYards, 2)}.`);
  }

  const cubicFeet = cubicYards * CUBIC_FEET_PER_CUBIC_YARD;
  const poundsPerYard = poundsPerCubicYard(input.poundsPerCubicFoot);
  const pounds = cubicFeet * input.poundsPerCubicFoot;
  const shortTons = pounds / POUNDS_PER_SHORT_TON;
  const kilograms = pounds * KILOGRAMS_PER_POUND;
  const bagPounds = cubicFeetPerBag === null ? null : cubicFeetPerBag * input.poundsPerCubicFoot;
  const trips = pounds <= 0 ? 0 : Math.ceil(pounds / payloadPounds - 1e-9);

  if (![cubicFeet, cubicYards, pounds, shortTons, kilograms].every(Number.isFinite)) {
    return fail("That quantity is too large to calculate.", input.mode === "bags" ? "bags" : "yards");
  }

  steps.push(
    `Pounds per yard = ${formatNumber(input.poundsPerCubicFoot, 2)} lb/cu ft × 27 = ${formatNumber(poundsPerYard, 0)} lb.`,
  );
  steps.push(
    `Weight = ${formatNumber(cubicFeet, 2)} cu ft × ${formatNumber(input.poundsPerCubicFoot, 2)} lb/cu ft = ${formatNumber(pounds, 0)} lb (${formatNumber(shortTons, 2)} short tons, ${formatNumber(kilograms, 0)} kg).`,
  );
  if (bagPounds !== null && cubicFeetPerBag !== null) {
    steps.push(
      `One ${formatNumber(cubicFeetPerBag, 2)} cu ft bag at this density weighs ${formatNumber(bagPounds, 1)} lb.`,
    );
  }
  steps.push(
    `Pickup check: ${formatNumber(pounds, 0)} lb ÷ ${formatNumber(payloadPounds, 0)} lb payload = ${formatNumber(trips, 0)} ${noun(trips, "trip", "trips")}.`,
  );

  return {
    ok: true,
    value: {
      mode: input.mode,
      cubicYards,
      cubicFeet,
      bags,
      cubicFeetPerBag,
      poundsPerCubicFoot: input.poundsPerCubicFoot,
      poundsPerYard,
      pounds,
      shortTons,
      kilograms,
      payloadPounds,
      trips,
      fitsOneTrip: trips <= 1,
      bagPounds,
      haulNote: haulNoteForWeight(pounds, payloadPounds),
      steps,
    },
  };
}

export function mulchWeightFromFields(fields: MulchWeightFields): Result<MulchWeightOrder> {
  if (!isMulchWeightMode(fields.mode)) return fail("Choose yards or bags.", "mode");
  const density = parseDecimal(fields.density);
  if (density === null) return fail("Enter a density.", "density");
  if (fields.mode === "yards") {
    const yards = parseDecimal(fields.yards);
    if (yards === null) return fail("Enter cubic yards.", "yards");
    return calculateMulchWeight({ mode: "yards", cubicYards: yards, poundsPerCubicFoot: density });
  }
  const bags = parseDecimal(fields.bags);
  if (bags === null) return fail("Enter a number of bags.", "bags");
  const bagSize = parseDecimal(fields.bagSize);
  if (bagSize === null) return fail("Choose a bag size.", "bagSize");
  return calculateMulchWeight({
    mode: "bags",
    bags,
    cubicFeetPerBag: bagSize,
    poundsPerCubicFoot: density,
  });
}

export type SodWeightMode = "area" | "rolls" | "pallets";

export interface SodWeightInput {
  mode: SodWeightMode;
  areaSqFt?: number;
  rolls?: number;
  pallets?: number;
  sqFtPerPiece?: number;
  sqFtPerPallet?: number;
  poundsPerSqFt: number;
  payloadPounds?: number;
}

export interface SodWeightOrder {
  mode: SodWeightMode;
  squareFeet: number;
  rolls: number | null;
  pallets: number | null;
  sqFtPerPiece: number | null;
  sqFtPerPallet: number | null;
  poundsPerSqFt: number;
  pounds: number;
  lightPounds: number;
  heavyPounds: number;
  shortTons: number;
  kilograms: number;
  payloadPounds: number;
  trips: number;
  fitsOneTrip: boolean;
  haulNote: string;
  steps: string[];
}

export interface SodWeightFields {
  mode: string;
  area: string;
  rolls: string;
  pallets: string;
  piece: string;
  pallet: string;
  rate: string;
}

const SOD_WEIGHT_MODES: readonly SodWeightMode[] = ["area", "rolls", "pallets"];

function isSodWeightMode(value: string): value is SodWeightMode {
  return SOD_WEIGHT_MODES.includes(value as SodWeightMode);
}

export function sodHaulNoteForWeight(pounds: number, payloadPounds: number): string {
  const trips = pounds <= 0 ? 0 : Math.ceil(pounds / payloadPounds - 1e-9);
  const payload = formatNumber(payloadPounds, 0);
  if (trips <= 1) {
    return `This load is within a typical half-ton pickup payload of about ${payload} pounds, before passengers and tools. A fresh pallet is often heavier than that check. Read the payload sticker, and plan on delivery when the farm will drop the pallet.`;
  }
  const tripWord = noun(trips, "trip", "trips");
  return `This load is over a typical half-ton pickup payload of about ${payload} pounds. Plan on ${formatNumber(trips, 0)} ${tripWord}, a heavier truck, a trailer rated for the weight, or delivery. Fresh sod is a compact, wet load.`;
}

export function summarizeSodWeight(order: SodWeightOrder): string {
  const pounds = formatNumber(order.pounds, 0);
  const tons = formatNumber(order.shortTons, 2);
  const kilograms = formatNumber(order.kilograms, 0);
  const area = formatNumber(order.squareFeet, 1);
  if (order.mode === "rolls" && order.rolls !== null) {
    const rollWord = noun(order.rolls, "roll", "rolls");
    return `${pounds} pounds (${tons} short tons, ${kilograms} kg) for ${formatNumber(order.rolls, 2)} ${rollWord}, or ${area} square feet.`;
  }
  if (order.mode === "pallets" && order.pallets !== null) {
    const palletWord = noun(order.pallets, "pallet", "pallets");
    return `${pounds} pounds (${tons} short tons, ${kilograms} kg) for ${formatNumber(order.pallets, 2)} ${palletWord}, or ${area} square feet.`;
  }
  return `${pounds} pounds (${tons} short tons, ${kilograms} kg) for ${area} square feet of sod.`;
}

export function calculateSodWeight(input: SodWeightInput): Result<SodWeightOrder> {
  if (!isSodWeightMode(input.mode)) return fail("Choose square feet, rolls, or pallets.", "mode");
  const rateError = requirePositive(input.poundsPerSqFt, "weight rate", "rate");
  if (rateError) return rateError;
  const payloadPounds = input.payloadPounds ?? HALF_TON_PICKUP_PAYLOAD_POUNDS;
  const payloadError = requirePositive(payloadPounds, "payload", "payload");
  if (payloadError) return payloadError;

  let squareFeet = 0;
  let rolls: number | null = null;
  let pallets: number | null = null;
  let sqFtPerPiece: number | null = null;
  let sqFtPerPallet: number | null = null;
  const steps: string[] = [];

  if (input.mode === "area") {
    const areaError = requirePositive(input.areaSqFt ?? Number.NaN, "area", "area");
    if (areaError) return areaError;
    squareFeet = input.areaSqFt as number;
    steps.push(`Area = ${formatNumber(squareFeet, 2)} sq ft.`);
  } else if (input.mode === "rolls") {
    const rollError = requirePositive(input.rolls ?? Number.NaN, "roll count", "rolls");
    if (rollError) return rollError;
    const pieceError = requirePositive(input.sqFtPerPiece ?? Number.NaN, "roll size", "piece");
    if (pieceError) return pieceError;
    rolls = input.rolls as number;
    sqFtPerPiece = input.sqFtPerPiece as number;
    squareFeet = rolls * sqFtPerPiece;
    steps.push(
      `Area = ${formatNumber(rolls, 2)} rolls × ${formatNumber(sqFtPerPiece, 2)} sq ft = ${formatNumber(squareFeet, 2)} sq ft.`,
    );
  } else {
    const palletCountError = requirePositive(input.pallets ?? Number.NaN, "pallet count", "pallets");
    if (palletCountError) return palletCountError;
    const palletSizeError = requirePositive(input.sqFtPerPallet ?? Number.NaN, "pallet size", "pallet");
    if (palletSizeError) return palletSizeError;
    pallets = input.pallets as number;
    sqFtPerPallet = input.sqFtPerPallet as number;
    squareFeet = pallets * sqFtPerPallet;
    steps.push(
      `Area = ${formatNumber(pallets, 2)} pallets × ${formatNumber(sqFtPerPallet, 2)} sq ft = ${formatNumber(squareFeet, 2)} sq ft.`,
    );
  }

  const pounds = squareFeet * input.poundsPerSqFt;
  const lightPounds = squareFeet * SOD_POUNDS_PER_SQ_FT_LIGHT;
  const heavyPounds = squareFeet * SOD_POUNDS_PER_SQ_FT_HEAVY;
  const shortTons = pounds / POUNDS_PER_SHORT_TON;
  const kilograms = pounds * KILOGRAMS_PER_POUND;
  const trips = pounds <= 0 ? 0 : Math.ceil(pounds / payloadPounds - 1e-9);

  if (![squareFeet, pounds, lightPounds, heavyPounds, shortTons, kilograms].every(Number.isFinite)) {
    return fail("That quantity is too large to calculate.", input.mode === "rolls" ? "rolls" : input.mode === "pallets" ? "pallets" : "area");
  }

  steps.push(
    `Weight = ${formatNumber(squareFeet, 2)} sq ft × ${formatNumber(input.poundsPerSqFt, 2)} lb/sq ft = ${formatNumber(pounds, 0)} lb (${formatNumber(shortTons, 2)} short tons, ${formatNumber(kilograms, 0)} kg).`,
  );
  steps.push(
    `Planning band = ${formatNumber(squareFeet, 2)} × 3 to ${formatNumber(squareFeet, 2)} × 5 = ${formatNumber(lightPounds, 0)} to ${formatNumber(heavyPounds, 0)} lb.`,
  );
  steps.push(
    `Pickup check: ${formatNumber(pounds, 0)} lb ÷ ${formatNumber(payloadPounds, 0)} lb payload = ${formatNumber(trips, 0)} ${noun(trips, "trip", "trips")}.`,
  );

  return {
    ok: true,
    value: {
      mode: input.mode,
      squareFeet,
      rolls,
      pallets,
      sqFtPerPiece,
      sqFtPerPallet,
      poundsPerSqFt: input.poundsPerSqFt,
      pounds,
      lightPounds,
      heavyPounds,
      shortTons,
      kilograms,
      payloadPounds,
      trips,
      fitsOneTrip: trips <= 1,
      haulNote: sodHaulNoteForWeight(pounds, payloadPounds),
      steps,
    },
  };
}

export function sodWeightFromFields(fields: SodWeightFields): Result<SodWeightOrder> {
  if (!isSodWeightMode(fields.mode)) return fail("Choose square feet, rolls, or pallets.", "mode");
  const rate = parseDecimal(fields.rate);
  if (rate === null) return fail("Enter a weight rate.", "rate");
  if (fields.mode === "area") {
    const area = parseDecimal(fields.area);
    if (area === null) return fail("Enter an area in square feet.", "area");
    return calculateSodWeight({ mode: "area", areaSqFt: area, poundsPerSqFt: rate });
  }
  if (fields.mode === "rolls") {
    const rolls = parseDecimal(fields.rolls);
    if (rolls === null) return fail("Enter a number of rolls.", "rolls");
    const piece = parseDecimal(fields.piece);
    if (piece === null) return fail("Enter a roll size.", "piece");
    return calculateSodWeight({
      mode: "rolls",
      rolls,
      sqFtPerPiece: piece,
      poundsPerSqFt: rate,
    });
  }
  const pallets = parseDecimal(fields.pallets);
  if (pallets === null) return fail("Enter a number of pallets.", "pallets");
  const pallet = parseDecimal(fields.pallet);
  if (pallet === null) return fail("Enter a pallet size.", "pallet");
  return calculateSodWeight({
    mode: "pallets",
    pallets,
    sqFtPerPallet: pallet,
    poundsPerSqFt: rate,
  });
}

export type GravelYardMode = "yards-to-tons" | "tons-to-yards";

export interface GravelYardInput {
  mode: GravelYardMode;
  cubicYards?: number;
  shortTons?: number;
  poundsPerCubicFoot: number;
}

export interface GravelYardOrder {
  mode: GravelYardMode;
  cubicYards: number;
  cubicFeet: number;
  poundsPerCubicFoot: number;
  poundsPerYard: number;
  tonsPerYard: number;
  pounds: number;
  shortTons: number;
  kilograms: number;
  steps: string[];
}

export interface GravelYardFields {
  mode: string;
  yards: string;
  tons: string;
  density: string;
}

const GRAVEL_YARD_MODES: readonly GravelYardMode[] = ["yards-to-tons", "tons-to-yards"];

function isGravelYardMode(value: string): value is GravelYardMode {
  return GRAVEL_YARD_MODES.includes(value as GravelYardMode);
}

export function summarizeGravelYard(order: GravelYardOrder): string {
  const tons = formatNumber(order.shortTons, 2);
  const yards = formatNumber(order.cubicYards, 2);
  const pounds = formatNumber(order.pounds, 0);
  if (order.mode === "tons-to-yards") {
    const tonWord = noun(Number(tons), "ton", "tons");
    const yardWord = noun(Number(yards), "yard", "yards");
    return `${yards} cubic ${yardWord} from ${tons} short ${tonWord} at ${formatNumber(order.poundsPerCubicFoot, 2)} pounds per cubic foot. That is ${pounds} pounds.`;
  }
  const yardWord = noun(Number(yards), "yard", "yards");
  return `${tons} short tons (${pounds} pounds) for ${yards} cubic ${yardWord} at ${formatNumber(order.poundsPerCubicFoot, 2)} pounds per cubic foot.`;
}

export function calculateGravelYard(input: GravelYardInput): Result<GravelYardOrder> {
  if (!isGravelYardMode(input.mode)) return fail("Choose yards or tons.", "mode");
  const densityError = requirePositive(input.poundsPerCubicFoot, "density", "density");
  if (densityError) return densityError;

  let cubicYards = 0;
  let shortTons = 0;
  const steps: string[] = [];
  const poundsPerYard = poundsPerCubicYard(input.poundsPerCubicFoot);
  const tonsPerYard = tonsPerCubicYard(input.poundsPerCubicFoot);

  if (input.mode === "yards-to-tons") {
    if (typeof input.cubicYards !== "number" || !Number.isFinite(input.cubicYards)) {
      return fail("Enter cubic yards.", "yards");
    }
    if (input.cubicYards <= 0) return fail("Enter cubic yards greater than zero.", "yards");
    cubicYards = input.cubicYards;
    const cubicFeet = cubicYards * CUBIC_FEET_PER_CUBIC_YARD;
    const pounds = cubicFeet * input.poundsPerCubicFoot;
    shortTons = pounds / POUNDS_PER_SHORT_TON;
    steps.push(`Cubic feet = ${formatNumber(cubicYards, 2)} cu yd × 27 = ${formatNumber(cubicFeet, 2)} cu ft.`);
    steps.push(
      `Pounds per yard = ${formatNumber(input.poundsPerCubicFoot, 2)} lb/cu ft × 27 = ${formatNumber(poundsPerYard, 0)} lb.`,
    );
    steps.push(
      `Short tons per yard = ${formatNumber(poundsPerYard, 0)} ÷ 2,000 = ${formatNumber(tonsPerYard, 2)}.`,
    );
    steps.push(
      `Weight = ${formatNumber(cubicYards, 2)} × ${formatNumber(tonsPerYard, 2)} = ${formatNumber(shortTons, 2)} short tons (${formatNumber(pounds, 0)} lb).`,
    );
  } else {
    const tonsError = requirePositive(input.shortTons ?? Number.NaN, "tonnage", "tons");
    if (tonsError) return tonsError;
    shortTons = input.shortTons as number;
    cubicYards = cubicYardsFromShortTons(shortTons, input.poundsPerCubicFoot);
    const cubicFeet = cubicYards * CUBIC_FEET_PER_CUBIC_YARD;
    const pounds = shortTons * POUNDS_PER_SHORT_TON;
    steps.push(`Weight = ${formatNumber(shortTons, 2)} short tons × 2,000 = ${formatNumber(pounds, 0)} lb.`);
    steps.push(
      `Cubic feet = ${formatNumber(pounds, 0)} lb ÷ ${formatNumber(input.poundsPerCubicFoot, 2)} lb/cu ft = ${formatNumber(cubicFeet, 2)} cu ft.`,
    );
    steps.push(`Cubic yards = ${formatNumber(cubicFeet, 2)} ÷ 27 = ${formatNumber(cubicYards, 2)}.`);
  }

  const cubicFeet = cubicYards * CUBIC_FEET_PER_CUBIC_YARD;
  const pounds = cubicFeet * input.poundsPerCubicFoot;
  const kilograms = pounds * KILOGRAMS_PER_POUND;

  if (![cubicYards, cubicFeet, pounds, shortTons, kilograms, tonsPerYard].every(Number.isFinite)) {
    return fail("That quantity is too large to calculate.", input.mode === "tons-to-yards" ? "tons" : "yards");
  }

  return {
    ok: true,
    value: {
      mode: input.mode,
      cubicYards,
      cubicFeet,
      poundsPerCubicFoot: input.poundsPerCubicFoot,
      poundsPerYard,
      tonsPerYard,
      pounds,
      shortTons,
      kilograms,
      steps,
    },
  };
}

export function gravelYardFromFields(fields: GravelYardFields): Result<GravelYardOrder> {
  if (!isGravelYardMode(fields.mode)) return fail("Choose yards or tons.", "mode");
  const density = parseDecimal(fields.density);
  if (density === null) return fail("Enter a density.", "density");
  if (fields.mode === "yards-to-tons") {
    const yards = parseDecimal(fields.yards);
    if (yards === null) return fail("Enter cubic yards.", "yards");
    return calculateGravelYard({
      mode: "yards-to-tons",
      cubicYards: yards,
      poundsPerCubicFoot: density,
    });
  }
  const tons = parseDecimal(fields.tons);
  if (tons === null) return fail("Enter tons of gravel.", "tons");
  return calculateGravelYard({
    mode: "tons-to-yards",
    shortTons: tons,
    poundsPerCubicFoot: density,
  });
}
