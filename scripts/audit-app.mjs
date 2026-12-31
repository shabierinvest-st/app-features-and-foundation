#!/usr/bin/env node
/*
 * Reads an app's source and lists what the foundation and the legal pages must know: the stack, what is stored in the
 * browser, which outside services are used, and which columns look like personal data. It only reads and sends nothing.
 *   node audit-app.mjs [path to the app]
 * It finds what is written in the code, not what is configured elsewhere, so the list is a start and not proof.
 */
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(process.argv[2] ?? ".");
const SKIP = new Set(["node_modules", "dist", "build", ".git", ".output", ".vinxi", ".next", "coverage", "docs", "foundation"]);
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.isSymbolicLink()) continue;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (/\.(tsx?|jsx?|mjs|html|css|sql)$/.test(e.name) && !/\.(test|spec)\./.test(e.name))
      files.push({ name: path.relative(root, full), text: fs.readFileSync(full, "utf8") });
  }
})(root);

const read = (name) => {
  try {
    return fs.readFileSync(path.join(root, name), "utf8");
  } catch {
    return "";
  }
};
const code = files.filter((f) => !f.name.endsWith(".sql"));
const pkg = JSON.parse(read("package.json") || "{}");
const deps = { ...pkg.dependencies, ...pkg.devDependencies };
const show = (title, rows) => {
  console.log(`\n## ${title}`);
  const list = [...new Set(rows)].sort();
  console.log(list.length ? list.map((r) => `- ${r}`).join("\n") : "- nothing found");
};
const find = (pattern, from = code, say = (m, f) => `${m[1] ?? m[0]}  (${f.name})`) =>
  from.flatMap((f) => [...f.text.matchAll(pattern)].map((m) => say(m, f)));

