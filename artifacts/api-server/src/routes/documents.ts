import { Router } from "express";
import { eq, ilike, and, or, desc, type SQL } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";
import { spawn } from "child_process";
import { db, documentsTable, documentLogsTable, usersTable, departmentsTable } from "@workspace/db";
import {
  embedSignElements,
  embedForwardStamp,
  createStampCoverPdf,
  stampImageFile,
  toKurdishNumerals,
  generateQrPng,
  embedQrOnPdfPage,
  getArabicFontBytes,
} from "../lib/pdf-stamp";
import {
  UpdateDocumentBody,
  GetDocumentParams,
  UpdateDocumentParams,
  DeleteDocumentParams,
  ListDocumentLogsParams,
  CreateDocumentLogParams,
  CreateDocumentLogBody,
  ListDocumentsQueryParams,
  ReplaceDocumentAttachmentParams,
  ForwardDocumentParams,
  ForwardDocumentBody,
} from "@workspace/api-zod";
import { getUserRoleNames } from "./auth";
import { hasPermission, requirePermission } from "../middleware/requireAuth";

const router = Router();

// Role name that grants document-forwarding permission, in addition to the
// hardcoded super admin (user id 1).
export const FORWARD_DOCUMENTS_ROLE = "ئاڕاستەکردنی نووسراو";

async function canForwardDocuments(userId: number | undefined): Promise<boolean> {
  if (!userId) return false;
  if (await hasPermission(userId, "documents", "update")) return true;
  const roles = await getUserRoleNames(userId);
  return roles.includes(FORWARD_DOCUMENTS_ROLE);
}

// ── File upload setup ─────────────────────────────────────────
const uploadDir = path.join(process.cwd(), "uploads", "attachments");
fs.mkdirSync(uploadDir, { recursive: true });

/** Allowed attachment MIME types → canonical file extension */
const ALLOWED_ATTACHMENT_TYPES: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "image/jpeg": ".jpg",
  "image/png": ".png",
};

