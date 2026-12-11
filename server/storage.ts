import {
  users, issues, timelineEvents, teams, issueAssignments, notifications,
  type User, type Issue, type TimelineEvent, type Team, type IssueAssignment, type Notification,
  type InsertIssue, type InsertTimelineEvent, type InsertTeam, type InsertIssueAssignment, type InsertNotification,
} from "../shared/schema.js";
import { db, pool } from "./db.js";
import { eq, and, desc, asc, sql, inArray, isNotNull, type SQL } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export type IssueStatus = Issue["status"];
export type IssueCategory = Issue["category"];
export type UserRole = User["role"];

export interface NewUser {
  username: string;
  email: string;
  name: string;
  password: string; // already hashed
  role: UserRole;
}

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: NewUser): Promise<User>;
  getAuthorities(): Promise<User[]>;

  // Issues
  getIssues(options?: { category?: string; status?: string; userId?: number; page?: number; limit?: number }): Promise<{ issues: Issue[]; total: number }>;
  getIssueById(id: number): Promise<Issue | undefined>;
  createIssue(userId: number, issue: InsertIssue, photoUrl?: string): Promise<Issue>;
  updateIssueStatus(id: number, status: IssueStatus, userId: number, note?: string, estimatedCompletionDate?: string): Promise<Issue>;

  // Timeline
  getIssueTimeline(issueId: number): Promise<TimelineEvent[]>;
  addTimelineEvent(event: InsertTimelineEvent): Promise<TimelineEvent>;

  // Teams
  getTeams(): Promise<Team[]>;
  getTeamById(id: number): Promise<Team | undefined>;
  createTeam(team: InsertTeam): Promise<Team>;

  // Assignments
  assignIssue(assignment: InsertIssueAssignment, teamName: string): Promise<IssueAssignment>;
  getIssueAssignment(issueId: number): Promise<IssueAssignment | undefined>;
  markAssignmentComplete(issueId: number): Promise<IssueAssignment | undefined>;
  recordDelayReason(issueId: number, reason: string): Promise<IssueAssignment | undefined>;

  // Notifications
  getNotifications(userId: number, options?: { isRead?: boolean; limit?: number }): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationRead(id: number, userId: number): Promise<Notification | undefined>;
  markAllNotificationsRead(userId: number): Promise<void>;
  getUnreadNotificationCount(userId: number): Promise<number>;

  // Dashboard & analytics
  getDashboardStats(userId?: number): Promise<{
    totalReports: number;
    resolvedIssues: number;
    inProgressIssues: number;
    delayedIssues: number;
  }>;
  getFrequentIssues(): Promise<{ category: string; count: number }[]>;
  getFrequentCities(): Promise<{ city: string; count: number }[]>;
  getDelayedAuthorities(): Promise<{ userId: number; username: string; delayCount: number }[]>;

  sessionStore: session.Store;
}

const ISSUE_CATEGORIES = issues.category.enumValues;
const ISSUE_STATUSES = issues.status.enumValues;

function isCategory(value: string | undefined): value is IssueCategory {
  return !!value && (ISSUE_CATEGORIES as readonly string[]).includes(value);
}

