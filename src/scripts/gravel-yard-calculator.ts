import {
  formatNumber,
  gravelYardFromFields,
  summarizeGravelYard,
  type GravelYardMode,
} from "../lib/calc";

const FIELD_NAMES = ["yards", "tons", "density"] as const;
const DASH = "—";

interface PresetConfig {
  id: string;
  name: string;
  poundsPerCubicFoot: number;
  guidance: string;
}

export function bindGravelYardCalculators(root: ParentNode = document): void {
  for (const calculator of root.querySelectorAll<HTMLElement>("[data-calculator='gravel-yard']")) {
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
    if (target instanceof HTMLSelectElement && target.name === "preset") {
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
    const density = input(form, "density");
    if (density) density.value = String(preset.poundsPerCubicFoot);
  }
  markCustomDensity(root, form, presets);
}

function markCustomDensity(root: HTMLElement, form: HTMLFormElement, presets: PresetConfig[]): void {
  const preset = presets.find((item) => item.id === value(form, "preset"));
  const note = root.querySelector<HTMLElement>("[data-density-custom]");
  if (!note || !preset) return;
  const density = Number(value(form, "density"));
  note.hidden = Number.isFinite(density) && Math.abs(density - preset.poundsPerCubicFoot) < 0.001;
}

function render(root: HTMLElement, form: HTMLFormElement): void {
  const result = gravelYardFromFields({
    mode: readMode(form),
    yards: value(form, "yards"),
    tons: value(form, "tons"),
    density: value(form, "density"),
  });

  clearInvalid(form);
  const summary = root.querySelector("[data-out='summary']");
  if (!result.ok) {
    summary?.classList.add("is-error");
    setText(summary, result.error);
    markInvalid(form, result.field);
    for (const key of ["tons", "pounds", "kg", "yards", "feet", "tons-per-yard"]) {
      setText(root.querySelector(`[data-out='${key}']`), DASH);
    }
    setSteps(root.querySelector("[data-out='steps']"), []);
    return;
  }

  summary?.classList.remove("is-error");
  setText(summary, summarizeGravelYard(result.value));
  setText(root.querySelector("[data-out='tons']"), formatNumber(result.value.shortTons, 2));
  setText(root.querySelector("[data-out='pounds']"), formatNumber(result.value.pounds, 0));
  setText(root.querySelector("[data-out='kg']"), formatNumber(result.value.kilograms, 0));
  setText(root.querySelector("[data-out='yards']"), formatNumber(result.value.cubicYards, 2));
  setText(root.querySelector("[data-out='feet']"), formatNumber(result.value.cubicFeet, 2));
  setText(root.querySelector("[data-out='tons-per-yard']"), formatNumber(result.value.tonsPerYard, 2));
  setSteps(root.querySelector("[data-out='steps']"), result.value.steps);
}

function readMode(form: HTMLFormElement): GravelYardMode {
  return value(form, "mode") === "tons-to-yards" ? "tons-to-yards" : "yards-to-tons";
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
  const control = input(form, field);
  control?.setAttribute("aria-invalid", "true");
  control?.setAttribute("aria-errormessage", "calc-error");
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
