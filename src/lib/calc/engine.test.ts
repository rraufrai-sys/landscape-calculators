import { describe, expect, it } from "vitest";
import {
  areaSodOrderFromFields,
  bagsToCubicYards,
  calculateAreaSodOrder,
  calculateGravelCover,
  calculateGravelYard,
  calculateMulchBags,
  calculateMulchWeight,
  calculateSodWeight,
  CENTIMETERS_PER_INCH,
  convertDepth,
  convertLength,
  CUBIC_FEET_PER_CUBIC_YARD,
  cubicYardsForArea,
  cubicYardsFromShortTons,
  cubicYardsToExactBags,
  densityToDisplay,
  formatFieldNumber,
  gravelBags,
  gravelCoverFromFields,
  gravelCoverPresets,
  gravelPresets,
  gravelYardFromFields,
  gravelYardPresets,
  KG_PER_M3_PER_LB_PER_FT3,
  kilogramsPerCubicMeter,
  METERS_PER_FOOT,
  mulchBags,
  mulchBagsFromFields,
  mulchPresets,
  mulchWeightDensity,
  mulchWeightFromFields,
  mulchWeightPresetById,
  mulchWeightPresets,
  orderCount,
  parseDecimal,
  POUNDS_PER_SHORT_TON,
  poundsPerCubicYard,
  presetById,
  soilBags,
  soilPresets,
  sodOrderFromFields,
  SOD_POUNDS_PER_SQ_FT_HEAVY,
  SOD_POUNDS_PER_SQ_FT_LIGHT,
  SOD_POUNDS_PER_SQ_FT_TYPICAL,
  sodWeightFromFields,
  sodWeightPresetById,
  sodWeightPresets,
  sqFtPerCubicYard,
  SQUARE_FEET_PER_CUBIC_YARD_AT_ONE_INCH,
  squareFeetFromShortTons,
  summarizeGravelYard,
  summarizeSod,
  summarizeSodWeight,
  summarizeVolume,
  tonsPerCubicYard,
  unwrap,
  volumeOrderFromFields,
} from "./index";
import { fieldLabels } from "./labels";

const emptyPrices = {
  pricePerCubicYard: "",
  pricePerShortTon: "",
  pricePerBag: "",
  priceBagId: "half-cu-ft",
};

describe("constants and coverage", () => {
  it("treats a cubic yard as 27 cubic feet and a short ton as 2,000 pounds", () => {
    expect(CUBIC_FEET_PER_CUBIC_YARD).toBe(27);
    expect(POUNDS_PER_SHORT_TON).toBe(2000);
    expect(METERS_PER_FOOT).toBe(0.3048);
    expect(CENTIMETERS_PER_INCH).toBe(2.54);
  });

  it("covers 324 square feet with one cubic yard at one inch", () => {
    expect(SQUARE_FEET_PER_CUBIC_YARD_AT_ONE_INCH).toBe(324);
    expect(sqFtPerCubicYard(1)).toBe(324);
    expect(sqFtPerCubicYard(2)).toBe(162);
    expect(sqFtPerCubicYard(3)).toBe(108);
    expect(sqFtPerCubicYard(4)).toBe(81);
    expect(sqFtPerCubicYard(6)).toBe(54);
  });

  it("scales area, depth, and allowance into cubic yards", () => {
    expect(cubicYardsForArea(100, 3, 0)).toBeCloseTo(100 / 108, 10);
    expect(cubicYardsForArea(120, 2, 0.1)).toBeCloseTo((20 / 27) * 1.1, 10);
  });

  it("converts 100 lb/cu ft to 1.35 short tons per cubic yard", () => {
    expect(tonsPerCubicYard(100)).toBeCloseTo(1.35, 10);
    expect(tonsPerCubicYard(105)).toBeCloseTo(1.4175, 10);
    expect(kilogramsPerCubicMeter(105)).toBeCloseTo(105 * KG_PER_M3_PER_LB_PER_FT3, 8);
  });
});