function isStatus(value: string | undefined): value is IssueStatus {
  return !!value && (ISSUE_STATUSES as readonly string[]).includes(value);
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;

  constructor() {
    // Sessions are stored in PostgreSQL so logins survive server restarts
    this.sessionStore = new PostgresSessionStore({
      pool,
      createTableIfMissing: true,
    });
  }

  // ---------- Users ----------
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email.toLowerCase())).limit(1);
    return user;
  }

  async createUser(user: NewUser): Promise<User> {
    const [created] = await db
      .insert(users)
      .values({ ...user, email: user.email.toLowerCase() })
      .returning();
    return created;
  }

  async getAuthorities(): Promise<User[]> {
    return db.select().from(users).where(inArray(users.role, ["authority", "admin"]));
  }

  // ---------- Issues ----------
  async getIssues(options?: { category?: string; status?: string; userId?: number; page?: number; limit?: number }): Promise<{ issues: Issue[]; total: number }> {
    const limit = Math.min(Math.max(options?.limit || 10, 1), 100);
    const page = Math.max(options?.page || 1, 1);
    const offset = (page - 1) * limit;

    // Combine every filter with AND (chaining .where() would overwrite earlier filters)
    const filters: SQL[] = [];
    if (isCategory(options?.category)) filters.push(eq(issues.category, options!.category as IssueCategory));
    if (isStatus(options?.status)) filters.push(eq(issues.status, options!.status as IssueStatus));
    if (options?.userId) filters.push(eq(issues.userId, options.userId));
    const where = filters.length ? and(...filters) : undefined;

    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(issues)
      .where(where);

    const result = await db
      .select()
      .from(issues)
      .where(where)
      .orderBy(desc(issues.createdAt))
      .limit(limit)
      .offset(offset);

    return { issues: result, total: Number(count) };
  }

  async getIssueById(id: number): Promise<Issue | undefined> {
    const [issue] = await db.select().from(issues).where(eq(issues.id, id)).limit(1);
    return issue;
  }

  async createIssue(userId: number, issueData: InsertIssue, photoUrl?: string): Promise<Issue> {
    const [issue] = await db
      .insert(issues)
      .values({
        ...issueData,
        userId,
        photoUrl: photoUrl || null,
        status: "reported",
        deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // default 2-week deadline
      })
      .returning();

    await this.addTimelineEvent({
      issueId: issue.id,
      status: "reported",
      note: "Issue reported by citizen",
      createdBy: userId,
    });

    return issue;
  }

  async updateIssueStatus(id: number, status: IssueStatus, userId: number, note?: string, estimatedCompletionDate?: string): Promise<Issue> {
    const completionDate = estimatedCompletionDate ? new Date(estimatedCompletionDate) : undefined;
    const validDate = completionDate && !Number.isNaN(completionDate.getTime()) ? completionDate : undefined;

    const [updatedIssue] = await db
      .update(issues)
      .set({
        status,
        updatedAt: new Date(),
        ...(validDate ? { estimatedCompletionDate: validDate } : {}),
      })
      .where(eq(issues.id, id))
      .returning();

    let timelineNote = note || `Status updated to ${status.replace("_", " ")}`;
    if (validDate) {
      timelineNote += ` (estimated completion: ${validDate.toLocaleDateString("en-IN")})`;
    }

    await this.addTimelineEvent({
      issueId: id,
      status,
      note: timelineNote,
      createdBy: userId,
    });

    return updatedIssue;
  }

  // ---------- Timeline ----------
  async getIssueTimeline(issueId: number): Promise<TimelineEvent[]> {
    return db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.issueId, issueId))
      .orderBy(asc(timelineEvents.createdAt), asc(timelineEvents.id));
  }

  async addTimelineEvent(event: InsertTimelineEvent): Promise<TimelineEvent> {
    const [timelineEvent] = await db.insert(timelineEvents).values(event).returning();
    return timelineEvent;
  }

  // ---------- Teams ----------
  async getTeams(): Promise<Team[]> {
    return db.select().from(teams).orderBy(asc(teams.name));
  }

  async getTeamById(id: number): Promise<Team | undefined> {
    const [team] = await db.select().from(teams).where(eq(teams.id, id)).limit(1);
    return team;
  }

  async createTeam(team: InsertTeam): Promise<Team> {
    const [newTeam] = await db.insert(teams).values(team).returning();
    return newTeam;
  }

  // ---------- Assignments ----------
  async assignIssue(assignment: InsertIssueAssignment, teamName: string): Promise<IssueAssignment> {
    // One active assignment per issue: replace any previous one
    await db.delete(issueAssignments).where(eq(issueAssignments.issueId, assignment.issueId));

    const [newAssignment] = await db.insert(issueAssignments).values(assignment).returning();

    await this.updateIssueStatus(
      assignment.issueId,
      "assigned",
      assignment.assignedBy,
      `Issue assigned to ${teamName}`,
    );

    return newAssignment;
  }

  async getIssueAssignment(issueId: number): Promise<IssueAssignment | undefined> {
    const [assignment] = await db
      .select()
      .from(issueAssignments)
      .where(eq(issueAssignments.issueId, issueId))
      .limit(1);
    return assignment;
  }

  async markAssignmentComplete(issueId: number): Promise<IssueAssignment | undefined> {
    const [assignment] = await db
      .update(issueAssignments)
      .set({ completedAt: new Date() })
      .where(eq(issueAssignments.issueId, issueId))
      .returning();
    return assignment;
  }

  async recordDelayReason(issueId: number, reason: string): Promise<IssueAssignment | undefined> {
    const [assignment] = await db
      .update(issueAssignments)
      .set({ delayReason: reason })
      .where(eq(issueAssignments.issueId, issueId))
      .returning();
    return assignment;
  }

  // ---------- Notifications ----------
  async getNotifications(userId: number, options?: { isRead?: boolean; limit?: number }): Promise<Notification[]> {
    const filters: SQL[] = [eq(notifications.userId, userId)];
    if (options?.isRead !== undefined) filters.push(eq(notifications.isRead, options.isRead));

    return db
      .select()
      .from(notifications)
      .where(and(...filters))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(Math.min(options?.limit || 20, 100));
  }

  async createNotification(notification: InsertNotification): Promise<Notification> {
    const [newNotification] = await db.insert(notifications).values(notification).returning();
    return newNotification;
  }

  async markNotificationRead(id: number, userId: number): Promise<Notification | undefined> {
    // Only the owner can mark their notification as read
    const [notification] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
      .returning();
    return notification;
  }

  async markAllNotificationsRead(userId: number): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  }

  async getUnreadNotificationCount(userId: number): Promise<number> {
    const [{ count }] = await db
      .select({ count: sql<number>`count(*)` })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
    return Number(count);
  }

  // ---------- Dashboard & analytics ----------
  async getDashboardStats(userId?: number) {
    const [row] = await db
      .select({
        totalReports: sql<number>`count(*)`,
        resolvedIssues: sql<number>`count(*) filter (where ${issues.status} = 'resolved')`,
        inProgressIssues: sql<number>`count(*) filter (where ${issues.status} = 'in_progress')`,
        delayedIssues: sql<number>`count(*) filter (where ${issues.status} = 'delayed')`,
      })
      .from(issues)
      .where(userId ? eq(issues.userId, userId) : undefined);

    return {
      totalReports: Number(row.totalReports),
      resolvedIssues: Number(row.resolvedIssues),
      inProgressIssues: Number(row.inProgressIssues),
      delayedIssues: Number(row.delayedIssues),
    };
  }

  async getFrequentIssues(): Promise<{ category: string; count: number }[]> {
    const rows = await db
      .select({ category: issues.category, count: sql<number>`count(*)` })
      .from(issues)
      .groupBy(issues.category)
      .orderBy(sql`count(*) desc`);

    return rows.map((r) => ({ category: r.category, count: Number(r.count) }));
  }

  async getFrequentCities(): Promise<{ city: string; count: number }[]> {
    // The city is taken as the last meaningful part of the address
    // ("12 MG Road, Andheri, Mumbai" -> "Mumbai")
    const rows = await db.select({ address: issues.address }).from(issues);

    const counts = new Map<string, number>();
    for (const { address } of rows) {
      const parts = (address || "")
        .split(",")
        .map((p) => p.trim())
        .filter((p) => p && !/^\d{6}$/.test(p) && !/^\d+$/.test(p));
      const city = parts.length ? parts[parts.length - 1] : "Unknown";
      counts.set(city, (counts.get(city) || 0) + 1);
    }

    return Array.from(counts, ([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  async getDelayedAuthorities(): Promise<{ userId: number; username: string; delayCount: number }[]> {
    const rows = await db
      .select({
        userId: issueAssignments.assignedBy,
        username: users.username,
        delayCount: sql<number>`count(*)`,
      })
      .from(issueAssignments)
      .innerJoin(users, eq(users.id, issueAssignments.assignedBy))
      .where(isNotNull(issueAssignments.delayReason))
      .groupBy(issueAssignments.assignedBy, users.username)
      .orderBy(sql`count(*) desc`)
      .limit(10);

    return rows.map((r) => ({ userId: r.userId, username: r.username, delayCount: Number(r.delayCount) }));
  }
}

export const storage = new DatabaseStorage();
