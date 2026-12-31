import { parseCsv } from "./csv";
import { readTime } from "./time";

/** One thing the app wants from the file. */
export type ImportField<K extends string = string> = {
  key: K;
  label: string;
  required?: boolean;
  /** "time" becomes milliseconds in the app's zone. */
  type?: "text" | "number" | "time";
  /** Other headings the same thing goes under. Capitals, spaces and punctuation do not matter. */
  synonyms?: readonly string[];
};
export type ImportValues<K extends string = string> = Record<K, string | number | null>;
export type ImportRow<K extends string = string> = {
  /** The line in the file, with the headings as line 1. */
  line: number;
  values: ImportValues<K>;
  errors: string[];
};
export type Mapping<K extends string = string> = Record<K, number | null>;
export type Table = { headings: string[]; rows: unknown[][] };

const filled = (v: unknown) => v !== null && v !== undefined && String(v).trim() !== "";
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

/** Excel in Sweden often saves CSV in an older alphabet, where å, ä and ö otherwise turn into question marks. */
export function decode(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

/** The first row is the headings. Null when there is nothing under them. */
export function toTable(cells: readonly (readonly unknown[])[]): Table | null {
  const [head, ...rest] = cells;
  const rows = rest.filter((r) => r.some(filled)).map((r) => [...r]);
  if (!head || rows.length === 0) return null;
  return { headings: head.map((h, i) => (filled(h) ? String(h).trim() : `#${i + 1}`)), rows };
}
export const readCsvFile = async (file: File) => toTable(parseCsv(decode(await file.arrayBuffer())));

/** Which column each field most likely is in. A column is used once. */
export function guessMapping<K extends string>(
  headings: readonly string[],
  fields: readonly ImportField<K>[],
): Mapping<K> {
  const names = headings.map(plain);
  const taken = new Set<number>();
  const mapping = {} as Mapping<K>;
  for (const f of fields) {
    const at = [f.label, f.key, ...(f.synonyms ?? [])]
      .map((s) => names.findIndex((n, i) => !taken.has(i) && n !== "" && n === plain(s)))
      .find((i) => i >= 0);
    mapping[f.key] = at ?? null;
    if (at !== undefined) taken.add(at);
  }
  return mapping;
}

/** "6 240,50 kr", "6,240.50" and 6240.5 are the same number. A single comma is a decimal sign, as in Swedish. */
export function readNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  let s = value.replace(/[\s'’]|kr|sek|€|\$/gi, "").replace("−", "-");
  const comma = s.lastIndexOf(",");
  const dot = s.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) s = comma > dot ? s.replace(/\./g, "") : s.replace(/,/g, "");
  else if (s.split(",").length > 2) s = s.replace(/,/g, "");
  s = s.replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

export function readRows<K extends string>(
  table: Table,
  fields: readonly ImportField<K>[],
  mapping: Mapping<K>,
  say: { missing: (label: string) => string; invalid: (label: string) => string },
  /** The app's own rules, such as "ends before it starts". Runs on rows that are otherwise right. */
  check?: (values: ImportValues<K>) => readonly string[],
): ImportRow<K>[] {
  return table.rows.map((row, i) => {
    const values = {} as ImportValues<K>;
    const errors: string[] = [];
    for (const f of fields) {
      const column = mapping[f.key];
      const cell = column === null ? null : row[column];
      if (!filled(cell)) {
        values[f.key] = null;
        if (f.required) errors.push(say.missing(f.label));
        continue;
      }
      const value =
        f.type === "number"
          ? readNumber(cell)
          : f.type === "time"
            ? readTime(cell)
            : cell instanceof Date
              ? cell.toISOString().slice(0, 10)
              : String(cell).trim();
      values[f.key] = value;
      if (value === null) errors.push(say.invalid(f.label));
    }
    if (errors.length === 0 && check) errors.push(...check(values));
    return { line: i + 2, values, errors };
  });
}