describe("parsing and rounding", () => {
  it("parses plain decimals and thousands separators", () => {
    expect(parseDecimal(" 3 ")).toBe(3);
    expect(parseDecimal(".5")).toBe(0.5);
    expect(parseDecimal("5.")).toBe(5);
    expect(parseDecimal("1,200.5")).toBe(1200.5);
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("10ft")).toBeNull();
    expect(parseDecimal("1e2")).toBeNull();
  });

  it("rounds order counts up without bumping exact integers", () => {
    expect(orderCount(44)).toBe(44);
    expect(orderCount(9)).toBe(9);
    expect(orderCount(36.666666)).toBe(37);
    expect(orderCount(13.5)).toBe(14);
    expect(orderCount(0)).toBe(0);
    expect(orderCount(-2)).toBe(0);
  });

  it("round-trips length and depth through the field format", () => {
    const meters = convertLength(12, "us", "metric");
    expect(meters).toBeCloseTo(3.6576, 4);
    const back = convertLength(Number(formatFieldNumber(meters)), "metric", "us");
    expect(back).toBeCloseTo(12, 6);

    const centimeters = convertDepth(2, "us", "metric");
    expect(centimeters).toBeCloseTo(5.08, 8);
    expect(convertDepth(Number(formatFieldNumber(centimeters)), "metric", "us")).toBeCloseTo(2, 8);
  });
});

describe("gravel volume", () => {
  const order = unwrap(
    volumeOrderFromFields({
      unitSystem: "us",
      shape: "rectangle",
      primary: "12",
      secondary: "10",
      depth: "2",
      density: "100",
      densityUnit: "lb-per-cu-ft",
      allowancePercent: "10",
      bags: gravelBags,
      ...emptyPrices,
    }),
  );

  it("orders 22 cubic feet and 1.1 short tons for a 12 by 10 foot area at 2 inches", () => {
    expect(order.areaSqFt).toBeCloseTo(120, 8);
    expect(order.netCubicFeet).toBeCloseTo(20, 8);
    expect(order.netCubicYards).toBeCloseTo(20 / 27, 8);
    expect(order.orderedCubicFeet).toBeCloseTo(22, 8);
    expect(order.orderedCubicYards).toBeCloseTo(22 / 27, 8);
    expect(order.orderedShortTons).toBeCloseTo(1.1, 8);
    expect(order.orderedPounds).toBeCloseTo(2200, 6);
    expect(order.orderedMetricTonnes).toBeCloseTo((2200 * 0.45359237) / 1000, 8);
    expect(order.bags.find((bag) => bag.id === "half-cu-ft")?.count).toBe(44);
    expect(order.bags.find((bag) => bag.id === "fifty-lb")?.count).toBe(44);
  });

  it("shows the working in the order a person can check", () => {
    expect(order.steps).toEqual([
      "Area = 12 ft × 10 ft = 120 sq ft.",
      "Depth = 2 in ÷ 12 = 0.1667 ft.",
      "Net volume = 120 sq ft × (2 ÷ 12) ft = 20 cu ft (0.74 cu yd).",
      "Allowance = 10%, so order volume = 20 cu ft × 1.1 = 22 cu ft (0.81 cu yd).",
      "Density = 100 lb/cu ft (1,602 kg/cu m), or 1.35 short tons per cubic yard.",
      "Weight = 22 cu ft × 100 lb/cu ft ÷ 2,000 = 1.1 short tons (0.998 metric tonnes).",
      "0.5 cu ft bags: 22 ÷ 0.5 = 44 bags.",
      "50 lb bags: 2,200 lb ÷ 50 lb = 44 bags.",
      "Metric equivalent: 0.623 cubic meters.",
    ]);
    expect(summarizeVolume(order, "Pea gravel")).toBe(
      "About 0.81 cubic yards of pea gravel: 22 cubic feet, or 1.1 short tons.",
    );
  });

  it("prices a yard, a ton, and a bag as separate estimates", () => {
    const priced = unwrap(
      volumeOrderFromFields({
        unitSystem: "us",
        shape: "rectangle",
        primary: "12",
        secondary: "10",
        depth: "2",
        density: "100",
        densityUnit: "lb-per-cu-ft",
        allowancePercent: "10",
        bags: gravelBags,
        pricePerCubicYard: "55",
        pricePerShortTon: "40",
        pricePerBag: "5",
        priceBagId: "half-cu-ft",
      }),
    );
    expect(priced.costs.map((line) => line.text)).toEqual([
      "At $55.00 per cubic yard for 0.81 cubic yards, the material estimate is $44.81.",
      "At $40.00 per short ton for 1.1 short tons, the material estimate is $44.00.",
      "At $5.00 each for 44 0.5 cu ft bags, the material estimate is $220.00.",
    ]);
  });
});

