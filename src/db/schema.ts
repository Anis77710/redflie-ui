import { pgTable, uuid, text, timestamp, jsonb } from 'drizzle-orm/pg-core';

// Each preview is an isolated document. No provider credentials are stored here.
export const workspaces = pgTable('redflie_spaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: text('email').unique(),
  passwordHash: text('password_hash'),
  content: jsonb('content').notNull(),
  updated: timestamp('updated', { withTimezone: true }).defaultNow().notNull(),
});
export const sessions = pgTable('redflie_sessions', {
  id: uuid('id').primaryKey().defaultRandom(),
  spaceId: uuid('space_id')
    .notNull()
    .references(() => workspaces.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { withTimezone: true }).notNull(),
  renewable: timestamp('renewable', { withTimezone: true }).notNull(),
});
