import { config } from "dotenv";
import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../.env") });

const { db, departmentsTable, rolesTable, usersTable, roleUserTable } = await import("@workspace/db");
import bcrypt from "bcryptjs";
import * as XLSX from "xlsx";
import * as fs from "fs";

// ──────────────────────────────────────────────────────────────────────────────
// هۆبەکان — Departments
// ──────────────────────────────────────────────────────────────────────────────
const DEPARTMENTS = [
  "بەڕێوەبەری پەروەردە",
  "هۆبەى کارگێرى و خۆیەتى",
  "هۆبەى دەرکردە و وەرگرتە",
  "هۆبەى خزمەتگوزارى و چاككردنەوە",  // Excel uses uppercase چاک — kept as-is from source
  "هۆبەى کاروبارى فەرمانبەران و فێرکردنى ئامادەیی",
  "هۆبەى فێرکردنى بنەڕەتى",
  "هۆبەى ئەزموونەکان",
  "هۆبەى بڕوانامەکان",
  "هۆبەى ئەرشیف و دۆسیەکان",
  "هۆبەى ووردبینى",
  "هۆبەى مووچە",
  "هۆبەى چاڵاکى وەرزشى",
  "هۆبەى ژمێریارى",
  "هۆبەى یاسایى",
  "هۆبەى چاڵاکى قوتابخانەکان",
  "هۆبەى کۆگا",
  "یەکەى سەرپەرشتیارى و دلنیایی جۆریى",
  "هۆبەى پلان",
  "هۆبەى فرۆشگا",
  "هۆبەى بیناسازى",
];

// ──────────────────────────────────────────────────────────────────────────────
// فەرمانبەرەکان — Employees  (٩٤ کەس — سەرچاوە: Excel ی دیوانی ب.پ.شارباژێڕ)
// ──────────────────────────────────────────────────────────────────────────────
// هەر جارێک seed دەکرێت فەرمانبەرەکان لە فایلی Excel دادەبەزێنرێن
// تا داتاکان هەمیشە ڕاست و کامل بن.
const EXCEL_PATH = resolve(
  __dirname,
  "../../attached_assets/لیستی_مامۆستایان_و_فەرمانبەران_-_دیوانی_ب.پ.شارباژێڕ_-_210_(1_1784976990022.xlsx",
);

function loadEmployeesFromExcel() {
  if (!fs.existsSync(EXCEL_PATH)) {
    console.warn("⚠ Excel file not found — skipping employee seed.");
    return [];
  }
  const buf = fs.readFileSync(EXCEL_PATH);
  const wb = XLSX.read(buf, { type: "buffer" });
  const ws = wb.Sheets["Page 1"];
  const rows: any[][] = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
  // Row 0 = empty, Row 1 = header, employees start at Row 2
  return rows
    .slice(2)
    .map((row) => ({
      code:           String(row[0] ?? "").trim(),
      fullName:       String(row[1] ?? "").trim(),
      phone:          String(row[2] ?? "").trim(),
      upn:            String(row[3] ?? "").trim(),
      position:       String(row[4] ?? "").trim(),
      department:     String(row[5] ?? "").trim(),
      qualification:  String(row[6] ?? "").trim(),
      profession:     String(row[7] ?? "").trim(),
      professionType: String(row[8] ?? "").trim(),
      specialization: String(row[9] ?? "").trim(),
    }))
    .filter((e) => e.fullName && e.code);
}

async function seed() {
  console.log("Seeding database...");

  // ── 1. هۆبەکان ──────────────────────────────────────────────────────────────
  await db
    .insert(departmentsTable)
    .values(DEPARTMENTS.map((name) => ({ name })))
    .onConflictDoNothing();

  // Also insert any departments found in the Excel that aren't in the list above
  const employees = loadEmployeesFromExcel();
  console.log(`Loaded ${employees.length} employees from Excel.`);

  const excelDepts = [...new Set(employees.map((e) => e.department).filter(Boolean))];
  if (excelDepts.length) {
    await db
      .insert(departmentsTable)
      .values(excelDepts.map((name) => ({ name })))
      .onConflictDoNothing();
  }

  const allDepts = await db.select().from(departmentsTable);
  const deptByName = new Map(allDepts.map((d) => [d.name, d.id]));

  // ── 2. ڕۆڵەکان ─────────────────────────────────────────────────────────────
  await db
    .insert(rolesTable)
    .values([{ name: "Super Admin" }, { name: "فەرمانبەر" }])
    .onConflictDoNothing();

  const allRoles = await db.select().from(rolesTable);
  const roleByName = new Map(allRoles.map((r) => [r.name, r.id]));

  // ── 3. ئەدمینی سیستەم ──────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash("Plan123", 10);
  const [adminUser] = await db
    .insert(usersTable)
    .values({
      username: "Ahmad",
      password: adminHash,
      full_name: "Ahmad",
      email: "ahmad@staff.local",
      is_system_admin: true,
    })
    .onConflictDoNothing()
    .returning({ id: usersTable.id, username: usersTable.username });

  if (adminUser) {
    console.log(`✓ Admin created: ${adminUser.username} (id=${adminUser.id})`);
    const superAdminRoleId = roleByName.get("Super Admin");
    if (superAdminRoleId) {
      await db
        .insert(roleUserTable)
        .values({ user_id: adminUser.id, role_id: superAdminRoleId })
        .onConflictDoNothing();
    }
  } else {
    console.log(`ℹ Admin 'Ahmad' already exists — skipped.`);
  }

  // ── 4. فەرمانبەرەکان ───────────────────────────────────────────────────────
  if (employees.length === 0) {
    console.log("No employees to seed.");
    console.log("Seed complete.");
    process.exit(0);
  }

  const defaultHash = await bcrypt.hash("Plan123", 10);
  const employeeRoleId = roleByName.get("فەرمانبەر");
  let created = 0, skipped = 0;

  for (const emp of employees) {
    const deptId = deptByName.get(emp.department) ?? null;
    // Use MOE code as username — guaranteed unique per row in the Excel sheet
    const username = emp.code;
    const email = `${emp.code}@staff.local`;

    const [inserted] = await db
      .insert(usersTable)
      .values({
        username,
        password: defaultHash,
        full_name:      emp.fullName,
        email,
        phone:          emp.phone          || null,
        department_id:  deptId,
        upn:            emp.upn            || null,
        position:       emp.position       || null,
        profession:     emp.profession     || null,
        profession_type: emp.professionType || null,
        specialization: emp.specialization || null,
        qualification:  emp.qualification  || null,
        is_system_admin: false,
      })
      .onConflictDoNothing()
      .returning({ id: usersTable.id });

    if (inserted) {
      created++;
      if (employeeRoleId) {
        await db
          .insert(roleUserTable)
          .values({ user_id: inserted.id, role_id: employeeRoleId })
          .onConflictDoNothing();
      }
    } else {
      skipped++;
    }
  }

  console.log(`✓ Employees: ${created} created, ${skipped} already existed.`);
  console.log("Seed complete.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