describe("shapes, metric, mulch, and soil", () => {
  it("computes a circle and a triangle from US dimensions", () => {
    const circle = unwrap(
      volumeOrderFromFields({
        unitSystem: "us",
        shape: "circle",
        primary: "10",
        secondary: "",
        depth: "2",
        density: "105",
        densityUnit: "lb-per-cu-ft",
        allowancePercent: "0",
        bags: [],
        ...emptyPrices,
      }),
    );
    expect(circle.areaSqFt).toBeCloseTo(Math.PI * 25, 8);
    expect(circle.netCubicFeet).toBeCloseTo((Math.PI * 25 * 2) / 12, 8);
    expect(circle.steps[0]).toBe("Area = π × (10 ft ÷ 2)² = 78.54 sq ft.");

    const triangle = unwrap(
      volumeOrderFromFields({
        unitSystem: "us",
        shape: "triangle",
        primary: "10",
        secondary: "8",
        depth: "3",
        density: "100",
        densityUnit: "lb-per-cu-ft",
        allowancePercent: "0",
        bags: [],
        ...emptyPrices,
      }),
    );
    expect(triangle.areaSqFt).toBeCloseTo(40, 8);
    expect(triangle.netCubicFeet).toBeCloseTo(10, 8);
  });

  it("turns 1 m × 1 m × 10 cm into 0.1 cubic meters", () => {
    const kilograms = densityToDisplay(100, "metric");
    const order = unwrap(
      volumeOrderFromFields({
        unitSystem: "metric",
        shape: "rectangle",
        primary: "1",
        secondary: "1",
        depth: "10",
        density: String(kilograms),
        densityUnit: "kg-per-cu-m",
        allowancePercent: "0",
        bags: gravelBags,
        ...emptyPrices,
      }),
    );
    expect(order.netCubicMeters).toBeCloseTo(0.1, 8);
    expect(order.poundsPerCubicFoot).toBeCloseTo(100, 6);
    expect(order.steps.some((step) => step.includes("0.1 cu m"))).toBe(true);
  });

  it("makes a 9 by 12 foot bed at 3 inches exactly one cubic yard of mulch", () => {
    const order = unwrap(
      volumeOrderFromFields({
        unitSystem: "us",
        shape: "rectangle",
        primary: "9",
        secondary: "12",
        depth: "3",
        density: "22",
        densityUnit: "lb-per-cu-ft",
        allowancePercent: "0",
        bags: mulchBags,
        ...emptyPrices,
      }),
    );
    expect(order.netCubicFeet).toBeCloseTo(27, 8);
    expect(order.netCubicYards).toBeCloseTo(1, 8);
    expect(order.bags.find((bag) => bag.id === "two-cu-ft")).toMatchObject({ exact: 13.5, count: 14 });
    expect(order.bags.find((bag) => bag.id === "three-cu-ft")).toMatchObject({ exact: 9, count: 9 });
  });

  it("counts soil by the cubic foot and by the 40 pound bag", () => {
    const order = unwrap(
      volumeOrderFromFields({
        unitSystem: "us",
        shape: "rectangle",
        primary: "8",
        secondary: "4",
        depth: "12",
        density: "80",
        densityUnit: "lb-per-cu-ft",
        allowancePercent: "0",
        bags: soilBags,
        ...emptyPrices,
      }),
    );
    expect(order.netCubicFeet).toBeCloseTo(32, 8);
    expect(order.orderedShortTons).toBeCloseTo((32 * 80) / 2000, 8);
    expect(order.bags.find((bag) => bag.id === "one-cu-ft")?.count).toBe(32);
    expect(order.bags.find((bag) => bag.id === "three-quarter-cu-ft")?.count).toBe(43);
    expect(order.bags.find((bag) => bag.id === "forty-lb")?.count).toBe(64);
  });
});

