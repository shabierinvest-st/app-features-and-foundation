import { FileUp } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "./button";
import { downloadCsv } from "./csv";
import { CheckDraw } from "./details";
import {
  type ImportField,
  type ImportValues,
  type Mapping,
  type Table,
  guessMapping,
  readCsvFile,
  readRows,
  toTable,
} from "./import-rows";
import { ProgressButton } from "./progress-button";
import { useWords } from "./texts";
import { fmtDate, fmtTime } from "./time";
import { Notice, Panel, Pill } from "./ui";

const WORDS = {
  sv: {
    choose: "Välj fil",
    change: "Tryck för att byta fil",
    csv: "CSV med en sak per rad och rubriker på första raden",
    excel: "CSV eller Excel (.xlsx) med en sak per rad och rubriker på första raden",
    example: "Ladda ner exempelfil",
    columns: "Stämmer kolumnerna?",
    optional: "(valfritt)",
    none: "Ingen kolumn",
    pick: (names: string) => `Välj kolumn för ${names}.`,
    check: "Kontrollera och importera",
    ready: (n: number) => `${n} att importera`,
    skipped: (n: number) => (n === 1 ? "1 rad med fel hoppas över" : `${n} rader med fel hoppas över`),
    line: (n: number) => `rad ${n}`,
    shown: (n: number, of: number) => `Här visas ${n} av ${of} rader. Alla rader utan fel importeras.`,
    cancel: "Avbryt",
    go: (n: number) => `Importera ${n}`,
    going: "Importerar…",
    empty: "Filen innehåller inga rader.",
    unreadable: "Filen kunde inte läsas.",
    oldExcel: "Filen går inte att läsa. Spara den som CSV och försök igen.",
    failed: "Importen misslyckades. Försök igen.",
    missing: (label: string) => `${label} saknas`,
    invalid: (label: string) => `${label} går inte att läsa`,
  },
  en: {
    choose: "Choose a file",
    change: "Tap to change the file",
    csv: "CSV with one thing per row and headings on the first row",
    excel: "CSV or Excel (.xlsx) with one thing per row and headings on the first row",
    example: "Download an example",
    columns: "Are the columns right?",
    optional: "(optional)",
    none: "No column",
    pick: (names: string) => `Choose a column for ${names}.`,
    check: "Check and import",
    ready: (n: number) => `${n} to import`,
    skipped: (n: number) => (n === 1 ? "1 row with errors is skipped" : `${n} rows with errors are skipped`),
    line: (n: number) => `row ${n}`,
    shown: (n: number, of: number) => `Showing ${n} of ${of} rows. Every row without errors is imported.`,
    cancel: "Cancel",
    go: (n: number) => `Import ${n}`,
    going: "Importing…",
    empty: "There are no rows in the file.",
    unreadable: "The file could not be read.",
    oldExcel: "That file cannot be read. Save it as CSV and try again.",
    failed: "The import failed. Try again.",
    missing: (label: string) => `${label} is missing`,
    invalid: (label: string) => `${label} cannot be read`,
  },
};
const PREVIEW = 10;

/**
 * Import from CSV or Excel: choose a file, see which column is what, see what is wrong, import. Nothing leaves the
 * browser before the last press. The database checks everything again: the page can be walked around.
 */
