export interface Tool {
  href: string;
  name: string;
  shortName: string;
  summary: string;
  detail: string;
}

export const tools: readonly Tool[] = [
  {
    href: "/gravel-calculator/",
    name: "Gravel calculator",
    shortName: "Gravel",
    summary: "Cubic yards, cubic feet, short tons, and bags.",
    detail:
      "Pea gravel, crushed stone, and river rock, with a density you can replace with the figure on your supplier’s ticket.",
  },
  {
    href: "/mulch-calculator/",
    name: "Mulch calculator",
    shortName: "Mulch",
    summary: "Cubic yards plus 2 and 3 cubic foot bags.",
    detail:
      "Bed coverage at a 2 to 4 inch depth, with bag counts for the sizes sold at US garden centers.",
  },
  {
    href: "/topsoil-calculator/",
    name: "Topsoil calculator",
    shortName: "Topsoil",
    summary: "Cubic yards, short tons, and bags of soil.",
    detail:
      "Screened topsoil, garden mix, and fill dirt for beds, raised beds, and lawn topdressing.",
  },
  {
    href: "/sod-calculator/",
    name: "Sod calculator",
    shortName: "Sod",
    summary: "Square feet, pallets, and rolls.",
    detail:
      "Order area with a waste allowance, using a pallet size and roll size you can change to match the farm.",
  },
  {
    href: "/how-much-does-a-pallet-of-sod-cover/",
    name: "Pallet of sod coverage",
    shortName: "Sod pallet",
    summary: "Square feet per pallet, then pallets and rolls for an area.",
    detail:
      "Typical pallet and roll sizes, plus a calculator that turns a square-foot lawn and a waste percent into pallets and rolls.",
  },
  {
    href: "/mulch-bags-to-cubic-yards/",
    name: "Mulch bags to cubic yards",
    shortName: "Mulch bags",
    summary: "1.5, 2, and 3 cubic foot bags, yards, and bed coverage.",
    detail:
      "Convert bags to cubic yards and back, or count bags for a bed at a depth you choose.",
  },
  {
    href: "/how-much-does-a-ton-of-gravel-cover/",
    name: "Ton of gravel coverage",
    shortName: "Gravel ton",
    summary: "Square feet and square meters from short tons, depth, and density.",
    detail:
      "Coverage for 1 to 20 tons at 1 to 4 inches, plus yards and cubic feet by gravel type.",
  },
  {
    href: "/how-much-does-a-yard-of-mulch-weigh/",
    name: "Yard of mulch weight",
    shortName: "Mulch weight",
    summary: "Pounds, short tons, and kilograms for yards or bags.",
    detail:
      "Dry, damp, and wet weights by mulch type, with a pickup payload check for hauling.",
  },
  {
    href: "/sod-weight-calculator/",
    name: "Sod weight calculator",
    shortName: "Sod weight",
    summary: "Pounds and short tons from square feet, rolls, or pallets.",
    detail:
      "Estimate sod weight from area, rolls, or pallets, using the 3 to 5 pound planning band.",
  },
  {
    href: "/how-many-tons-in-a-cubic-yard-of-gravel/",
    name: "Tons in a yard of gravel",
    shortName: "Gravel yard",
    summary: "Short tons per cubic yard, by gravel type.",
    detail:
      "Convert cubic yards of gravel to short tons, and tons back to yards, at the density of each stone.",
  },
] as const;
