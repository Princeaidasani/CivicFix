import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import type { Express, RequestHandler } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { z } from "zod";
import { storage } from "./storage.js";
import type { User as SelectUser } from "../shared/schema.js";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  username: z.string().min(3),
  name: z.string().min(2),
  role: z.enum(["citizen", "authority", "admin"]).default("citizen"),
});

const scryptAsync = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(provided: string, stored: string) {
  const [hash, salt] = stored.split(".");
  if (!hash || !salt) return false;
  const hashBuffer = Buffer.from(hash, "hex");
  const providedBuffer = (await scryptAsync(provided, salt, 64)) as Buffer;
  return hashBuffer.length === providedBuffer.length && timingSafeEqual(hashBuffer, providedBuffer);
}

function withoutPassword(user: SelectUser) {
  const { password: _password, ...rest } = user;
  return rest;
}

const isProduction = process.env.NODE_ENV === "production";

if (isProduction && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET must be set in production");
}

// Exported so the WebSocket server can read the same login session
export const sessionMiddleware: RequestHandler = session({
  secret: process.env.SESSION_SECRET || "civicfix-dev-secret-change-me",
  resave: false,
  saveUninitialized: false,
  store: storage.sessionStore,
  cookie: {
    secure: "auto", // HTTPS-only cookie when served over HTTPS (behind a proxy too), plain cookie on localhost
    maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
    sameSite: "lax",
    httpOnly: true,
  },
});

// Set ALLOW_STAFF_SIGNUP=false to stop authority/admin accounts from self-registering
const allowStaffSignup = process.env.ALLOW_STAFF_SIGNUP !== "false";

export function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy({ usernameField: "email", passwordField: "password" }, async (email, password, done) => {
      try {
        const user = await storage.getUserByEmail(email);
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false, { message: "Invalid email or password" });
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user ?? false);
    } catch (err) {
      done(err);
    }
  });

  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = registerSchema.parse(req.body);

      if (data.role !== "citizen" && !allowStaffSignup) {
        return res.status(403).json({ message: "Authority accounts are created by an administrator" });
      }

      if (await storage.getUserByEmail(data.email)) {
        return res.status(400).json({ message: "Email already exists" });
      }
      if (await storage.getUserByUsername(data.username)) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const user = await storage.createUser({
        ...data,
        password: await hashPassword(data.password),
      });

      req.login(user, (loginErr) => {
        if (loginErr) {
          console.error("Login error after registration:", loginErr);
          return res.status(500).json({ message: "Registration successful but failed to log in" });
        }
        return res.status(201).json({ user: withoutPassword(user) });
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Validation error", errors: err.errors });
      }
      console.error("Registration error:", err);
      return res.status(500).json({ message: "Failed to register user" });
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: "Validation error", errors: parsed.error.errors });
    }

    passport.authenticate("local", (err: Error | null, user: SelectUser | false, info?: { message: string }) => {
      if (err) {
        console.error("Login error:", err);
        return res.status(500).json({ message: "Internal server error" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Invalid email or password" });
      }

      req.login(user, (loginErr) => {
        if (loginErr) {
          console.error("Login error:", loginErr);
          return res.status(500).json({ message: "Failed to establish session" });
        }
        return res.json({ user: withoutPassword(user) });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.sendStatus(200);
      });
    });
  });

  app.get("/api/auth/user", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    res.json(withoutPassword(req.user));
  });
}