export function ImportFile<K extends string>({
  fields,
  onImport,
  check,
  readExcel,
  example,
}: {
  fields: readonly ImportField<K>[];
  /** Saves the rows, all or none, and answers with what happened, in words. */
  onImport: (rows: ImportValues<K>[], fileName: string) => Promise<ReactNode>;
  /** The app's own rules for a row, as messages. */
  check?: (values: ImportValues<K>) => readonly string[];
  /** Only with the package read-excel-file: `async (f) => (await import("read-excel-file/browser")).readSheet(f)`. */
  readExcel?: (file: File) => Promise<readonly (readonly unknown[])[]>;
  /** An example file to download: headings first. */
  example?: { name: string; rows: readonly (readonly (string | number)[])[] };
}) {
  const w = useWords(WORDS);
  const id = useId();
  const [file, setFile] = useState<{ name: string; table: Table } | null>(null);
  const [mapping, setMapping] = useState<Mapping<K> | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<ReactNode>(null);

  const reset = () => {
    setFile(null);
    setMapping(null);
  };
  async function open(chosen: File | undefined) {
    if (!chosen) return;
    setDone(null);
    reset();
    try {
      const excel = /\.xlsx$/i.test(chosen.name);
      if (/\.(xls|numbers|ods)$/i.test(chosen.name) || (excel && !readExcel)) {
        toast.error(w.oldExcel);
        return;
      }
      const table = excel && readExcel ? toTable(await readExcel(chosen)) : await readCsvFile(chosen);
      if (!table) {
        toast.error(w.empty);
        return;
      }
      setFile({ name: chosen.name, table });
      setMapping(guessMapping(table.headings, fields));
    } catch {
      toast.error(w.unreadable);
    }
  }

  const rows = file && mapping ? readRows(file.table, fields, mapping, w, check) : [];
  const right = rows.filter((r) => r.errors.length === 0);
  const wrong = rows.filter((r) => r.errors.length > 0);
  const unmapped = mapping ? fields.filter((f) => f.required && mapping[f.key] === null) : [];
  const show = (f: ImportField<K>, value: string | number | null) =>
    f.type === "time" && typeof value === "number" ? `${fmtDate(value)} ${fmtTime(value)}` : value;

  async function run() {
    if (!file || busy) return;
    setBusy(true);
    try {
      setDone(await onImport(right.map((r) => r.values), file.name));
      reset();
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : w.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fd-import">
      {done && (
        <Panel>
          <div role="status" className="fd-import-done">
            <CheckDraw />
            <div>{done}</div>
          </div>
        </Panel>
      )}
      <label className="fd-drop">
        <FileUp />
        <strong>{file ? file.name : w.choose}</strong>
        <span className="fd-muted">{file ? w.change : readExcel ? w.excel : w.csv}</span>
        <input
          type="file"
          accept={readExcel ? ".csv,.txt,.xlsx" : ".csv,.txt"}
          className="fd-sr"
          disabled={busy}
          onChange={(e) => {
            void open(e.target.files?.[0]);
            // The same file can be chosen again after it has been corrected.
            e.target.value = "";
          }}
        />
      </label>
      {example && !file && (
        <Button variant="ghost" onClick={() => void downloadCsv(example.rows, example.name)}>
          {w.example}
        </Button>
      )}

      {file && mapping && (
        <>
          <Panel title={w.columns}>
            <div className="fd-columns">
              {fields.map((f) => (
                <div key={f.key} className="fd-field">
                  <label htmlFor={`${id}${f.key}`}>
                    {f.label} {!f.required && <span className="fd-muted">{w.optional}</span>}
                  </label>
                  <select
                    id={`${id}${f.key}`}
                    className="fd-input"
                    value={mapping[f.key] ?? ""}
                    onChange={(e) =>
                      setMapping({
                        ...mapping,
                        [f.key]: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  >
                    <option value="">{w.none}</option>
                    {file.table.headings.map((h, i) => (
                      <option key={i} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              {unmapped.length > 0 && (
                <Notice tone="danger">{w.pick(unmapped.map((f) => f.label.toLowerCase()).join(", "))}</Notice>
              )}
            </div>
          </Panel>
          <Panel title={w.check}>
            <div className="fd-columns">
              <div className="fd-actions">
                <Pill tone="success">{w.ready(right.length)}</Pill>
                {wrong.length > 0 && <Pill tone="danger">{w.skipped(wrong.length)}</Pill>}
              </div>
            </div>
            <ul className="fd-preview">
              {/* What is wrong comes first: it is what someone can do something about. */}
              {[...wrong, ...right].slice(0, PREVIEW).map((r) => (
                <li key={r.line}>
                  <span>
                    {fields
                      .map((f) => show(f, r.values[f.key]))
                      .filter((v) => v !== null)
                      .join(" · ")}{" "}
                    <span className="fd-muted">{w.line(r.line)}</span>
                  </span>
                  {r.errors.length > 0 && <span className="fd-error">{r.errors.join(", ")}</span>}
                </li>
              ))}
            </ul>
            {rows.length > PREVIEW && <p className="fd-muted fd-more">{w.shown(PREVIEW, rows.length)}</p>}
            <div className="fd-panel-body">
              <div className="fd-actions">
                <ProgressButton
                  pending={busy}
                  busyLabel={w.going}
                  disabled={right.length === 0 || unmapped.length > 0}
                  onClick={() => void run()}
                >
                  {w.go(right.length)}
                </ProgressButton>
                <Button variant="outline" disabled={busy} onClick={reset}>
                  {w.cancel}
                </Button>
              </div>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