describe("sod", () => {
  it("rounds a 450 square foot lawn plus 5 percent up to 2 pallets and 48 rolls", () => {
    const order = unwrap(
      sodOrderFromFields({
        unitSystem: "us",
        shape: "rectangle",
        primary: "30",
        secondary: "15",
        allowancePercent: "5",
        sqFtPerPallet: "450",
        sqFtPerPiece: "10",
        pieceName: "rolls",
        pricePerSqFt: "0.50",
        pricePerPallet: "",
      }),
    );
    expect(order.areaSqFt).toBeCloseTo(450, 8);
    expect(order.areaSqYd).toBeCloseTo(50, 8);
    expect(order.orderedSqFt).toBeCloseTo(472.5, 8);
    expect(order.exactPallets).toBeCloseTo(1.05, 8);
    expect(order.palletsToOrder).toBe(2);
    expect(order.exactPieces).toBeCloseTo(47.25, 8);
    expect(order.piecesToOrder).toBe(48);
    expect(order.partialPalletNote).toMatch(/5% full/);
    expect(summarizeSod(order)).toBe(
      "About 472.5 square feet of sod with a 5% allowance. That is 1.05 pallets at 450 sq ft (2 to order) and 48 rolls at 10 sq ft.",
    );
    expect(order.costs[0]?.text).toContain("$236.25");
  });

  it("keeps an exact pallet on the nose when there is no allowance", () => {
    const order = unwrap(
      sodOrderFromFields({
        unitSystem: "us",
        shape: "rectangle",
        primary: "30",
        secondary: "15",
        allowancePercent: "0",
        sqFtPerPallet: "450",
        sqFtPerPiece: "10",
        pieceName: "rolls",
        pricePerSqFt: "",
        pricePerPallet: "280",
      }),
    );
    expect(order.palletsToOrder).toBe(1);
    expect(order.piecesToOrder).toBe(45);
    expect(order.partialPalletNote).toBeNull();
    expect(summarizeSod(order)).toContain("1 pallet at 450 sq ft");
    expect(order.costs[0]?.text).toContain("$280.00");
  });
});

describe("validation", () => {
  it("names the missing field", () => {
    const missing = volumeOrderFromFields({
      unitSystem: "us",
      shape: "rectangle",
      primary: "",
      secondary: "10",
      depth: "2",
      density: "100",
      densityUnit: "lb-per-cu-ft",
      allowancePercent: "10",
      bags: [],
      ...emptyPrices,
    });
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.field).toBe("primary");
  });

  it("rejects a negative depth, a bad allowance, and a bad price", () => {
    const negative = unwrapError({
      unitSystem: "us",
      shape: "rectangle",
      primary: "10",
      secondary: "10",
      depth: "-1",
      density: "100",
      densityUnit: "lb-per-cu-ft",
      allowancePercent: "0",
      bags: [],
      ...emptyPrices,
    });
    expect(negative.field).toBe("depth");

    const allowance = unwrapError({
      unitSystem: "us",
      shape: "rectangle",
      primary: "10",
      secondary: "10",
      depth: "2",
      density: "100",
      densityUnit: "lb-per-cu-ft",
      allowancePercent: "150",
      bags: [],
      ...emptyPrices,
    });
    expect(allowance.field).toBe("allowance");

    const price = unwrapError({
      unitSystem: "us",
      shape: "rectangle",
      primary: "10",
      secondary: "10",
      depth: "2",
      density: "100",
      densityUnit: "lb-per-cu-ft",
      allowancePercent: "0",
      bags: gravelBags,
      pricePerCubicYard: "-5",
      pricePerShortTon: "",
      pricePerBag: "",
      priceBagId: "",
    });
    expect(price.field).toBe("pricePerCubicYard");
  });
});

