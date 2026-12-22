import {
  formatNumber,
  mulchWeightFromFields,
  summarizeMulchWeight,
  type MulchMoisture,
  type MulchWeightMode,
} from "../lib/calc";

const FIELD_NAMES = ["yards", "bags", "density"] as const;
const MOISTURES: readonly MulchMoisture[] = ["dry", "damp", "wet"];
const DASH = "—";

interface PresetConfig {
  id: string;
  name: string;
  poundsPerCubicFoot: Record<MulchMoisture, number>;
  guidance: string;
}

export function bindMulchWeightCalculators(root: ParentNode = document): void {
  for (const calculator of root.querySelectorAll<HTMLElement>("[data-calculator='mulch-weight']")) {
    bindOne(calculator);
  }
}

function bindOne(root: HTMLElement): void {
  const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
  if (!form) return;
  const presets = readPresets(form);

  const onEdit = (event: Event) => {
    event.preventDefault();
    const target = event.target;
    if (
      (target instanceof HTMLSelectElement && target.name === "preset") ||
      (target instanceof HTMLInputElement && target.name === "moisture")
    ) {
      applyPreset(root, form, presets, true);
    }
    if (target instanceof HTMLInputElement && target.name === "density") {
      markCustomDensity(root, form, presets);
    }
    applyMode(root, form);
    render(root, form);
  };

  form.addEventListener("input", onEdit);
  form.addEventListener("change", onEdit);
  form.addEventListener("submit", onEdit);
  applyPreset(root, form, presets, false);
  applyMode(root, form);
  render(root, form);
}

function applyMode(root: HTMLElement, form: HTMLFormElement): void {
  const mode = readMode(form);
  for (const panel of root.querySelectorAll<HTMLElement>("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== mode;
  }
}

function applyPreset(
  root: HTMLElement,
  form: HTMLFormElement,
  presets: PresetConfig[],
  replaceDensity: boolean,
): void {
  const preset = presets.find((item) => item.id === value(form, "preset"));
  if (!preset) return;
  setText(root.querySelector("[data-preset-guidance]"), preset.guidance);
  if (replaceDensity) {
    const moisture = readMoisture(form);
    const density = input(form, "density");
    if (density) density.value = String(preset.poundsPerCubicFoot[moisture]);
  }
  markCustomDensity(root, form, presets);
}

function markCustomDensity(root: HTMLElement, form: HTMLFormElement, presets: PresetConfig[]): void {
  const preset = presets.find((item) => item.id === value(form, "preset"));
  const note = root.querySelector<HTMLElement>("[data-density-custom]");
  if (!note || !preset) return;
  const expected = preset.poundsPerCubicFoot[readMoisture(form)];
  const density = Number(value(form, "density"));
  note.hidden = Number.isFinite(density) && Math.abs(density - expected) < 0.001;
}

function render(root: HTMLElement, form: HTMLFormElement): void {
  const mode = readMode(form);
  const result = mulchWeightFromFields({
    mode,
    yards: value(form, "yards"),
    bags: value(form, "bags"),
    bagSize: value(form, "bagSize"),
    density: value(form, "density"),
  });

  clearInvalid(form);
  const summary = root.querySelector("[data-out='summary']");
  const haul = root.querySelector<HTMLElement>("[data-out='haul']");
  if (!result.ok) {
    summary?.classList.add("is-error");
    setText(summary, result.error);
    markInvalid(form, result.field);
    for (const key of ["pounds", "tons", "kg", "yards", "feet", "trips"]) {
      setText(root.querySelector(`[data-out='${key}']`), DASH);
    }
    if (haul) {
      haul.hidden = true;
      setText(haul, "");
    }
    setSteps(root.querySelector("[data-out='steps']"), []);
    return;
  }

  summary?.classList.remove("is-error");
  setText(summary, summarizeMulchWeight(result.value));
  setText(root.querySelector("[data-out='pounds']"), formatNumber(result.value.pounds, 0));
  setText(root.querySelector("[data-out='tons']"), formatNumber(result.value.shortTons, 2));
  setText(root.querySelector("[data-out='kg']"), formatNumber(result.value.kilograms, 0));
  setText(root.querySelector("[data-out='yards']"), formatNumber(result.value.cubicYards, 2));
  setText(root.querySelector("[data-out='feet']"), formatNumber(result.value.cubicFeet, 2));
  setText(root.querySelector("[data-out='trips']"), formatNumber(result.value.trips, 0));
  if (haul) {
    haul.hidden = false;
    setText(haul, result.value.haulNote);
  }
  setSteps(root.querySelector("[data-out='steps']"), result.value.steps);
}

function readMode(form: HTMLFormElement): MulchWeightMode {
  return value(form, "mode") === "bags" ? "bags" : "yards";
}

function readMoisture(form: HTMLFormElement): MulchMoisture {
  const moisture = value(form, "moisture");
  return MOISTURES.includes(moisture as MulchMoisture) ? (moisture as MulchMoisture) : "damp";
}

function readPresets(form: HTMLFormElement): PresetConfig[] {
  try {
    const parsed = JSON.parse(form.dataset.config ?? "{}") as { presets?: PresetConfig[] };
    return parsed.presets ?? [];
  } catch {
    return [];
  }
}

function setSteps(list: HTMLOListElement | null, steps: string[]): void {
  if (!list) return;
  const current = Array.from(list.children).map((item) => item.textContent ?? "");
  if (current.length === steps.length && current.every((step, index) => step === steps[index])) return;
  list.replaceChildren(
    ...steps.map((step) => {
      const item = document.createElement("li");
      item.textContent = step;
      return item;
    }),
  );
}

function setText(node: Element | null, text: string): void {
  if (node && node.textContent !== text) node.textContent = text;
}

function clearInvalid(form: HTMLFormElement): void {
  for (const name of FIELD_NAMES) {
    input(form, name)?.removeAttribute("aria-invalid");
    input(form, name)?.removeAttribute("aria-errormessage");
  }
}

function markInvalid(form: HTMLFormElement, field: string | undefined): void {
  if (!field) return;
  const control = input(form, field === "bagSize" ? "bagSize" : field);
  if (control) {
    control.setAttribute("aria-invalid", "true");
    control.setAttribute("aria-errormessage", "calc-error");
    return;
  }
  const named = form.elements.namedItem(field);
  const radio = named instanceof RadioNodeList ? named[0] : named;
  if (radio instanceof HTMLInputElement) {
    radio.setAttribute("aria-invalid", "true");
    radio.setAttribute("aria-errormessage", "calc-error");
  }
}

function value(form: HTMLFormElement, name: string): string {
  const element = form.elements.namedItem(name);
  if (element instanceof RadioNodeList) return element.value;
  if (element instanceof HTMLInputElement || element instanceof HTMLSelectElement) return element.value;
  return "";
}

function input(form: HTMLFormElement, name: string): HTMLInputElement | null {
  const element = form.elements.namedItem(name);
  return element instanceof HTMLInputElement ? element : null;
}
