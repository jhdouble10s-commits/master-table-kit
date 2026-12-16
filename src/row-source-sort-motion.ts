const motionPreference = "(prefers-reduced-motion: reduce)";
const rowSelector = ".ag-grid-scrolling-container .ag-row[row-id]";

function readRenderedRows(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(rowSelector),
    (element) => ({
      element,
      id: element.getAttribute("row-id"),
      top: element.getBoundingClientRect().top,
    }),
  );
}

export function captureSortPositions(container: HTMLElement | null) {
  if (!container || window.matchMedia(motionPreference).matches) return null;
  return new Map(readRenderedRows(container).map(({ id, top }) => [id, top]));
}

export function animateSortedRows(
  container: HTMLElement,
  previous: Map<string | null, number>,
  fadeUnmoved = false,
) {
  if (window.matchMedia(motionPreference).matches) return [];
  return readRenderedRows(container).flatMap(({ element, id, top }) => {
    const previousTop = previous.get(id);
    if (previousTop === top && !fadeUnmoved) return [];
    // Translate independently of AG Grid's transform, which still controls the actual row position.
    const frames =
      previousTop === undefined || previousTop === top
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [{ translate: `0 ${previousTop - top}px` }, { translate: "0 0px" }];
    return [element.animate(frames, { duration: 350, easing: "ease-out" })];
  });
}