const css = code.filter((f) => f.name.endsWith(".css")).map((f) => f.text).join("\n");
const card = /--card:\s*([^;]+);/.exec(css)?.[1];
show("Stack", [
  `React ${deps.react ?? "?"}, TypeScript ${deps.typescript ?? "?"}, Tailwind ${deps.tailwindcss ?? "none"}`,
  deps["@tanstack/react-router"]
    ? "Router: TanStack -> router.tanstack.tsx"
    : deps["react-router-dom"]
      ? "Router: react-router-dom -> router.react-router.tsx"
      : "Router: none of the two known ones, write router.tsx by hand",
  /^[\d.]+(deg)?\s+[\d.]+%/.test(card ?? "")
    ? "Tokens: bare HSL numbers -> tokens.hsl.css"
    : `Tokens: ${card ? "whole colours" : "no --card found"} -> tokens.color.css`,
  `Packages to install: ${
    ["lucide-react", "sonner", "@radix-ui/react-popover", "@radix-ui/react-dialog", "@radix-ui/react-switch", "@tanstack/react-query", "motion", "embla-carousel-react"]
      .filter((d) => !deps[d])
      .join(", ") || "none"
  }`,
]);
show("Already in the app: keep it, or replace it on purpose", [
  ...find(/\b(ThemeProvider|next-themes)\b/g),
  ...find(/<(Toaster|Sonner)\b/g),
  ...find(/\b(serviceWorker\.register)\b/g),
  ...files.filter((f) => /(privacy|integritet|terms|villkor|cookie|gdpr)/i.test(f.name)).map((f) => f.name),
  ...["public/sw.js", "public/manifest.json", "public/manifest.webmanifest", "public/site.webmanifest"].filter((f) => read(f)),
]);
/** What the foundation keeps for the app is written there and not in the app, so it is found by how it is used. */
const kept = [
  ...find(/<Favourite(?:Heart|Picks)\b[^>]*?\blist="([^"]+)"/g, code, (m) => `app.favourites.${m[1]}`),
  ...find(/\buseFavourites\(\s*["'`]([^"'`]+)/g, code, (m) => `app.favourites.${m[1]}`),
  ...find(/\b(?:useOwnOrder|saveOrder)\(\s*["'`]([^"'`]+)/g, code, (m) => `app.order.${m[1]}`),
  ...find(/\bsavedCopy(?:<[^(]*>)?\(\s*["'`]([^"'`]+)/g, code, (m) => m[1]),
];
show("Stored in the browser: each one goes into `storage` in legal/facts.ts", [
  ...find(/(?:(?:local|session)S|\bs)torage\.setItem\(\s*([^,)]+)/g),
  ...find(/document\.cookie\s*=\s*([^;\n]+)/g),
  ...find(/\b(indexedDB|persistQueryClient|zustand\/middleware|js-cookie|localforage)\b/g),
  ...kept,
  ...(deps["@supabase/supabase-js"] ? ["sb-…-auth-token: the sign-in itself (supabase-js)"] : []),
]);
const HARMLESS = /(^|\.)(w3\.org|schema\.org|localhost|example\.com|github\.com|reactjs\.org|tailwindcss\.com)$/;
show("Outside addresses: does the browser or the server send anything there?", [
  ...find(/https?:\/\/([\w.-]+\.[a-z]{2,})/gi).filter((row) => !HARMLESS.test(row.split("  ")[0])),
]);
const SERVICE = /stripe|paddle|resend|sendgrid|mailgun|twilio|posthog|amplitude|mixpanel|segment|gtag|google-analytics|googletagmanager|plausible|hotjar|clarity|fbq|pixel|sentry|intercom|crisp|openai|anthropic|ai-gateway|elevenlabs|mapbox|leaflet|firebase|onesignal/i;
show("Outside services: each one that gets personal data goes into `recipients`", [
  ...Object.keys(deps).filter((d) => SERVICE.test(d)).map((d) => `${d}  (package.json)`),
  ...find(new RegExp(`["'\`/.](${SERVICE.source})["'\`/.(]`, "gi")),
]);
const FIXED = /(?<!dark:)\b(?:bg-white|bg-black|text-black|(?:bg|text|border|ring|divide)-(?:gray|slate|zinc|neutral|stone)-\d+)\b/g;
show("Fixed colours that do not follow black mode: exchange them for the app's tokens", [
  ...code.flatMap((f) => {
    const hits = [...f.text.matchAll(FIXED)].length;
    return hits ? [`${f.name}: ${hits}`] : [];
  }),
]);
show("Asked of the phone", find(/\b(geolocation|getUserMedia|Notification\.requestPermission|clipboard\.read|navigator\.contacts|DeviceMotionEvent)\b/g));
const PERSONAL = /^(name|full_?name|first_?name|last_?name|.*e_?mail.*|.*phone.*|.*address.*|street|city|postal.*|zip.*|.*birth.*|.*personnummer.*|.*ssn.*|.*license.*|.*avatar.*|.*picture.*|.*photo.*|.*salary.*|.*wage.*|.*health.*|.*sick.*|.*gender.*|.*nationality.*|.*iban.*|.*bank.*|lat|lng|latitude|longitude|.*position.*|ip|.*ip_address|.*user_agent.*|.*message.*|.*note.*|.*comment.*|.*document.*|file.*|.*_file.*|.*hours.*|user_id|profile_id|.*_by|employee.*|customer.*)$/i;
const types = files.find((f) => /supabase\/types\.ts$/.test(f.name));
const personal = [];
if (types) {
  const rows = /^ {6}(\w+): \{\s*\n {8}Row: \{([\s\S]*?)\n {8}\}/gm;
  for (const [, table, body] of types.text.matchAll(rows)) {
    const columns = [...body.matchAll(/^\s+(\w+)\??:/gm)].map((m) => m[1]).filter((c) => PERSONAL.test(c));
    if (columns.length) personal.push(`${table}: ${columns.join(", ")}`);
  }
}
show(`Columns that look like personal data${types ? "" : " (no generated Supabase types found: read the database)"}: each kind goes into \`processing\``, personal);
show("Files people upload", find(/\.storage\s*\.?\s*from\(\s*([^)]+)\)/g));

const facts = read("src/foundation/legal/facts.ts");
if (facts) {
  const known = [...facts.matchAll(/key:\s*["'`]([^"'`]+)/g)].map((m) => m[1]);
  const constants = new Map(
    code.flatMap((f) => [...f.text.matchAll(/const\s+(\w+)\s*=\s*["'`]([^"'`]+)["'`]/g)].map((m) => [m[1], m[2]])),
  );
  const used = find(/(?:(?:local|session)S|\bs)torage\.setItem\(\s*([^,)]+)/g, code, (m) => {
    const raw = m[1].trim();
    return /^["'`]/.test(raw) ? raw.slice(1, -1) : (constants.get(raw) ?? raw);
  });
  show(
    "Stored in the browser but missing in legal/facts.ts",
    [...used, ...kept].filter((key) => !known.some((k) => k.replace(/[….]+.*$/, "") && key.startsWith(k.replace(/…[\s\S]*$/, "")))),
  );
}

if (fs.existsSync(path.join(root, "src/foundation"))) {
  // Table A in SKILL.md. Copied is not used: only what a page outside src/foundation mentions counts.
  const FEATURES = {
    "Black and white mode with ink": /\b(AppMenu|CenteredPage|ThemeToggle)\b/,
    "No white flash in dark mode": /\bTHEME_SCRIPT\b|localStorage\.getItem\("app\.theme"\)/,
    "Round menu": /\bAppMenu\b/,
    "Profile picture": /\buseProfilePicture\b/,
    "Pile of faces": /\bAvatarStack\b/,
    "Hold to remove": /\b(HoldButton|RemovableRows)\b/,
    "Rows that swipe": /\b(SwipeRow|RemovableRows)\b/,
    "Rows that fold away": /\b(FoldRows|RemovableRows)\b/,
    "Heart that fills": /\b(FavouriteHeart|LiquidHeart)\b/,
    "Drag into your own order": /\bSortableRows\b/,
    "Messages in a pile": /foundation\/toaster/,
    "Dialog that grows": /foundation\/dialog|\bgrowFromPress\b/,
    "Save button that becomes a bar": /\b(ProgressButton|ImportFile)\b/,
    "Loading page that is wiped away": /\bPageSkeleton\b/,
    "Switch that stretches": /foundation\/switch/,
    "Choice with a gliding mark": /\bSegmented\b/,
    "Search that rolls out": /\b(ExpandingSearch|MyConnections)\b/,
    "Button that leans to the mouse": /\bMagnetic\b/,
    "Cards in depth": /\bDepthCarousel\b/,
    "Answer in a ring": /\bDial\b/,
    "Table that becomes a list": /\bStackTable\b/,
    "CSV for Excel": /\bdownloadCsv\b/,
    "Friendly dates": /\b(fmtWhen|dayText)\b/,
    "Empty lists": /\bEmptyState\b/,
"Error page with try again": /\b(ErrorPage|ErrorBoundary)\b/,
    "Page not found": /\bNotFoundPage\b/,
    "Sign-in that never loops": /\b(signedInUser|isSignedOut)\b/,
    "Sign-out that clears the phone": /\bsignOutAndForget\b/,
    "On the home screen": /\bInstallApp\b/,
    "Privacy policy": /\bprivacyPolicy\(/,
    "Terms": /\bLegalPage\b[\s\S]*\bterms\(|\bterms\([\s\S]*\bLegalPage\b/,
    "Links to the legal pages": /\bLegalLinks\b/,
  };
  console.log("\n## Features: which page uses them");
  for (const [name, pattern] of Object.entries(FEATURES)) {
    const where = code.filter((f) => pattern.test(f.text)).map((f) => f.name);
    const more = where.length > 3 ? ` and ${where.length - 3} more` : "";
    console.log(`- ${name}: ${where.length ? where.slice(0, 3).join(", ") + more : "NOT USED"}`);
  }
}
