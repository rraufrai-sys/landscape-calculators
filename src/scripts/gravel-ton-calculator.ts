import { formatNumber, gravelCoverFromFields, summarizeGravelCover } from "../lib/calc";

const FIELD_NAMES = ["tons", "depth", "density", "pathWidth"] as const;
const DEPTH_PRESETS = ["1", "2", "3", "4"] as const;
const DASH = "—";

interface PresetConfig {
  id: string;
  name: string;
  poundsPerCubicFoot: number;
  guidance: string;
}

export function bindGravelTonCalculators(root: ParentNode = document): void {
  for (const calculator of root.querySelectorAll<HTMLElement>("[data-calculator='gravel-ton']")) {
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
    if (target instanceof HTMLInputElement && target.name === "depthPreset") {
      applyDepthPreset(form);
    }
    if (target instanceof HTMLInputElement && target.name === "depth") {
      syncDepthPreset(form);
    }
    if (target instanceof HTMLInputElement && target.name === "density") {
      markCustomDensity(root, form, presets);
    }
    render(root, form);
  };

  form.addEventListener("input", onEdit);
  form.addEventListener("change", onEdit);
  form.addEventListener("submit", onEdit);
  applyPreset(root, form, presets, false);
  render(root, form);
}

function applyPreset(
  root: HTMLElement,
  form: HTMLFormElement,
  presets: PresetConfig[],
  replaceDensity: boolean,
): void {
  const preset = presets.find((item) => item.id === value(form, "preset"));
  if (!preset) return;
  const guidance = root.querySelector("[data-preset-guidance]");
  setText(guidance, preset.guidance);
  if (replaceDensity) {
    const density = input(form, "density");
    if (density) density.value = String(preset.poundsPerCubicFoot);
  }
  markCustomDensity(root, form, presets);
}

function applyDepthPreset(form: HTMLFormElement): void {
  const preset = value(form, "depthPreset");
  if (preset === "custom") return;
  const depth = input(form, "depth");
  if (depth && DEPTH_PRESETS.includes(preset as (typeof DEPTH_PRESETS)[number])) {
    depth.value = preset;
  }
}

function syncDepthPreset(form: HTMLFormElement): void {
  const depth = value(form, "depth").trim();
  const match = DEPTH_PRESETS.find((preset) => preset === depth);
  const radios = form.elements.namedItem("depthPreset");
  if (!(radios instanceof RadioNodeList)) return;
  for (const radio of radios) {
    if (radio instanceof HTMLInputElement) {
      radio.checked = match ? radio.value === match : radio.value === "custom";
    }
  }
}

function markCustomDensity(root: HTMLElement, form: HTMLFormElement, presets: PresetConfig[]): void {
  const preset = presets.find((item) => item.id === value(form, "preset"));
  const note = root.querySelector<HTMLElement>("[data-density-custom]");
  if (!note || !preset) return;
  const density = Number(value(form, "density"));
  note.hidden = Number.isFinite(density) && Math.abs(density - preset.poundsPerCubicFoot) < 0.001;
}

function render(root: HTMLElement, form: HTMLFormElement): void {
  const result = gravelCoverFromFields({
    tons: value(form, "tons"),
    depth: value(form, "depth"),
    density: value(form, "density"),
    pathWidth: value(form, "pathWidth"),
  });

  clearInvalid(form);
  const summary = root.querySelector("[data-out='summary']");
  const note = root.querySelector<HTMLElement>("[data-out='path-note']");
  if (!result.ok) {
    summary?.classList.add("is-error");
    setText(summary, result.error);
    markInvalid(form, result.field);
    for (const key of ["sqft", "sqm", "yards", "feet", "length", "pounds"]) {
      setText(root.querySelector(`[data-out='${key}']`), DASH);
    }
    if (note) {
      note.hidden = true;
      setText(note, "");
    }
    setSteps(root.querySelector("[data-out='steps']"), []);
    return;
  }

  summary?.classList.remove("is-error");
  setText(summary, summarizeGravelCover(result.value));
  setText(root.querySelector("[data-out='sqft']"), formatNumber(result.value.areaSqFt, 1));
  setText(root.querySelector("[data-out='sqm']"), formatNumber(result.value.areaSqM, 2));
  setText(root.querySelector("[data-out='yards']"), formatNumber(result.value.cubicYards, 2));
  setText(root.querySelector("[data-out='feet']"), formatNumber(result.value.cubicFeet, 2));
  setText(root.querySelector("[data-out='length']"), formatNumber(result.value.pathLengthFeet, 1));
  setText(root.querySelector("[data-out='pounds']"), formatNumber(result.value.pounds, 0));
  if (note) {
    note.hidden = false;
    setText(
      note,
      `At ${formatNumber(result.value.pathWidthFeet, 2)} feet wide, this covers about ${formatNumber(result.value.pathLengthFeet, 1)} feet of path or driveway.`,
    );
  }
  setSteps(root.querySelector("[data-out='steps']"), result.value.steps);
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
