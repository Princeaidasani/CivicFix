import { pgTable, text, serial, integer, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Enums
export const userRoleEnum = pgEnum('user_role', ['citizen', 'authority', 'admin']);
export const issueCategoryEnum = pgEnum('issue_category', ['pothole', 'streetlight', 'graffiti', 'dead_animal', 'garbage']);
export const issueStatusEnum = pgEnum('issue_status', ['reported', 'reviewed', 'assigned', 'in_progress', 'resolved', 'delayed']);

// Users table
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  role: userRoleEnum("role").notNull().default('citizen'),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Issues table
export const issues = pgTable("issues", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  category: issueCategoryEnum("category").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  address: text("address").notNull(),
  latitude: text("latitude"),
  longitude: text("longitude"),
  photoUrl: text("photo_url"),
  status: issueStatusEnum("status").notNull().default('reported'),
  deadline: timestamp("deadline", { withTimezone: true }),
  estimatedCompletionDate: timestamp("estimated_completion_date", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// Timeline events for issue status tracking
export const timelineEvents = pgTable("timeline_events", {
  id: serial("id").primaryKey(),
  issueId: integer("issue_id").notNull().references(() => issues.id),
  status: issueStatusEnum("status").notNull(),
  note: text("note"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Team assignments for issues
export const teams = pgTable("teams", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  department: text("department").notNull(),
  contactPerson: text("contact_person"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
});

export const issueAssignments = pgTable("issue_assignments", {
  id: serial("id").primaryKey(),
  issueId: integer("issue_id").notNull().references(() => issues.id),
  teamId: integer("team_id").notNull().references(() => teams.id),
  assignedBy: integer("assigned_by").notNull().references(() => users.id),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  delayReason: text("delay_reason"),
});

// Notifications for both authorities and users
export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  issueId: integer("issue_id").notNull().references(() => issues.id),
  message: text("message").notNull(),
  status: issueStatusEnum("status").notNull(),
  isRead: boolean("is_read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// Notifications relations
export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  issue: one(issues, {
    fields: [notifications.issueId],
    references: [issues.id],
  }),
}));

// Setting up relations
export const usersRelations = relations(users, ({ many }) => ({
  issues: many(issues),
  timelineEvents: many(timelineEvents, { relationName: "createdByUser" }),
  issueAssignments: many(issueAssignments, { relationName: "assignedByUser" }),
  notifications: many(notifications),
}));

export const issuesRelations = relations(issues, ({ one, many }) => ({
  user: one(users, {
    fields: [issues.userId],
    references: [users.id],
  }),
  timelineEvents: many(timelineEvents),
  issueAssignments: many(issueAssignments),
  notifications: many(notifications),
}));

export const timelineEventsRelations = relations(timelineEvents, ({ one }) => ({
  issue: one(issues, {
    fields: [timelineEvents.issueId],
    references: [issues.id],
  }),
  createdByUser: one(users, {
    fields: [timelineEvents.createdBy],
    references: [users.id],
    relationName: "createdByUser",
  }),
}));

export const teamsRelations = relations(teams, ({ many }) => ({
  issueAssignments: many(issueAssignments),
}));

export const issueAssignmentsRelations = relations(issueAssignments, ({ one }) => ({
  issue: one(issues, {
    fields: [issueAssignments.issueId],
    references: [issues.id],
  }),
  team: one(teams, {
    fields: [issueAssignments.teamId],
    references: [teams.id],
  }),
  assignedByUser: one(users, {
    fields: [issueAssignments.assignedBy],
    references: [users.id],
    relationName: "assignedByUser",
  }),
}));

// Insert Schemas
export const insertUserSchema = createInsertSchema(users).omit({ 
  id: true,
  createdAt: true
});

export const insertIssueSchema = createInsertSchema(issues).omit({ 
  id: true,
  createdAt: true,
  updatedAt: true,
  userId: true,
  status: true,
  deadline: true,
  estimatedCompletionDate: true
});

export const insertTimelineEventSchema = createInsertSchema(timelineEvents).omit({ 
  id: true,
  createdAt: true
});

export const insertTeamSchema = createInsertSchema(teams).omit({ 
  id: true
});

export const insertIssueAssignmentSchema = createInsertSchema(issueAssignments).omit({ 
  id: true,
  assignedAt: true,
  completedAt: true
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  isRead: true
});

// Select Types
export type User = typeof users.$inferSelect;
export type Issue = typeof issues.$inferSelect;
export type TimelineEvent = typeof timelineEvents.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type IssueAssignment = typeof issueAssignments.$inferSelect;
export type Notification = typeof notifications.$inferSelect;

// Insert Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertIssue = z.infer<typeof insertIssueSchema>;
export type InsertTimelineEvent = z.infer<typeof insertTimelineEventSchema>;
export type InsertTeam = z.infer<typeof insertTeamSchema>;
export type InsertIssueAssignment = z.infer<typeof insertIssueAssignmentSchema>;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;

// Shared validation schemas
export const loginSchema = z.object({
  email: z.string().email("Must be a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  email: z.string().email("Must be a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  username: z.string().min(3, "Username must be at least 3 characters"),
  name: z.string().min(2, "Name is required"),
  role: z.enum(['citizen', 'authority', 'admin']).default('citizen'),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

// Types
export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
