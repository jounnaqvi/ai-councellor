import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(), // email
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  fullName: text("full_name").notNull(),
  educationLevel: text("education_level"),
  major: text("major"),
  graduationYear: text("graduation_year"),
  gpa: text("gpa"),
  intendedDegree: text("intended_degree"),
  fieldOfStudy: text("field_of_study"),
  targetIntake: text("target_intake"),
  preferredCountries: text("preferred_countries").array(),
  budgetRange: text("budget_range"),
  fundingType: text("funding_type"),
  ieltsStatus: text("ielts_status"),
  greStatus: text("gre_status"),
  sopStatus: text("sop_status"), // Not started, Draft, Ready
  profileCompleted: boolean("profile_completed").default(false),
});

export const universities = pgTable("universities", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  country: text("country").notNull(),
  avgTuition: text("avg_tuition"),
  rankingTier: text("ranking_tier"),
  acceptanceDifficulty: text("acceptance_difficulty"), // Dream, Target, Safe
  details: jsonb("details"), // For cards: cost, acceptance chance, etc.
});

export const shortlists = pgTable("shortlists", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  universityId: integer("university_id").notNull().references(() => universities.id),
});

export const lockedUniversities = pgTable("locked_universities", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  universityId: integer("university_id").notNull().references(() => universities.id),
});

export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  description: text("description"),
  status: text("status").default("pending"), // pending, completed
  isAiGenerated: boolean("is_ai_generated").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const userRelations = relations(users, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [users.id],
    references: [profiles.userId],
  }),
  shortlists: many(shortlists),
  lockedUniversities: many(lockedUniversities),
  tasks: many(tasks),
}));

export const profileRelations = relations(profiles, ({ one }) => ({
  user: one(users, {
    fields: [profiles.userId],
    references: [users.id],
  }),
}));

export const universityRelations = relations(universities, ({ many }) => ({
  shortlists: many(shortlists),
  lockedUniversities: many(lockedUniversities),
}));

export const shortlistRelations = relations(shortlists, ({ one }) => ({
  user: one(users, {
    fields: [shortlists.userId],
    references: [users.id],
  }),
  university: one(universities, {
    fields: [shortlists.universityId],
    references: [universities.id],
  }),
}));

export const lockedUniversityRelations = relations(lockedUniversities, ({ one }) => ({
  user: one(users, {
    fields: [lockedUniversities.userId],
    references: [users.id],
  }),
  university: one(universities, {
    fields: [lockedUniversities.universityId],
    references: [universities.id],
  }),
}));

export const taskRelations = relations(tasks, ({ one }) => ({
  user: one(tasks, {
    fields: [tasks.userId],
    references: [users.id],
  }),
}));

// Schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertProfileSchema = createInsertSchema(profiles).omit({
  id: true,
  userId: true,
  profileCompleted: true
});

export const insertTaskSchema = createInsertSchema(tasks).omit({
  id: true,
  userId: true,
  createdAt: true
});

export const insertShortlistSchema = createInsertSchema(shortlists).omit({
  id: true,
  userId: true
});

export const insertLockedUniversitySchema = createInsertSchema(lockedUniversities).omit({
  id: true,
  userId: true
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type University = typeof universities.$inferSelect;
export type Shortlist = typeof shortlists.$inferSelect;
export type LockedUniversity = typeof lockedUniversities.$inferSelect;
export type Task = typeof tasks.$inferSelect;