describe("presets and labels", () => {
  it("keeps the published planning densities", () => {
    expect(presetById(gravelPresets, "pea-gravel").poundsPerCubicFoot).toBe(100);
    expect(presetById(gravelPresets, "crushed-stone").poundsPerCubicFoot).toBe(105);
    expect(presetById(gravelPresets, "river-rock").poundsPerCubicFoot).toBe(100);
    expect(presetById(mulchPresets, "shredded-hardwood").poundsPerCubicFoot).toBe(22);
    expect(presetById(soilPresets, "screened-topsoil").poundsPerCubicFoot).toBe(80);
    expect(presetById(soilPresets, "fill-dirt").poundsPerCubicFoot).toBe(76);
    for (const preset of [...gravelPresets, ...mulchPresets, ...soilPresets]) {
      expect(preset.poundsPerCubicFoot).toBeGreaterThan(0);
      expect(preset.basis.length).toBeGreaterThan(20);
      expect(preset.publishedRange.length).toBeGreaterThan(3);
    }
  });

  it("renames the fields for a circle measured in centimeters", () => {
    const labels = fieldLabels("circle", "metric");
    expect(labels.primary).toBe("Diameter (meters)");
    expect(labels.depth).toBe("Depth (centimeters)");
    expect(labels.density).toBe("Density (kg/cu m)");
    expect(labels.secondaryHidden).toBe(true);
    expect(fieldLabels("triangle", "us").secondary).toBe("Height (feet)");
  });
});

