---
name: Leave approval routing
description: Business rule for who receives and decides leave requests and how decisions reach requesters.
---

Leave requests are submitted by any authenticated staff member. Approval is reserved for system admins and staff responsible for the administrative/personnel department; the current department/position rule is supplemented by the existing `is_leave_approver` flag for compatibility. Every new request notifies the approvers, and every approval or rejection notifies the requester through the notifications table and Socket.IO.

**Why:** The portal must route every leave type to the responsible department while preserving existing manually designated approvers.

**How to apply:** Keep submission open to authenticated users, keep status changes restricted to the approver rule, and use targeted notifications for both the new-request and decision events.