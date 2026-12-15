import {
  areaSodOrderFromFields,
  formatNumber,
  sodMeasureNote,
  summarizeSod,
} from "../lib/calc";

const FIELD_NAMES = ["area", "allowance", "pallet", "piece"] as const;
const DASH = "—";

export function bindSodPalletCalculators(root: ParentNode = document): void {
  for (const calculator of root.querySelectorAll<HTMLElement>("[data-calculator='sod-pallet']")) {
    bindOne(calculator);
  }
}

function bindOne(root: HTMLElement): void {
  const form = root instanceof HTMLFormElement ? root : root.querySelector("form");
  if (!form) return;

  const onEdit = (event: Event) => {
    event.preventDefault();
    render(root, form);
  };

  form.addEventListener("input", onEdit);
  form.addEventListener("change", onEdit);
  form.addEventListener("submit", onEdit);
  render(root, form);
}

function render(root: HTMLElement, form: HTMLFormElement): void {
  const result = areaSodOrderFromFields({
    area: value(form, "area"),
    allowancePercent: value(form, "allowance"),
    sqFtPerPallet: value(form, "pallet"),
    sqFtPerPiece: value(form, "piece"),
    pieceName: "rolls",
  });

  clearInvalid(form);
  const summary = root.querySelector("[data-out='summary']");
  const note = root.querySelector<HTMLElement>("[data-out='pallet-note']");
  if (!result.ok) {
    summary?.classList.add("is-error");
    setText(summary, result.error);
    markInvalid(form, result.field);
    for (const key of ["order-area", "pallets", "exact-pallets", "pieces"]) {
      setText(root.querySelector(`[data-out='${key}']`), DASH);
    }
    setText(root.querySelector("[data-out='measure']"), "");
    if (note) note.hidden = true;
    setSteps(root.querySelector("[data-out='steps']"), []);
    return;
  }

  summary?.classList.remove("is-error");
  setText(summary, summarizeSod(result.value));
  setText(root.querySelector("[data-out='order-area']"), formatNumber(result.value.orderedSqFt, 1));
  setText(root.querySelector("[data-out='pallets']"), formatNumber(result.value.palletsToOrder, 0));
  setText(root.querySelector("[data-out='exact-pallets']"), formatNumber(result.value.exactPallets, 2));
  setText(root.querySelector("[data-out='pieces']"), formatNumber(result.value.piecesToOrder, 0));
  setText(root.querySelector("[data-out='measure']"), sodMeasureNote(result.value));
  if (note) {
    note.hidden = result.value.partialPalletNote === null;
    if (result.value.partialPalletNote) setText(note, result.value.partialPalletNote);
  }
  setSteps(root.querySelector("[data-out='steps']"), result.value.steps);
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
