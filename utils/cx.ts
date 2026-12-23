type ClassValue = string | false | null | undefined;

/** Joins conditional class names. Component styling lives in styles/*.css, so no Tailwind conflict merging is needed. */
export function cx(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(" ");
}