describe("tons, bags, and sod pallets", () => {
  it("converts dry crushed stone tons into yards and coverage", () => {
    const density = 105;
    expect(cubicYardsFromShortTons(1, density)).toBeCloseTo(2000 / 2835, 10);
    expect(squareFeetFromShortTons(1, density, 2)).toBeCloseTo((162 * 2000) / 2835, 8);
    expect(squareFeetFromShortTons(1, density, 3)).toBeCloseTo((108 * 2000) / 2835, 8);
    expect(squareFeetFromShortTons(1, density, 4)).toBeCloseTo((81 * 2000) / 2835, 8);
    expect(cubicYardsFromShortTons(6, density)).toBeCloseTo(12000 / 2835, 8);
    expect(squareFeetFromShortTons(6, density, 3)).toBeCloseTo((6 * 108 * 2000) / 2835, 8);
    expect(cubicYardsFromShortTons(20, density)).toBeCloseTo(40000 / 2835, 8);
    expect(squareFeetFromShortTons(20, density, 2)).toBeCloseTo((20 * 162 * 2000) / 2835, 8);
    expect(squareFeetFromShortTons(20, density, 4)).toBeCloseTo((20 * 81 * 2000) / 2835, 8);
  });

  it("covers round areas for pea gravel and wet gravel at 3 inches", () => {
    expect(squareFeetFromShortTons(1, 100, 3)).toBeCloseTo(80, 8);
    expect(squareFeetFromShortTons(1, 125, 3)).toBeCloseTo(64, 8);
  });

  it("converts screened topsoil at 80 lb/cu ft into exact ton coverage", () => {
    expect(poundsPerCubicYard(80)).toBe(2160);
    expect(tonsPerCubicYard(80)).toBeCloseTo(1.08, 10);
    expect(cubicYardsFromShortTons(1, 80)).toBeCloseTo(2000 / 2160, 10);
    expect(squareFeetFromShortTons(1, 80, 2)).toBeCloseTo(150, 8);
    expect(squareFeetFromShortTons(1, 80, 3)).toBeCloseTo(100, 8);
    expect(squareFeetFromShortTons(1, 80, 4)).toBeCloseTo(75, 8);
    expect(poundsPerCubicYard(65)).toBe(1755);
    expect(poundsPerCubicYard(76)).toBe(2052);
    expect(poundsPerCubicYard(100)).toBe(2700);
  });

  it("converts mulch bags with bags times cubic feet divided by 27", () => {
    expect(bagsToCubicYards(10, 2)).toBeCloseTo(20 / 27, 10);
    expect(bagsToCubicYards(50, 2)).toBeCloseTo(100 / 27, 10);
    expect(bagsToCubicYards(100, 2)).toBeCloseTo(200 / 27, 10);
    expect(bagsToCubicYards(10, 3)).toBeCloseTo(30 / 27, 10);
    expect(bagsToCubicYards(50, 3)).toBeCloseTo(150 / 27, 10);
    expect(bagsToCubicYards(100, 3)).toBeCloseTo(300 / 27, 10);
    expect(bagsToCubicYards(100, 1.5)).toBeCloseTo(150 / 27, 10);
    expect(cubicYardsToExactBags(1, 2)).toBeCloseTo(13.5, 10);
    expect(cubicYardsToExactBags(1, 3)).toBe(9);
    expect(cubicYardsToExactBags(1, 1.5)).toBe(18);
    expect(poundsPerCubicYard(22)).toBe(594);
    expect(poundsPerCubicYard(15)).toBe(405);
    expect(poundsPerCubicYard(30)).toBe(810);
    expect(poundsPerCubicYard(10)).toBe(270);
    expect(poundsPerCubicYard(20)).toBe(540);
  });

  it("counts rolls and slabs from pallet square feet", () => {
    const slab = (16 * 24) / 144;
    expect(slab).toBeCloseTo(8 / 3, 10);
    expect(450 / 10).toBe(45);
    expect(400 / 10).toBe(40);
    expect(500 / 10).toBe(50);
    expect(150 * slab).toBe(400);
    expect(450 / slab).toBeCloseTo(168.75, 8);
    expect(10 * 3).toBe(30);
    expect(10 * 5).toBe(50);
    expect(450 * 3).toBe(1350);
    expect(450 * 5).toBe(2250);
    expect(1350 / POUNDS_PER_SHORT_TON).toBeCloseTo(0.675, 8);
    expect(2250 / POUNDS_PER_SHORT_TON).toBeCloseTo(1.125, 8);
  });

  it("estimates pallets and rolls from an area and a waste percent", () => {
    const order = unwrap(
      calculateAreaSodOrder({
        areaSqFt: 1000,
        allowance: 0.05,
        sqFtPerPallet: 450,
        sqFtPerPiece: 10,
      }),
    );
    expect(order.orderedSqFt).toBeCloseTo(1050, 8);
    expect(order.exactPallets).toBeCloseTo(1050 / 450, 8);
    expect(order.palletsToOrder).toBe(3);
    expect(order.exactPieces).toBeCloseTo(105, 8);
    expect(order.piecesToOrder).toBe(105);
    expect(order.steps[0]).toBe("Area = 1,000 sq ft.");

    const fields = unwrap(
      areaSodOrderFromFields({
        area: "450",
        allowancePercent: "0",
        sqFtPerPallet: "450",
        sqFtPerPiece: "10",
        pieceName: "rolls",
      }),
    );
    expect(fields.palletsToOrder).toBe(1);
    expect(fields.piecesToOrder).toBe(45);
  });

  it("converts 100 bags, one yard, and a 108 square foot bed", () => {
    const fromBags = unwrap(
      calculateMulchBags({ mode: "bags-to-yards", cubicFeetPerBag: 2, bags: 100 }),
    );
    expect(fromBags.cubicFeet).toBeCloseTo(200, 8);
    expect(fromBags.cubicYards).toBeCloseTo(200 / 27, 8);

    const fromYards = unwrap(
      calculateMulchBags({ mode: "yards-to-bags", cubicFeetPerBag: 2, cubicYards: 1 }),
    );
    expect(fromYards.exactBags).toBeCloseTo(13.5, 8);
    expect(fromYards.bagsToOrder).toBe(14);

    const fromArea = unwrap(
      calculateMulchBags({
        mode: "area-to-bags",
        cubicFeetPerBag: 3,
        areaSqFt: 108,
        depthInches: 3,
        allowance: 0,
      }),
    );
    expect(fromArea.cubicYards).toBeCloseTo(1, 8);
    expect(fromArea.bagsToOrder).toBe(9);

    const typed = unwrap(
      mulchBagsFromFields({
        mode: "bags-to-yards",
        bagSize: "2",
        bags: "100",
        yards: "",
        area: "",
        depth: "",
        allowancePercent: "0",
      }),
    );
    expect(typed.cubicYards).toBeCloseTo(200 / 27, 8);
  });

  it("covers about 76 square feet with one ton of crushed stone at 3 inches", () => {
    const order = unwrap(
      calculateGravelCover({
        shortTons: 1,
        depthInches: 3,
        poundsPerCubicFoot: 105,
        pathWidthFeet: 10,
      }),
    );
    expect(order.cubicFeet).toBeCloseTo(2000 / 105, 8);
    expect(order.cubicYards).toBeCloseTo(2000 / 2835, 8);
    expect(order.areaSqFt).toBeCloseTo((108 * 2000) / 2835, 8);
    expect(order.areaSqM).toBeCloseTo(order.areaSqFt * METERS_PER_FOOT ** 2, 8);
    expect(order.pathLengthFeet).toBeCloseTo(order.areaSqFt / 10, 8);
    expect(presetById(gravelCoverPresets, "limestone-driveway").poundsPerCubicFoot).toBe(110);

    const typed = unwrap(
      gravelCoverFromFields({
        tons: "5",
        depth: "2",
        density: "105",
        pathWidth: "10",
      }),
    );
    expect(typed.areaSqFt).toBeCloseTo(squareFeetFromShortTons(5, 105, 2), 8);
  });

  it("weighs one damp hardwood yard and a stack of 2 cubic foot bags", () => {
    const hardwood = mulchWeightPresetById("hardwood-bark");
    expect(mulchWeightDensity(hardwood, "damp")).toBe(22);
    expect(mulchWeightPresets).toHaveLength(6);

    const yard = unwrap(
      calculateMulchWeight({
        mode: "yards",
        cubicYards: 1,
        poundsPerCubicFoot: 22,
      }),
    );
    expect(yard.pounds).toBeCloseTo(594, 8);
    expect(yard.shortTons).toBeCloseTo(594 / 2000, 8);
    expect(yard.fitsOneTrip).toBe(true);
    expect(yard.trips).toBe(1);

    const wet = unwrap(
      calculateMulchWeight({
        mode: "yards",
        cubicYards: 1,
        poundsPerCubicFoot: 30,
      }),
    );
    expect(wet.pounds).toBeCloseTo(810, 8);
    expect(wet.fitsOneTrip).toBe(true);

    const twoYards = unwrap(
      calculateMulchWeight({
        mode: "yards",
        cubicYards: 2,
        poundsPerCubicFoot: 22,
      }),
    );
    expect(twoYards.pounds).toBeCloseTo(1188, 8);
    expect(twoYards.trips).toBe(1);

    const twoWetYards = unwrap(
      calculateMulchWeight({
        mode: "yards",
        cubicYards: 2,
        poundsPerCubicFoot: 30,
      }),
    );
    expect(twoWetYards.pounds).toBeCloseTo(1620, 8);
    expect(twoWetYards.fitsOneTrip).toBe(false);
    expect(twoWetYards.trips).toBe(2);

    const bags = unwrap(
      mulchWeightFromFields({
        mode: "bags",
        yards: "",
        bags: "14",
        bagSize: "2",
        density: "22",
      }),
    );
    expect(bags.cubicFeet).toBeCloseTo(28, 8);
    expect(bags.pounds).toBeCloseTo(616, 8);
    expect(bags.bagPounds).toBeCloseTo(44, 8);
  });

  it("weighs sod from square feet, rolls, and pallets on the 3 to 5 pound band", () => {
    expect(SOD_POUNDS_PER_SQ_FT_LIGHT).toBe(3);
    expect(SOD_POUNDS_PER_SQ_FT_TYPICAL).toBe(4);
    expect(SOD_POUNDS_PER_SQ_FT_HEAVY).toBe(5);
    expect(sodWeightPresets).toHaveLength(3);
    expect(sodWeightPresetById("typical").poundsPerSqFt).toBe(4);

    const pallet = unwrap(
      calculateSodWeight({
        mode: "pallets",
        pallets: 1,
        sqFtPerPallet: 450,
        poundsPerSqFt: 4,
      }),
    );
    expect(pallet.squareFeet).toBeCloseTo(450, 8);
    expect(pallet.pounds).toBeCloseTo(1800, 8);
    expect(pallet.lightPounds).toBeCloseTo(1350, 8);
    expect(pallet.heavyPounds).toBeCloseTo(2250, 8);
    expect(pallet.shortTons).toBeCloseTo(0.9, 8);
    expect(pallet.fitsOneTrip).toBe(false);
    expect(pallet.trips).toBe(2);

    const rolls = unwrap(
      sodWeightFromFields({
        mode: "rolls",
        area: "",
        rolls: "45",
        pallets: "",
        piece: "10",
        pallet: "",
        rate: "4",
      }),
    );
    expect(rolls.squareFeet).toBeCloseTo(450, 8);
    expect(rolls.pounds).toBeCloseTo(1800, 8);

    const area = unwrap(
      calculateSodWeight({
        mode: "area",
        areaSqFt: 1000,
        poundsPerSqFt: 5,
      }),
    );
    expect(area.pounds).toBeCloseTo(5000, 8);
    expect(area.lightPounds).toBeCloseTo(3000, 8);
    expect(area.heavyPounds).toBeCloseTo(5000, 8);
    expect(summarizeSodWeight(pallet)).toContain("1 pallet");

    const zeroArea = calculateSodWeight({
      mode: "area",
      areaSqFt: 0,
      poundsPerSqFt: 4,
    });
    expect(zeroArea.ok).toBe(false);
    if (!zeroArea.ok) expect(zeroArea.error).toBe("Enter an area greater than zero.");
  });

  it("converts cubic yards of gravel to short tons by density", () => {
    expect(presetById(gravelYardPresets, "wet-gravel").poundsPerCubicFoot).toBe(125);
    expect(tonsPerCubicYard(100)).toBeCloseTo(1.35, 10);
    expect(tonsPerCubicYard(105)).toBeCloseTo(1.4175, 10);
    expect(tonsPerCubicYard(125)).toBeCloseTo(1.6875, 10);
    expect(poundsPerCubicYard(105)).toBe(2835);

    const yard = unwrap(
      calculateGravelYard({
        mode: "yards-to-tons",
        cubicYards: 1,
        poundsPerCubicFoot: 105,
      }),
    );
    expect(yard.cubicFeet).toBeCloseTo(27, 8);
    expect(yard.pounds).toBeCloseTo(2835, 8);
    expect(yard.shortTons).toBeCloseTo(1.4175, 10);
    expect(yard.tonsPerYard).toBeCloseTo(1.4175, 10);

    const pea = unwrap(
      gravelYardFromFields({
        mode: "yards-to-tons",
        yards: "2",
        tons: "",
        density: "100",
      }),
    );
    expect(pea.shortTons).toBeCloseTo(2.7, 10);
    expect(pea.pounds).toBeCloseTo(5400, 8);

    const back = unwrap(
      calculateGravelYard({
        mode: "tons-to-yards",
        shortTons: 1.4175,
        poundsPerCubicFoot: 105,
      }),
    );
    expect(back.cubicYards).toBeCloseTo(1, 8);
    expect(summarizeGravelYard(back)).toContain("1 cubic yard from");
  });
});

function unwrapError(fields: Parameters<typeof volumeOrderFromFields>[0]) {
  const result = volumeOrderFromFields(fields);
  if (result.ok) throw new Error("expected a failure");
  return result;
}