/** Map file extension → Content-Type for serving */
const EXT_TO_MIME: Record<string, string> = {
  ".pdf":  "application/pdf",
  ".doc":  "application/msword",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".jpg":  "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png":  "image/png",
};

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const ext = ALLOWED_ATTACHMENT_TYPES[file.mimetype]
      ?? (path.extname(file.originalname).toLowerCase() || ".bin");
    cb(null, `${unique}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype in ALLOWED_ATTACHMENT_TYPES) {
      cb(null, true);
    } else {
      cb(new Error("تەنها فایلی PDF، Word (.doc/.docx) و وێنە (.jpg/.png) قبووڵدەکرێن"));
    }
  },
});


// ── PDF → JPEG preview helper ─────────────────────────────────

const previewDir = path.join(process.cwd(), "uploads", "previews");
fs.mkdirSync(previewDir, { recursive: true });

/**
 * Render page 1 of a PDF to a JPEG scaled to `targetW` pixels wide.
 * The result is cached as `uploads/previews/<attachmentFilename>.jpg`
 * so regeneration only happens when the attachment changes.
 */
async function getPdfPreviewJpeg(pdfAbsPath: string, targetW = 800): Promise<string> {
  const attachFilename = path.basename(pdfAbsPath);
  const cacheFile = path.join(previewDir, `${attachFilename}.jpg`);

  // Return cached version if it already exists
  if (fs.existsSync(cacheFile)) return cacheFile;

  // Run pdftoppm: -jpeg -singlefile renders page 1 only, no page-number suffix
  await new Promise<void>((resolve, reject) => {
    const prefix = cacheFile.replace(/\.jpg$/, ""); // pdftoppm appends .jpg
    const proc = spawn("pdftoppm", [
      "-jpeg",
      "-singlefile",
      "-scale-to-x", String(targetW),
      "-scale-to-y", "-1",   // keep aspect ratio
      "-f", "1",
      "-l", "1",
      pdfAbsPath,
      prefix,
    ]);
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`pdftoppm exited with code ${code}`));
    });
    proc.on("error", reject);
  });

  if (!fs.existsSync(cacheFile)) {
    throw new Error("pdftoppm ran but output file not found");
  }
  return cacheFile;
}

// ── PDF stamp helpers: embedSignElements, embedForwardStamp, createStampCoverPdf,
//    stampImageFile, etc. are imported from src/lib/pdf-stamp.ts above.


// ── Helpers ───────────────────────────────────────────────────
async function getDocumentWithCreator(id: number) {
  const [doc] = await db
    .select({
      id: documentsTable.id,
      document_number: documentsTable.document_number,
      document_date: documentsTable.document_date,
      subject: documentsTable.subject,
      creator_id: documentsTable.creator_id,
      creator_name: usersTable.full_name,
      current_status: documentsTable.current_status,
      direction: documentsTable.direction,
      file_path: documentsTable.file_path,
      created_at: documentsTable.created_at,
      updated_at: documentsTable.updated_at,
    })
    .from(documentsTable)
    .leftJoin(usersTable, eq(documentsTable.creator_id, usersTable.id))
    .where(eq(documentsTable.id, id))
    .limit(1);
  return doc;
}

// ── Department isolation helpers ──────────────────────────────

/**
 * Returns true if the current session user may access the given document.
 * System admins always pass. Regular users only see documents where their
 * department is either the sender (from_dept_id) or the recipient (to_dept_id).
 */
function userCanReadDoc(
  isAdmin: boolean,
  userDeptId: number | null | undefined,
  doc: { from_dept_id: number | null; to_dept_id: number | null; creator_dept_id?: number | null },
): boolean {
  if (isAdmin) return true;
  if (!userDeptId) return false;
  return doc.from_dept_id === userDeptId || doc.to_dept_id === userDeptId;
}

/**
 * Returns true if the current session user may write/modify the given document.
 * Write access is limited to the document's sender department (from_dept_id).
 * System admins always pass.
 */
function userCanWriteDoc(
  isAdmin: boolean,
  userDeptId: number | null | undefined,
  doc: { from_dept_id: number | null },
): boolean {
  if (isAdmin) return true;
  if (!userDeptId) return false;
  return doc.from_dept_id === userDeptId;
}

// ── Routes ────────────────────────────────────────────────────

// GET /documents/next-number
// Must be registered before /documents/:id to avoid route conflict
router.get("/documents/next-number", requirePermission("documents", "create"), async (_req, res) => {
  const [last] = await db
    .select({ document_number: documentsTable.document_number })
    .from(documentsTable)
    .orderBy(desc(documentsTable.id))
    .limit(1);

  let nextNum = 1;
  if (last) {
    const match = last.document_number.match(/(\d+)$/);
    if (match) nextNum = parseInt(match[1], 10) + 1;
  }

  return res.json({ next_number: String(nextNum).padStart(3, "0") });
});

// GET /documents
router.get("/documents", requirePermission("documents", "read"), async (req, res) => {
  const parsed = ListDocumentsQueryParams.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: "Invalid query parameters" });
  const { search, status, direction } = parsed.data;

  const isAdmin = !!req.session?.isSystemAdmin;
  const userDeptId = req.session?.departmentId ?? null;

  const conditions: SQL[] = [];
  if (search) conditions.push(ilike(documentsTable.subject, `%${search}%`));
  if (status) conditions.push(eq(documentsTable.current_status, status));
  if (direction) conditions.push(eq(documentsTable.direction, direction));

  // Department isolation: non-admins only see documents that belong to their department
  if (!isAdmin) {
    if (!userDeptId) {
      // User has no department — they see nothing
      return res.json([]);
    }
    conditions.push(
      or(
        eq(documentsTable.from_dept_id, userDeptId),
        eq(documentsTable.to_dept_id, userDeptId),
      )!,
    );
  }

  const rows = await db
    .select({
      id: documentsTable.id,
      document_number: documentsTable.document_number,
      document_date: documentsTable.document_date,
      subject: documentsTable.subject,
      creator_id: documentsTable.creator_id,
      creator_name: usersTable.full_name,
      current_status: documentsTable.current_status,
      direction: documentsTable.direction,
      from_dept_id: documentsTable.from_dept_id,
      to_dept_id: documentsTable.to_dept_id,
      file_path: documentsTable.file_path,
      created_at: documentsTable.created_at,
      updated_at: documentsTable.updated_at,
    })
    .from(documentsTable)
    .leftJoin(usersTable, eq(documentsTable.creator_id, usersTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(documentsTable.document_date));

  return res.json(rows);
});

// POST /documents — multipart/form-data with PDF attachment
router.post("/documents", requirePermission("documents", "create"), upload.single("attachment"), async (req, res) => {
  const creatorId = req.session?.userId;
  if (!creatorId) return res.status(401).json({ error: "Authentication required" });

  if (!req.file) return res.status(400).json({ error: "PDF attachment is required" });

  const { document_number, document_date, subject, current_status, direction } = req.body as Record<string, string>;
  if (!document_number?.trim() || !document_date?.trim() || !subject?.trim()) {
    return res.status(400).json({ error: "document_number, document_date, and subject are required" });
  }
  if (document_number.length > 100 || subject.length > 255) {
    return res.status(400).json({ error: "Field exceeds maximum length" });
  }

  const validDirections = ["هاتوو", "ڕۆشتوو"];
  const docDirection = direction?.trim() && validDirections.includes(direction.trim()) ? direction.trim() : "هاتوو";

  const [existing] = await db
    .select({ id: documentsTable.id })
    .from(documentsTable)
    .where(eq(documentsTable.document_number, document_number.trim()))
    .limit(1);
  if (existing) return res.status(409).json({ error: "Document number already exists" });

  const filePath = `attachments/${req.file.filename}`;

  const parsedDate = new Date(document_date.trim());
  if (isNaN(parsedDate.getTime())) {
    return res.status(400).json({ error: "Invalid document_date format" });
  }

  // Stamp the document's sender department from the session so it belongs to
  // the creator's department from the moment it is created.
  const creatorDeptId = req.session?.departmentId ?? null;

  const [doc] = await db
    .insert(documentsTable)
    .values({
      document_number: document_number.trim(),
      document_date: parsedDate.toISOString().slice(0, 10),
      subject: subject.trim(),
      file_path: filePath,
      creator_id: creatorId,
      current_status: current_status?.trim() || "نوێ",
      direction: docDirection,
      from_dept_id: creatorDeptId,
    })
    .returning();

  await db.insert(documentLogsTable).values({
    document_id: doc.id,
    user_id: creatorId,
    action: "نوسراوەکە دروستکرا",
    notes: null,
  });

  const result = await getDocumentWithCreator(doc.id);
  return res.status(201).json(result);
});

// GET /documents/:id
router.get("/documents/:id", requirePermission("documents", "read"), async (req, res) => {
  const parsed = GetDocumentParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid document ID" });

  const [row] = await db
    .select({
      id: documentsTable.id,
      from_dept_id: documentsTable.from_dept_id,
      to_dept_id: documentsTable.to_dept_id,
    })
    .from(documentsTable)
    .where(eq(documentsTable.id, parsed.data.id))
    .limit(1);

  if (!row) return res.status(404).json({ error: "Document not found" });

  if (!userCanReadDoc(!!req.session?.isSystemAdmin, req.session?.departmentId, row)) {
    return res.status(403).json({ error: "ئەم نوسراوە بەدەستناکەوێت — تەنها نوسراوەکانی هۆبەی خۆت دەبینیت" });
  }

  const doc = await getDocumentWithCreator(parsed.data.id);
  return res.json(doc);
});

// POST /documents/:id/attachment — replace the PDF attachment
router.post("/documents/:id/attachment", requirePermission("documents", "update"), upload.single("attachment"), async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) return res.status(401).json({ error: "Authentication required" });

  const paramParsed = ReplaceDocumentAttachmentParams.safeParse(req.params);
  if (!paramParsed.success) return res.status(400).json({ error: "Invalid document ID" });

  if (!req.file) return res.status(400).json({ error: "PDF attachment is required" });

  const [existing] = await db
    .select({ id: documentsTable.id, file_path: documentsTable.file_path })
    .from(documentsTable)
    .where(eq(documentsTable.id, paramParsed.data.id))
    .limit(1);

  if (!existing) {
    // Clean up the uploaded file since the document doesn't exist.
    fs.unlink(req.file.path, () => {});
    return res.status(404).json({ error: "Document not found" });
  }

  const newFilePath = `attachments/${req.file.filename}`;
  const oldFilePath = existing.file_path;

  await db
    .update(documentsTable)
    .set({ file_path: newFilePath, updated_at: new Date() })
    .where(eq(documentsTable.id, paramParsed.data.id));

  await db.insert(documentLogsTable).values({
    document_id: paramParsed.data.id,
    user_id: userId,
    action: "هاوپێچی نووسراو نوێکرایەوە",
    notes: null,
  });

  // Remove the old file from disk now that the DB record points to the new one.
  if (oldFilePath) {
    const oldAbsolutePath = path.join(process.cwd(), "uploads", oldFilePath);
    fs.unlink(oldAbsolutePath, () => {});
  }

  const result = await getDocumentWithCreator(paramParsed.data.id);
  return res.json(result);
});

// POST /documents/:id/forward
// Supports PDF, images (JPG/PNG), Word, and Excel attachments.
router.post("/documents/:id/forward", requirePermission("documents", "update"), async (req, res) => {
  const userId = req.session?.userId;
  const allowed = await canForwardDocuments(userId);
  if (!allowed) return res.status(403).json({ error: "تۆ دەسەڵاتی ئاڕاستەکردنی نووسراوت نییە" });

  const paramParsed = ForwardDocumentParams.safeParse(req.params);
  if (!paramParsed.success) return res.status(400).json({ error: "Invalid document ID" });
  const parsed = ForwardDocumentBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });

  const docId = paramParsed.data.id;

  const [[existing], [department], [user]] = await Promise.all([
    db.select({
      id: documentsTable.id,
      file_path: documentsTable.file_path,
      document_number: documentsTable.document_number,
      subject: documentsTable.subject,
      from_dept_id: documentsTable.from_dept_id,
    }).from(documentsTable).where(eq(documentsTable.id, docId)).limit(1),
    db.select({ id: departmentsTable.id, name: departmentsTable.name })
      .from(departmentsTable).where(eq(departmentsTable.id, parsed.data.department_id)).limit(1),
    db.select({
        id: usersTable.id,
        full_name: usersTable.full_name,
        signature_image: usersTable.signature_image,
        position: usersTable.position,
        dept_name: departmentsTable.name,
      })
      .from(usersTable)
      .leftJoin(departmentsTable, eq(usersTable.department_id, departmentsTable.id))
      .where(eq(usersTable.id, userId!)).limit(1),
  ]);

  if (!existing) return res.status(404).json({ error: "Document not found" });
  if (!department) return res.status(400).json({ error: "Department not found" });

  // Department write isolation: only the sender department may forward a document
  if (!userCanWriteDoc(!!req.session?.isSystemAdmin, req.session?.departmentId, existing)) {
    return res.status(403).json({ error: "تەنها هۆبەی ناردەکەی نوسراو دەتوانێت ئاڕاستەی بکات" });
  }

  const newStatus = `ئاڕاستەکرا بۆ: ${department.name}`;
  const notes = parsed.data.notes || null;

  // ── Embed stamp onto attachment (all formats) ──────────────────
  let newFilePath = existing.file_path;
  if (existing.file_path) {
    const fileAbsPath = path.join(process.cwd(), "uploads", existing.file_path);
    if (fs.existsSync(fileAbsPath)) {
      try {
        let sigAbsPath: string | null = null;
        if (user?.signature_image) {
          const c = path.join(process.cwd(), "uploads", "signatures", path.basename(user.signature_image));
          if (fs.existsSync(c)) sigAbsPath = c;
        }

        const ext    = path.extname(existing.file_path).toLowerCase();
        const qrText = `ژ. ${existing.document_number}`;
        const now    = new Date();

        let stampedBytes: Uint8Array | Buffer;
        let outExt: string;

        const signerName     = user?.full_name ?? "نەزانراو";
        const signerPosition = user?.position ?? null;
        const signerDept     = user?.dept_name ?? null;

        if (ext === ".pdf") {
          stampedBytes = await embedForwardStamp({
            pdfAbsPath: fileAbsPath, notes, sigAbsPath,
            signerName, signerPosition, signerDept,
            date: now, qrText,
          });
          outExt = ".pdf";
        } else if ([".jpg", ".jpeg", ".png"].includes(ext)) {
          stampedBytes = await stampImageFile({
            imgAbsPath: fileAbsPath, sigAbsPath,
            signerName, signerPosition,
            notes, date: now, qrText, includeQr: true,
          });
          outExt = ".jpg";
        } else {
          // Word / Excel → PDF stamp cover
          stampedBytes = await createStampCoverPdf({
            docNumber: existing.document_number,
            subject: existing.subject,
            signerName, signerPosition, signerDept,
            sigAbsPath, notes, date: now, qrText, includeQr: true,
          });
          outExt = ".pdf";
        }

        const origBase  = path.basename(existing.file_path, ext);
        const newFname  = `forwarded-${Date.now()}-${origBase}${outExt}`;
        await fs.promises.writeFile(path.join(process.cwd(), "uploads", "attachments", newFname), stampedBytes);
        newFilePath = `attachments/${newFname}`;
      } catch (err) {
        console.error("Stamp embedding failed, forwarding without stamp:", err);
      }
    }
  }

  await db.update(documentsTable)
    .set({ current_status: newStatus, file_path: newFilePath, updated_at: new Date() })
    .where(eq(documentsTable.id, docId));

  const stampApplied = newFilePath !== existing.file_path;
  await db.insert(documentLogsTable).values({
    document_id: docId, user_id: userId ?? null,
    action: stampApplied
      ? `نووسراوەکە ئاڕاستەکرا بۆ: ${department.name} (هامش و ئیمزا تومارکرا)`
      : `نووسراوەکە ئاڕاستەکرا بۆ: ${department.name}`,
    notes,
  });

  return res.json(await getDocumentWithCreator(docId));
});

// PATCH /documents/:id
router.patch("/documents/:id", requirePermission("documents", "update"), async (req, res) => {
  const paramParsed = UpdateDocumentParams.safeParse(req.params);
  if (!paramParsed.success) return res.status(400).json({ error: "Invalid document ID" });

  const parsed = UpdateDocumentBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });

  const [exists] = await db
    .select({ id: documentsTable.id, current_status: documentsTable.current_status, from_dept_id: documentsTable.from_dept_id })
    .from(documentsTable)
    .where(eq(documentsTable.id, paramParsed.data.id))
    .limit(1);
  if (!exists) return res.status(404).json({ error: "Document not found" });

  // Department write isolation: only the sender department may modify a document
  if (!userCanWriteDoc(!!req.session?.isSystemAdmin, req.session?.departmentId, exists)) {
    return res.status(403).json({ error: "تەنها هۆبەی ناردەکەی نوسراو دەتوانێت دەستکاریی بکات" });
  }

  if (parsed.data.document_number) {
    const [dup] = await db
      .select({ id: documentsTable.id })
      .from(documentsTable)
      .where(eq(documentsTable.document_number, parsed.data.document_number))
      .limit(1);
    if (dup && dup.id !== paramParsed.data.id)
      return res.status(409).json({ error: "Document number already exists" });
  }

  await db
    .update(documentsTable)
    .set({
      ...parsed.data,
      document_date: parsed.data.document_date
        ? parsed.data.document_date.toISOString().slice(0, 10)
        : undefined,
      updated_at: new Date(),
    })
    .where(eq(documentsTable.id, paramParsed.data.id));

  if (parsed.data.current_status && parsed.data.current_status !== exists.current_status) {
    await db.insert(documentLogsTable).values({
      document_id: paramParsed.data.id,
      user_id: req.session?.userId ?? null,
      action: `دۆخ گۆڕدرا بۆ: ${parsed.data.current_status}`,
      notes: null,
    });
  } else {
    await db.insert(documentLogsTable).values({
      document_id: paramParsed.data.id,
      user_id: req.session?.userId ?? null,
      action: "نوێکرایەوە",
      notes: null,
    });
  }

  const result = await getDocumentWithCreator(paramParsed.data.id);
  return res.json(result);
});

// DELETE /documents/:id
router.delete("/documents/:id", requirePermission("documents", "delete"), async (req, res) => {
  const parsed = DeleteDocumentParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid document ID" });

  // Fetch first to enforce department isolation before deleting
  const [existing] = await db
    .select({ id: documentsTable.id, from_dept_id: documentsTable.from_dept_id })
    .from(documentsTable)
    .where(eq(documentsTable.id, parsed.data.id))
    .limit(1);
  if (!existing) return res.status(404).json({ error: "Document not found" });

  if (!userCanWriteDoc(!!req.session?.isSystemAdmin, req.session?.departmentId, existing)) {
    return res.status(403).json({ error: "تەنها هۆبەی ناردەکەی نوسراو دەتوانێت بیسڕێتەوە" });
  }

  await db.delete(documentsTable).where(eq(documentsTable.id, parsed.data.id));
  return res.status(204).send();
});

// GET /documents/:id/logs
router.get("/documents/:id/logs", requirePermission("documents", "read"), async (req, res) => {
  const parsed = ListDocumentLogsParams.safeParse(req.params);
  if (!parsed.success) return res.status(400).json({ error: "Invalid document ID" });

  const [doc] = await db
    .select({ id: documentsTable.id })
    .from(documentsTable)
    .where(eq(documentsTable.id, parsed.data.id))
    .limit(1);
  if (!doc) return res.status(404).json({ error: "Document not found" });

  const logs = await db
    .select({
      id: documentLogsTable.id,
      document_id: documentLogsTable.document_id,
      user_id: documentLogsTable.user_id,
      user_name: usersTable.full_name,
      action: documentLogsTable.action,
      notes: documentLogsTable.notes,
      timestamp: documentLogsTable.timestamp,
    })
    .from(documentLogsTable)
    .leftJoin(usersTable, eq(documentLogsTable.user_id, usersTable.id))
    .where(eq(documentLogsTable.document_id, parsed.data.id))
    .orderBy(documentLogsTable.timestamp); // asc — oldest first, matching original model

  return res.json(logs);
});

// POST /documents/:id/logs
router.post("/documents/:id/logs", requirePermission("documents", "update"), async (req, res) => {
  const paramParsed = CreateDocumentLogParams.safeParse(req.params);
  if (!paramParsed.success) return res.status(400).json({ error: "Invalid document ID" });

  const parsed = CreateDocumentLogBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Invalid input" });

  const [doc] = await db
    .select({ id: documentsTable.id })
    .from(documentsTable)
    .where(eq(documentsTable.id, paramParsed.data.id))
    .limit(1);
  if (!doc) return res.status(404).json({ error: "Document not found" });

  const [log] = await db
    .insert(documentLogsTable)
    .values({
      document_id: paramParsed.data.id,
      user_id: req.session?.userId ?? null,
      action: parsed.data.action,
      notes: parsed.data.notes ?? null,
    })
    .returning();

  return res.status(201).json(log);
});

// POST /documents/:id/sign
// Supports PDF, images (JPG/PNG), Word (DOC/DOCX), and Excel (XLS/XLSX).
// Body fields (all optional):
//   signature_x/y, notes_x/y, date_x/y — canvas pixel coords (PDF only)
//   notes_text     — annotation text
//   include_date   — whether to print the current date (boolean, default true)
//   include_qr     — whether to embed a QR code (boolean, default true)
router.post("/documents/:id/sign", async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) return res.status(401).json({ error: "Authentication required" });

  const docId = parseInt(req.params.id, 10);
  if (isNaN(docId)) return res.status(400).json({ error: "Invalid document ID" });

  const body = req.body ?? {};
  const toNum = (v: unknown) => (typeof v === "number" ? v : parseFloat(String(v)));
  const sigPx = Number.isFinite(toNum(body.signature_x)) && Number.isFinite(toNum(body.signature_y))
    ? { x: toNum(body.signature_x), y: toNum(body.signature_y) } : undefined;
  const notesPx = Number.isFinite(toNum(body.notes_x)) && Number.isFinite(toNum(body.notes_y))
    ? { x: toNum(body.notes_x), y: toNum(body.notes_y) } : undefined;
  const datePx = Number.isFinite(toNum(body.date_x)) && Number.isFinite(toNum(body.date_y))
    ? { x: toNum(body.date_x), y: toNum(body.date_y) } : undefined;
  const notesText: string | null = typeof body.notes_text === "string" ? body.notes_text : null;
  const includeDate: boolean = body.include_date !== false && body.include_date !== "false";
  const includeQr:   boolean = body.include_qr   !== false && body.include_qr   !== "false";

  const [[doc], [user]] = await Promise.all([
    db.select({
      id: documentsTable.id,
      file_path: documentsTable.file_path,
      document_number: documentsTable.document_number,
      subject: documentsTable.subject,
    }).from(documentsTable).where(eq(documentsTable.id, docId)).limit(1),
    db.select({
      id: usersTable.id,
      full_name: usersTable.full_name,
      signature_image: usersTable.signature_image,
      position: usersTable.position,
      dept_name: departmentsTable.name,
    })
    .from(usersTable)
    .leftJoin(departmentsTable, eq(usersTable.department_id, departmentsTable.id))
    .where(eq(usersTable.id, userId)).limit(1),
  ]);

  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!user?.signature_image) {
    return res.status(422).json({ error: "تۆ هێشتا ئیمزای ئەلیکترۆنیت نەناردووە. تکایە لە پرۆفایلەکەت ئیمزاکەت زیاد بکە." });
  }

  const fileAbsPath = path.join(process.cwd(), "uploads", doc.file_path);
  if (!fs.existsSync(fileAbsPath)) return res.status(404).json({ error: "فایلەکە نەدۆزرایەوە" });

  const sigFilename = path.basename(user.signature_image);
  const sigAbsPath  = path.join(process.cwd(), "uploads", "signatures", sigFilename);
  if (!fs.existsSync(sigAbsPath)) {
    return res.status(422).json({ error: "فایلی ئیمزا نەدۆزرایەوە. تکایە ئیمزاکەت دووبارە بارگیری بکە." });
  }

  const ext     = path.extname(doc.file_path).toLowerCase();
  const qrText  = `ژ. ${doc.document_number}`;
  const now     = new Date();

  let signedBytes: Uint8Array | Buffer;
  let outExt: string;

  const signerName     = user.full_name;
  const signerPosition = user.position ?? null;
  const signerDept     = user.dept_name ?? null;

  if (ext === ".pdf") {
    signedBytes = await embedSignElements({
      pdfAbsPath: fileAbsPath, sigAbsPath,
      signerName, signerPosition, signerDept,
      sigPx, notesText, notesPx,
      includeDate, datePx,
      date: now,
      qrText: includeQr ? qrText : "",
      includeQr,
    });
    outExt = ".pdf";
  } else if ([".jpg", ".jpeg", ".png"].includes(ext)) {
    signedBytes = await stampImageFile({
      imgAbsPath: fileAbsPath, sigAbsPath,
      signerName, signerPosition,
      notes: notesText, date: now,
      qrText, includeQr,
    });
    outExt = ".jpg";
  } else {
    // Word / Excel → create a PDF stamp-cover page
    signedBytes = await createStampCoverPdf({
      docNumber: doc.document_number,
      subject: doc.subject,
      signerName, signerPosition, signerDept,
      sigAbsPath, notes: notesText,
      date: now, qrText, includeQr,
    });
    outExt = ".pdf";
  }

  const origBase   = path.basename(doc.file_path, ext);
  const newFilename = `signed-${Date.now()}-${origBase}${outExt}`;
  await fs.promises.writeFile(
    path.join(process.cwd(), "uploads", "attachments", newFilename),
    signedBytes,
  );
  const newFilePath = `attachments/${newFilename}`;

  await db.update(documentsTable)
    .set({ file_path: newFilePath, current_status: "ئیمزاکرا", updated_at: new Date() })
    .where(eq(documentsTable.id, docId));

  const notesLog = notesText?.trim() ? ` — هامش: ${notesText.trim().slice(0, 80)}` : "";
  await db.insert(documentLogsTable).values({
    document_id: docId, user_id: userId,
    action: "ئیمزای ئەلیکترۆنی کرا",
    notes: `ئیمزاکرا لەلایەن: ${user.full_name}${notesLog}`,
  });

  return res.json(await getDocumentWithCreator(docId));
});

// GET /documents/:id/preview — render page 1 of the PDF as a JPEG (cached)
router.get("/documents/:id/preview", requirePermission("documents", "read"), async (req, res) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  const idParsed = GetDocumentParams.safeParse(req.params);
  if (!idParsed.success) return res.status(400).json({ error: "Invalid document ID" });

  const [doc] = await db
    .select({ id: documentsTable.id, file_path: documentsTable.file_path })
    .from(documentsTable)
    .where(eq(documentsTable.id, idParsed.data.id))
    .limit(1);

  if (!doc) return res.status(404).json({ error: "Document not found" });

  const ext = path.extname(doc.file_path).toLowerCase();
  if (ext !== ".pdf") {
    return res.status(422).json({ error: "Preview only available for PDF attachments" });
  }

  const pdfAbsPath = path.join(process.cwd(), "uploads", doc.file_path);
  if (!fs.existsSync(pdfAbsPath)) {
    return res.status(404).json({ error: "File not found" });
  }

  try {
    const jpegPath = await getPdfPreviewJpeg(pdfAbsPath);
    res.setHeader("Content-Type", "image/jpeg");
    res.setHeader("Cache-Control", "private, max-age=3600");
    return res.sendFile(jpegPath);
  } catch (err) {
    console.error("PDF preview generation failed:", err);
    return res.status(500).json({ error: "فایلەکە نەتوانرا بکرێتە وێنە" });
  }
});

// GET /documents/uploads/attachments/:filename — authenticated inline view
// file_path in DB is stored as "attachments/<filename>", so this route mirrors that shape.
router.get("/documents/uploads/attachments/:filename", (req, res) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  const filename = path.basename(req.params.filename); // prevent path traversal
  const filePath = path.join(process.cwd(), "uploads", "attachments", filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "File not found" });
  }
  const ext = path.extname(filename).toLowerCase();
  const mime = EXT_TO_MIME[ext] ?? "application/octet-stream";
  res.setHeader("Content-Type", mime);
  res.setHeader("Content-Disposition", "inline");
  res.setHeader("X-Content-Type-Options", "nosniff");
  return res.sendFile(filePath);
});

// GET /documents/:id/download — force-download the attached PDF with a clean filename
router.get("/documents/:id/download", requirePermission("documents", "read"), async (req, res) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }
  const idParsed = GetDocumentParams.safeParse(req.params);
  if (!idParsed.success) return res.status(400).json({ error: "Invalid document ID" });

  const [doc] = await db
    .select({
      id: documentsTable.id,
      document_number: documentsTable.document_number,
      file_path: documentsTable.file_path,
    })
    .from(documentsTable)
    .where(eq(documentsTable.id, idParsed.data.id))
    .limit(1);

  if (!doc) return res.status(404).json({ error: "Document not found" });
  if (!doc.file_path) return res.status(404).json({ error: "No attachment for this document" });

  const filename = path.basename(doc.file_path);
  const filePath = path.join(process.cwd(), "uploads", "attachments", filename);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: "File not found on disk" });
  }

  // Use the document number + real extension as the download filename
  const ext = path.extname(filename).toLowerCase() || ".bin";
  const mime = EXT_TO_MIME[ext] ?? "application/octet-stream";
  const safeDocNumber = doc.document_number.replace(/[^\w\-٠-٩]/g, "_");
  const downloadName = `${safeDocNumber || `document-${doc.id}`}${ext}`;
  res.setHeader("Content-Type", mime);
  res.setHeader(
    "Content-Disposition",
    `attachment; filename="${downloadName}"; filename*=UTF-8''${encodeURIComponent(downloadName)}`
  );
  return res.sendFile(filePath);
});

// GET /documents/verify/:docNumber
// Public-ish endpoint for QR code verification — confirms a document's authenticity.
// Accessible to any authenticated session; intentionally returns minimal info.
router.get("/documents/verify/:docNumber", async (req, res) => {
  if (!req.session?.userId) {
    return res.status(401).json({ error: "Authentication required" });
  }

  // QR text is encoded as "ژ. <docNumber>" — strip the prefix if present
  const raw = decodeURIComponent(req.params.docNumber ?? "").trim();
  const docNumber = raw.startsWith("ژ. ") ? raw.slice(3).trim() : raw;

  if (!docNumber) return res.status(400).json({ error: "Invalid document number" });

  const [doc] = await db
    .select({
      id: documentsTable.id,
      document_number: documentsTable.document_number,
      subject: documentsTable.subject,
      document_date: documentsTable.document_date,
      current_status: documentsTable.current_status,
      creator_id: documentsTable.creator_id,
    })
    .from(documentsTable)
    .where(eq(documentsTable.document_number, docNumber))
    .limit(1);

  if (!doc) {
    return res.status(404).json({
      verified: false,
      error: "نووسراوەکە نەدۆزرایەوە — ممکنە ژمارەی نووسراو هەڵە بێت.",
    });
  }

  const [creator] = await db
    .select({ full_name: usersTable.full_name, dept_name: departmentsTable.name })
    .from(usersTable)
    .leftJoin(departmentsTable, eq(usersTable.department_id, departmentsTable.id))
    .where(eq(usersTable.id, doc.creator_id))
    .limit(1);

  return res.json({
    verified: true,
    document_number: doc.document_number,
    subject: doc.subject,
    document_date: doc.document_date,
    current_status: doc.current_status,
    creator_name: creator?.full_name ?? null,
    creator_dept: creator?.dept_name ?? null,
  });
});

export default router;
