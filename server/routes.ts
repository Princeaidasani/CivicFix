import express, { type Express, type Request, type Response, type NextFunction } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { storage, type IssueStatus } from "./storage.js";
import { notify, pushUnreadCount } from "./realtime.js";
import { insertIssueSchema, insertTeamSchema, type User } from "../shared/schema.js";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(UPLOAD_DIR, { recursive: true });
      cb(null, UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${file.fieldname}-${uniqueSuffix}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => cb(null, file.mimetype.startsWith("image/")),
});

// ---------- Middleware ----------
const isAuthenticated = (req: Request, res: Response, next: NextFunction) => {
  if (req.isAuthenticated()) return next();
  res.status(401).json({ message: "Unauthorized" });
};

const isAuthority = (req: Request, res: Response, next: NextFunction) => {
  if (req.isAuthenticated() && (req.user.role === "authority" || req.user.role === "admin")) return next();
  res.status(403).json({ message: "Forbidden" });
};

const isAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (req.isAuthenticated() && req.user.role === "admin") return next();
  res.status(403).json({ message: "Forbidden" });
};

// ---------- Helpers ----------
function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function canView(user: User, issueOwnerId: number) {
  return user.role !== "citizen" || user.id === issueOwnerId;
}

function formatDate(value: string | Date) {
  return new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

const STATUS_MESSAGES: Partial<Record<IssueStatus, string>> = {
  reviewed: "Your issue has been reviewed and is being processed.",
  assigned: "Your issue has been assigned to a team.",
  in_progress: "Work has begun on your reported issue.",
  resolved: "Your issue has been resolved!",
  delayed: "Your issue has been delayed.",
};

const statusUpdateSchema = z.object({
  status: z.enum(["reviewed", "assigned", "in_progress", "resolved", "delayed"]),
  note: z.string().max(1000).optional(),
  estimatedCompletionDate: z.string().optional(),
});

export function registerRoutes(app: Express): Server {
  // Uploaded issue photos
  app.use("/uploads", express.static(UPLOAD_DIR));

  // ---------- Issues ----------
  app.get("/api/issues", isAuthenticated, async (req, res, next) => {
    try {
      const { category, status, page, limit } = req.query;
      const result = await storage.getIssues({
        category: category as string | undefined,
        status: status as string | undefined,
        // Citizens only ever see their own reports
        userId: req.user!.role === "citizen" ? req.user!.id : undefined,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 10,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/my-issues", isAuthenticated, async (req, res, next) => {
    try {
      const { page, limit, category, status } = req.query;
      const result = await storage.getIssues({
        userId: req.user!.id,
        category: category as string | undefined,
        status: status as string | undefined,
        page: page ? parseInt(page as string) : 1,
        limit: limit ? parseInt(limit as string) : 10,
      });
      res.json(result);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/issues/:id", isAuthenticated, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });
      if (!canView(req.user!, issue.userId)) {
        return res.status(403).json({ message: "You do not have permission to view this issue" });
      }

      res.json(issue);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/issues", isAuthenticated, upload.single("photo"), async (req, res, next) => {
    try {
      let body: unknown;
      try {
        body = typeof req.body.data === "string" ? JSON.parse(req.body.data) : req.body;
      } catch {
        return res.status(400).json({ message: "Invalid issue data" });
      }

      const parsed = insertIssueSchema.safeParse(body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Validation error", errors: parsed.error.errors });
      }

      const photoUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
      const issue = await storage.createIssue(req.user!.id, parsed.data, photoUrl);

      // Let every authority know a new issue came in
      const authorities = await storage.getAuthorities();
      await Promise.all(
        authorities.map((authority) =>
          notify({
            userId: authority.id,
            issueId: issue.id,
            status: "reported",
            message: `New ${issue.category.replace("_", " ")} issue reported: ${issue.title}`,
          }),
        ),
      );

      res.status(201).json(issue);
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/issues/:id/timeline", isAuthenticated, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });
      if (!canView(req.user!, issue.userId)) {
        return res.status(403).json({ message: "You do not have permission to view this issue" });
      }

      res.json(await storage.getIssueTimeline(issueId));
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/issues/:id/assignment", isAuthenticated, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });
      if (!canView(req.user!, issue.userId)) {
        return res.status(403).json({ message: "You do not have permission to view this issue" });
      }

      const assignment = await storage.getIssueAssignment(issueId);
      if (!assignment) return res.status(404).json({ message: "Assignment not found" });

      const team = await storage.getTeamById(assignment.teamId);
      res.json({ ...assignment, team: team ?? null });
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/issues/:id/status", isAuthority, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });

      const parsed = statusUpdateSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid status" });
      const { status, note, estimatedCompletionDate } = parsed.data;

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });

      const updatedIssue = await storage.updateIssueStatus(issueId, status, req.user!.id, note, estimatedCompletionDate);

      let message = STATUS_MESSAGES[status]!;
      if (status === "in_progress" && estimatedCompletionDate) {
        message = `Work has begun on your reported issue. Estimated completion: ${formatDate(estimatedCompletionDate)}.`;
      }
      await notify({ userId: issue.userId, issueId: issue.id, status, message });

      res.json(updatedIssue);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/issues/:id/update-completion-date", isAuthority, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });

      const { estimatedCompletionDate, note } = req.body ?? {};
      if (!estimatedCompletionDate || Number.isNaN(new Date(estimatedCompletionDate).getTime())) {
        return res.status(400).json({ message: "A valid estimated completion date is required" });
      }

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });

      const updatedIssue = await storage.updateIssueStatus(
        issueId,
        issue.status,
        req.user!.id,
        note || "Updated estimated completion date",
        estimatedCompletionDate,
      );

      await notify({
        userId: issue.userId,
        issueId: issue.id,
        status: issue.status,
        message: `The estimated completion date for your issue is now ${formatDate(estimatedCompletionDate)}.`,
      });

      res.json(updatedIssue);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/issues/:id/assign", isAuthority, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      const teamId = Number(req.body?.teamId);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });
      if (!Number.isInteger(teamId) || teamId <= 0) return res.status(400).json({ message: "Team ID is required" });

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });

      const team = await storage.getTeamById(teamId);
      if (!team) return res.status(404).json({ message: "Team not found" });

      const assignment = await storage.assignIssue({ issueId, teamId, assignedBy: req.user!.id }, team.name);

      await notify({
        userId: issue.userId,
        issueId: issue.id,
        status: "assigned",
        message: `Your issue has been assigned to ${team.name}.`,
      });

      res.status(201).json(assignment);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/issues/:id/complete", isAuthority, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });

      await storage.markAssignmentComplete(issueId);
      const updatedIssue = await storage.updateIssueStatus(issueId, "resolved", req.user!.id, "Issue resolved by assigned team");

      await notify({ userId: issue.userId, issueId: issue.id, status: "resolved", message: "Your issue has been resolved!" });

      res.json(updatedIssue);
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/issues/:id/delay", isAuthority, async (req, res, next) => {
    try {
      const issueId = parseId(req.params.id);
      if (!issueId) return res.status(400).json({ message: "Invalid issue id" });

      const reason = typeof req.body?.reason === "string" ? req.body.reason.trim() : "";
      if (!reason) return res.status(400).json({ message: "Delay reason is required" });

      const issue = await storage.getIssueById(issueId);
      if (!issue) return res.status(404).json({ message: "Issue not found" });

      await storage.recordDelayReason(issueId, reason);
      const updatedIssue = await storage.updateIssueStatus(issueId, "delayed", req.user!.id, `Issue delayed: ${reason}`);

      await notify({
        userId: issue.userId,
        issueId: issue.id,
        status: "delayed",
        message: `Your issue has been delayed. Reason: ${reason}`,
      });

      res.json(updatedIssue);
    } catch (err) {
      next(err);
    }
  });

  // ---------- Teams ----------
  app.get("/api/teams", isAuthority, async (_req, res, next) => {
    try {
      res.json(await storage.getTeams());
    } catch (err) {
      next(err);
    }
  });

  app.post("/api/teams", isAdmin, async (req, res, next) => {
    try {
      const parsed = insertTeamSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Validation error", errors: parsed.error.errors });
      res.status(201).json(await storage.createTeam(parsed.data));
    } catch (err) {
      next(err);
    }
  });

  // ---------- Dashboard ----------
  app.get("/api/dashboard/stats", isAuthenticated, async (req, res, next) => {
    try {
      // Citizens see stats for their own reports; authorities see everything
      const userId = req.user!.role === "citizen" ? req.user!.id : undefined;
      res.json(await storage.getDashboardStats(userId));
    } catch (err) {
      next(err);
    }
  });

  // ---------- Notifications ----------
  app.get("/api/notifications", isAuthenticated, async (req, res, next) => {
    try {
      const { isRead, limit } = req.query;
      res.json(
        await storage.getNotifications(req.user!.id, {
          isRead: isRead !== undefined ? isRead === "true" : undefined,
          limit: limit ? parseInt(limit as string) : undefined,
        }),
      );
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/notifications/unread-count", isAuthenticated, async (req, res, next) => {
    try {
      res.json({ count: await storage.getUnreadNotificationCount(req.user!.id) });
    } catch (err) {
      next(err);
    }
  });

  const markRead = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = parseId(req.params.id);
      if (!id) return res.status(400).json({ message: "Invalid notification id" });

      const notification = await storage.markNotificationRead(id, req.user!.id);
      if (!notification) return res.status(404).json({ message: "Notification not found" });

      await pushUnreadCount(req.user!.id);
      res.json(notification);
    } catch (err) {
      next(err);
    }
  };
  // Both paths are used by the frontend
  app.post("/api/notifications/:id/read", isAuthenticated, markRead);
  app.post("/api/notifications/:id/mark-read", isAuthenticated, markRead);

  app.post("/api/notifications/mark-all-read", isAuthenticated, async (req, res, next) => {
    try {
      await storage.markAllNotificationsRead(req.user!.id);
      await pushUnreadCount(req.user!.id);
      res.json({ success: true });
    } catch (err) {
      next(err);
    }
  });

  // ---------- Admin & analytics ----------
  app.get("/api/admin/frequent-issues", isAuthority, async (_req, res, next) => {
    try {
      res.json(await storage.getFrequentIssues());
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/admin/frequent-cities", isAuthority, async (_req, res, next) => {
    try {
      res.json(await storage.getFrequentCities());
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/admin/delayed-authorities", isAdmin, async (_req, res, next) => {
    try {
      res.json(await storage.getDelayedAuthorities());
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/analytics/cities", isAuthority, async (_req, res, next) => {
    try {
      const cities = await storage.getFrequentCities();
      res.json(cities.map((c) => ({ city: c.city, issues: c.count })));
    } catch (err) {
      next(err);
    }
  });

  app.get("/api/analytics/categories", isAuthority, async (_req, res, next) => {
    try {
      const categories = await storage.getFrequentIssues();
      res.json(categories.map((c) => ({ category: c.category, issues: c.count })));
    } catch (err) {
      next(err);
    }
  });

  // Unknown API routes return JSON instead of the React page
  app.use("/api", (_req, res) => {
    res.status(404).json({ message: "Not found" });
  });

  return createServer(app);
}
