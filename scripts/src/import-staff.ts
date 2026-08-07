import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { readFileSync } from "fs";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../.env") });

// Dynamic imports after dotenv
const { db, usersTable, departmentsTable } = await import("@workspace/db");
import bcrypt from "bcryptjs";
// @ts-ignore
const XLSXmod = await import("xlsx");
const XLSX = XLSXmod.default ?? XLSXmod;

// ── 1. Load Excel ──────────────────────────────────────────────────────────
const filePath = resolve(
  __dirname,
  "../../attached_assets/لیستی_مامۆستایان_و_فەرمانبەران_-_دیوانی_ب.پ.شارباژێڕ_-_210_(1_1784941197463.xlsx"
);
const wb = XLSX.readFile(filePath);
const ws = wb.Sheets[wb.SheetNames[0]];
const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });

// Row 0 = empty, Row 1 = headers, Rows 2+ = data
const dataRows = rows.slice(2).filter((r) => r[0]); // skip empty trailing row

// ── 2. Load departments map (trimmed name → id) ────────────────────────────
const departments = await db.select().from(departmentsTable);
const deptMap = new Map<string, number>();
for (const d of departments) {
  deptMap.set(d.name.trim(), d.id);
}

// ── 3. Default password ────────────────────────────────────────────────────
const DEFAULT_PASS = "Staff@2026";
const hash = await bcrypt.hash(DEFAULT_PASS, 10);

// ── 4. Insert users ────────────────────────────────────────────────────────
let inserted = 0;
let skipped = 0;
let deptNotFound: string[] = [];

for (const row of dataRows) {
  const code: string    = String(row[0] ?? "").trim();        // MOE code
  const fullName: string = String(row[1] ?? "").trim();       // full name
  const phone: string   = String(row[2] ?? "").trim();        // mobile
  const deptRaw: string = String(row[5] ?? "").trim();        // هۆبە
  const qual: string    = String(row[6] ?? "").trim();        // qualification (stored in signature_image field for now)

  if (!code || !fullName) { skipped++; continue; }

  // username = lowercased MOE code
  const username = code.toLowerCase();
  const email    = `${username}@staff.local`;

  // resolve department
  let department_id: number | null = deptMap.get(deptRaw) ?? null;
  if (deptRaw && !department_id) {
    deptNotFound.push(deptRaw);
  }

  try {
    const [u] = await db
      .insert(usersTable)
      .values({
        username,
        password: hash,
        full_name: fullName,
        email,
        phone: phone || null,
        department_id,
        is_system_admin: false,
      })
      .onConflictDoNothing()
      .returning({ id: usersTable.id });

    if (u) {
      inserted++;
      console.log(`✓ ${fullName} (${code}) → هۆبە: ${deptRaw || "—"}`);
    } else {
      skipped++;
      console.log(`↷ پێش‌خستراو: ${username}`);
    }
  } catch (err: any) {
    console.error(`✗ هەڵە: ${fullName} — ${err.message}`);
    skipped++;
  }
}

console.log("\n═══════════════════════════════════");
console.log(`✓ زیادکراو:   ${inserted}`);
console.log(`↷ بەتاڵکراو:  ${skipped}`);

const unique = [...new Set(deptNotFound)];
if (unique.length) {
  console.log("\n⚠ هۆبەی نەدۆزراوەتەوە:");
  unique.forEach((d) => console.log("  –", d));
}

process.exit(0);
