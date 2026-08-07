import { pgTable, serial, integer, text, varchar, timestamp, boolean } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const chatMessagesTable = pgTable("chat_messages", {
  id: serial("id").primaryKey(),
  sender_id: integer("sender_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  receiver_id: integer("receiver_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  content: text("content").default("").notNull(),
  file_url: varchar("file_url", { length: 500 }),
  file_name: varchar("file_name", { length: 255 }),
  file_type: varchar("file_type", { length: 100 }),
  is_read: boolean("is_read").default(false).notNull(),
  created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type ChatMessage = typeof chatMessagesTable.$inferSelect;
