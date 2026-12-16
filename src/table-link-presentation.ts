export type TableLink = { urlField: string; label?: string };

export function columnLinkPresentation(
  field: string,
  projectedLinks: Record<string, TableLink> | undefined,
  hiddenColumns: string[] | undefined,
) {
  return {
    link: projectedLinks?.[field],
    hidden: Boolean(hiddenColumns?.includes(field)),
  };
}

export function webUrl(value: unknown) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value.trim()))
    return undefined;
  try {
    const url = new URL(value.trim());
    if (url.hostname && !url.username && !url.password) return url.href;
  } catch {
    return undefined;
  }
}
