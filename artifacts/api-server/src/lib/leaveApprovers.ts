import { and, eq, inArray, or } from "drizzle-orm";
import { db, departmentsTable, usersTable } from "@workspace/db";

export const LEAVE_APPROVAL_DEPARTMENT = "هۆبەى کارگێرى و خۆیەتى";
export const LEAVE_APPROVER_POSITIONS = ["لێپرسراوی هۆبە", "بەڕێوەبەرى هۆبە"] as const;

export async function isLeaveApprover(userId: number) {
  const [user] = await db
    .select({
      is_leave_approver: usersTable.is_leave_approver,
      position: usersTable.position,
      department_name: departmentsTable.name,
    })
    .from(usersTable)
    .leftJoin(departmentsTable, eq(usersTable.department_id, departmentsTable.id))
    .where(eq(usersTable.id, userId))
    .limit(1);

  return !!user && (
    user.is_leave_approver ||
    (user.department_name === LEAVE_APPROVAL_DEPARTMENT &&
      LEAVE_APPROVER_POSITIONS.includes(user.position as (typeof LEAVE_APPROVER_POSITIONS)[number]))
  );
}

export async function getLeaveApprovers() {
  return db
    .select({
      id: usersTable.id,
      full_name: usersTable.full_name,
    })
    .from(usersTable)
    .leftJoin(departmentsTable, eq(usersTable.department_id, departmentsTable.id))
    .where(or(
      eq(usersTable.is_leave_approver, true),
      and(
        eq(departmentsTable.name, LEAVE_APPROVAL_DEPARTMENT),
        inArray(usersTable.position, [...LEAVE_APPROVER_POSITIONS]),
      ),
    ));
}