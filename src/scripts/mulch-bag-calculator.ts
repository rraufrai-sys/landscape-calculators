import { formatNumber, mulchBagsFromFields, summarizeMulchBags, type MulchBagMode } from "../lib/calc";

const FIELD_NAMES = ["bags", "yards", "area", "depth", "allowance"] as const;
const DASH = "—";

export function bindMulchBagCalculators(root: ParentNode = document): void {
  for (const calculator of root.querySelectorAll<HTMLElement>("[data-calculator='mulch-bags']")) {
    bindOne(calculator);
  }
}

function bindOne(root: HTMLElement): void {
  const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
  if (!form) return;

  const onEdit = (event: Event) => {
    event.preventDefault();
    applyMode(root, form);
    render(root, form);
  };

  form.addEventListener("input", onEdit);
  form.addEventListener("change", onEdit);
  form.addEventListener("submit", onEdit);
  applyMode(root, form);
  render(root, form);
}

function applyMode(root: HTMLElement, form: HTMLFormElement): void {
  const mode = readMode(form);
  for (const panel of root.querySelectorAll<HTMLElement>("[data-panel]")) {
    panel.hidden = panel.dataset.panel !== mode;
  }
}

function render(root: HTMLElement, form: HTMLFormElement): void {
  const mode = readMode(form);
  const result = mulchBagsFromFields({
    mode,
    bagSize: value(form, "bagSize"),
    bags: value(form, "bags"),
    yards: value(form, "yards"),
    area: value(form, "area"),
    depth: value(form, "depth"),
    allowancePercent: mode === "area-to-bags" ? value(form, "allowance") : "0",
  });

  clearInvalid(form);
  const summary = root.querySelector("[data-out='summary']");
  if (!result.ok) {
    summary?.classList.add("is-error");
    setText(summary, result.error);
    markInvalid(form, result.field);
    for (const key of ["yards", "feet", "exact-bags", "bags"]) {
      setText(root.querySelector(`[data-out='${key}']`), DASH);
    }
    setSteps(root.querySelector("[data-out='steps']"), []);
    return;
  }

  summary?.classList.remove("is-error");
  setText(summary, summarizeMulchBags(result.value));
  setText(root.querySelector("[data-out='yards']"), formatNumber(result.value.cubicYards, 2));
  setText(root.querySelector("[data-out='feet']"), formatNumber(result.value.cubicFeet, 2));
  setText(root.querySelector("[data-out='exact-bags']"), formatNumber(result.value.exactBags, 2));
  setText(root.querySelector("[data-out='bags']"), formatNumber(result.value.bagsToOrder, 0));
  setSteps(root.querySelector("[data-out='steps']"), result.value.steps);
}

function readMode(form: HTMLFormElement): MulchBagMode {
  const mode = value(form, "mode");
  if (mode === "yards-to-bags" || mode === "area-to-bags") return mode;
  return "bags-to-yards";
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
