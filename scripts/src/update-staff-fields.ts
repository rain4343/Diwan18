import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../.env") });

const { db, usersTable } = await import("@workspace/db");
import { eq } from "drizzle-orm";
// @ts-ignore
const XLSXmod = await import("xlsx");
const XLSX = XLSXmod.default ?? XLSXmod;

const filePath = resolve(
  __dirname,
  "../../attached_assets/لیستی_مامۆستایان_و_فەرمانبەران_-_دیوانی_ب.پ.شارباژێڕ_-_210_(1_1784941197463.xlsx"
);

const wb = XLSX.readFile(filePath);
const ws = wb.Sheets[wb.SheetNames[0]];
const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 });
const dataRows = rows.slice(2).filter((r: any[]) => r[0]);

let updated = 0;
let notFound = 0;

for (const row of dataRows) {
  const code: string        = String(row[0] ?? "").trim();
  const phone: string       = String(row[2] ?? "").trim();
  const upn: string         = String(row[3] ?? "").trim();
  const position: string    = String(row[4] ?? "").trim();
  const qualification: string = String(row[6] ?? "").trim();
  const profession: string  = String(row[7] ?? "").trim();
  const professionType: string = String(row[8] ?? "").trim();
  const specialization: string = String(row[9] ?? "").trim();

  if (!code) continue;
  const username = code.toLowerCase();

  const result = await db
    .update(usersTable)
    .set({
      phone:            phone || null,
      upn:              upn || null,
      position:         position || null,
      qualification:    qualification || null,
      profession:       profession || null,
      profession_type:  professionType || null,
      specialization:   specialization || null,
      updated_at:       new Date(),
    })
    .where(eq(usersTable.username, username))
    .returning({ id: usersTable.id });

  if (result.length > 0) {
    updated++;
    console.log(`✓ ${code}`);
  } else {
    notFound++;
    console.warn(`⚠ نەدۆزرایەوە: ${username}`);
  }
}

console.log(`\n✓ نوێکراوەتەوە: ${updated}  |  نەدۆزرایەوە: ${notFound}`);
process.exit(0);
