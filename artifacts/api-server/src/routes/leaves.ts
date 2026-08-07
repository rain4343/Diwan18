import { Router } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, leavesTable, usersTable, departmentsTable } from "@workspace/db";
import { sendNotification } from "../lib/notify";
import { getLeaveApprovers, isLeaveApprover, LEAVE_APPROVAL_DEPARTMENT } from "../lib/leaveApprovers";

const router = Router();

const VALID_LEAVE_TYPES = ["study", "sick", "annual", "maternity", "nursing", "other"];

// ── GET /leaves ─────────────────────────────────────────────────
router.get("/leaves", async (req, res) => {
  try {
    const userId = req.session.userId!;
    const canSeeAll = !!req.session.isSystemAdmin || await isLeaveApprover(userId);

    const rows = await db
      .select({
        id:            leavesTable.id,
        leave_type:    leavesTable.leave_type,
        start_date:    leavesTable.start_date,
        end_date:      leavesTable.end_date,
        notes:         leavesTable.notes,
        status:        leavesTable.status,
        reviewer_note: leavesTable.reviewer_note,
        reviewed_at:   leavesTable.reviewed_at,
        created_at:    leavesTable.created_at,
        user_id:       leavesTable.user_id,
        department_id: leavesTable.department_id,
        user_name:     usersTable.full_name,
        dept_name:     departmentsTable.name,
      })
      .from(leavesTable)
      .leftJoin(usersTable, eq(leavesTable.user_id, usersTable.id))
      .leftJoin(departmentsTable, eq(leavesTable.department_id, departmentsTable.id))
      .where(canSeeAll ? undefined : eq(leavesTable.user_id, userId))
      .orderBy(desc(leavesTable.created_at));

    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

// ── POST /leaves ─────────────────────────────────────────────────
router.post("/leaves", async (req, res) => {
  try {
    const userId = req.session.userId!;
    const { leave_type, start_date, end_date, notes, department_id } = req.body;

    if (!leave_type || !VALID_LEAVE_TYPES.includes(leave_type))
      return res.status(400).json({ error: "جۆری مۆڵەت دروست نییە." });
    if (!start_date || !end_date)
      return res.status(400).json({ error: "بەروار پێویستە." });
    if (leave_type === "other" && !String(notes ?? "").trim())
      return res.status(400).json({ error: "تێبینی پێویستە کاتێک جۆری مۆڵەت «هیتر» دەبژێریت." });

    const [userRow] = await db
      .select({ department_id: usersTable.department_id, full_name: usersTable.full_name })
      .from(usersTable)
      .where(eq(usersTable.id, userId));

    // Resolve department_id: use provided value, otherwise fetch from user record
    let deptId: number | null = typeof department_id === "number" ? department_id : null;
    if (deptId === null) {
      deptId = userRow?.department_id ?? null;
    }

    const [row] = await db.insert(leavesTable).values({
      user_id:       userId,
      department_id: deptId,
      leave_type,
      start_date,
      end_date,
      notes:  notes ? String(notes) : null,
      status: "pending",
    }).returning();

    const approvers = await getLeaveApprovers();
    const notificationMessage = `${userRow?.full_name ?? "بەکارهێنەر"} داوای مۆڵەتی ${leaveTypeLabel(leave_type)}ی کردووە.`;
    await Promise.allSettled(
      approvers
        .filter((approver) => approver.id !== userId)
        .map((approver) =>
          sendNotification(
            approver.id,
            "leave_submitted",
            "داواکاریی مۆڵەتی نوێ",
            notificationMessage,
            { leave_id: row.id, department: LEAVE_APPROVAL_DEPARTMENT },
          ),
        ),
    );

    res.status(201).json(row);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

// ── PATCH /leaves/:id/status  (admin or leave approver only) ────
router.patch("/leaves/:id/status", async (req, res) => {
  try {
    const userId = req.session.userId!;
    const canApprove = !!req.session.isSystemAdmin || await isLeaveApprover(userId);

    if (!canApprove)
      return res.status(403).json({ error: "تەنها لێپرسراوی هۆبەی کارگێڕی و خۆیەتی دەتوانێت مۆڵەت پەسەند بکات." });

    const id = Number(req.params.id);
    const { status, reviewer_note } = req.body;

    if (!["approved", "rejected"].includes(status))
      return res.status(400).json({ error: "بڕیار دروست نییە." });

    const [row] = await db.update(leavesTable).set({
      status,
      reviewer_note: reviewer_note ? String(reviewer_note) : null,
      reviewed_by:   userId,
      reviewed_at:   new Date(),
    }).where(and(eq(leavesTable.id, id), eq(leavesTable.status, "pending"))).returning();

    if (!row) return res.status(404).json({ error: "داواکارییەکە نەدۆزرایەوە یان پێشتر بڕیاری لەسەر دراوە." });

    const decisionLabel = status === "approved" ? "پەسەندکراوە" : "ڕەتکراوەتەوە";
    await Promise.allSettled([
      sendNotification(
        row.user_id,
        "leave_decision",
        `داواکاریی مۆڵەت ${decisionLabel}`,
        `داواکاریی مۆڵەتی ${leaveTypeLabel(row.leave_type)} بۆ ${row.start_date} تا ${row.end_date} ${decisionLabel}.`,
        { leave_id: row.id, status: row.status, reviewer_note: row.reviewer_note },
      ),
    ]);

    res.json(row);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

// ── DELETE /leaves/:id  (own pending only) ──────────────────────
router.delete("/leaves/:id", async (req, res) => {
  try {
    const userId = req.session.userId!;
    const isAdmin = !!req.session.isSystemAdmin;
    const id = Number(req.params.id);

    const [existing] = await db.select().from(leavesTable).where(eq(leavesTable.id, id));
    if (!existing) return res.status(404).json({ error: "نەدۆزرایەوە" });
    if (!isAdmin && existing.user_id !== userId)
      return res.status(403).json({ error: "مۆڵەتت نییە." });
    if (existing.status !== "pending")
      return res.status(400).json({ error: "تەنها داواکانی چاوەڕوان دەکرێن بسڕدرێنەوە." });

    await db.delete(leavesTable).where(eq(leavesTable.id, id));
    res.json({ ok: true });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;

function leaveTypeLabel(value: string) {
  const labels: Record<string, string> = {
    study: "خوێندن",
    sick: "نەخۆشی",
    annual: "ئاسایی",
    maternity: "منداڵ بوون",
    nursing: "دایکایەتی",
    other: "هیتر",
  };
  return labels[value] ?? value;
}
