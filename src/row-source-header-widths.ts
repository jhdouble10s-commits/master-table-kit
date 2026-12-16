const headerTextSelector = ".ag-header-cell-text";

export function measureHeaderWidths(
  container: HTMLElement,
  fields: readonly string[],
): Record<string, number> | null {
  const header = container.querySelector<HTMLElement>(
    ".ag-header-cell-sortable",
  );
  if (!header?.parentElement || !header.querySelector(headerTextSelector))
    return null;

  const probe = document.createElement("div");
  probe.setAttribute("aria-hidden", "true");
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none";

  // Reuse the grid's header markup so the measurement includes its font, padding and sort icon.
  const template = header.cloneNode(true) as HTMLElement;
  template.style.cssText = "position:static;width:max-content";
  template.querySelectorAll(".ag-sort-indicator-icon").forEach((icon) => {
    icon.classList.toggle(
      "ag-hidden",
      !icon.classList.contains("ag-sort-ascending-icon"),
    );
  });

  const samples = fields.map((field) => {
    const sample = template.cloneNode(true) as HTMLElement;
    const label = sample.querySelector(headerTextSelector);
    if (label) label.textContent = field;
    probe.append(sample);
    return sample;
  });

  header.parentElement.append(probe);
  const widths = Object.fromEntries(
    fields.map((field, index) => [
      field,
      Math.ceil(samples[index].getBoundingClientRect().width),
    ]),
  );
  probe.remove();
  return widths;
}
