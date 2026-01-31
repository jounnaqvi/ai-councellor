import dotenv from "dotenv";
dotenv.config();

import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { hashPassword, comparePasswords } from "./auth";
import { GoogleGenAI } from "@google/genai";

/* =========================
   GEMINI (NEW SDK)
========================= */

if (!process.env.GEMINI_API_KEY) {
  console.warn("⚠️ GEMINI_API_KEY not set");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY!,
});

/* =========================
   ROUTES
========================= */

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  /* ---------- AUTH SETUP ---------- */

  const PgSession = connectPg(session);

  app.use(
    session({
      store: new PgSession({
        pool,
        tableName: "session",
        createTableIfMissing: true,
      }),
      secret: process.env.SESSION_SECRET || "default_secret",
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) return done(null, false);
        if (!(await comparePasswords(password, user.password))) {
          return done(null, false);
        }
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  /* ---------- AUTH ROUTES ---------- */

  app.post(api.auth.register.path, async (req, res, next) => {
    try {
      const input = api.auth.register.input.parse(req.body);

      const existing = await storage.getUserByUsername(input.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await hashPassword(input.password);
      const user = await storage.createUser({
        ...input,
        password: hashedPassword,
      });

      await storage.createProfile(user.id, {
        fullName: input.fullName,
        profileCompleted: false,
      });

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(user);
      });
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json(err.errors);
      }
      next(err);
    }
  });

  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.logout(() => res.sendStatus(200));
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  /* ---------- AUTH MIDDLEWARE ---------- */

  const isAuthenticated = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) return next();
    res.sendStatus(401);
  };

  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth")) return next();
    isAuthenticated(req, res, next);
  });

  /* ---------- PROFILE ---------- */

  app.get(api.profile.get.path, async (req, res) => {
    const profile = await storage.getProfile((req.user as any).id);
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json(profile);
  });

  app.post(api.profile.update.path, async (req, res) => {
    const userId = (req.user as any).id;
    const input = api.profile.update.input.parse(req.body);

    const isComplete = !!(
      input.educationLevel &&
      input.intendedDegree &&
      input.budgetRange &&
      input.ieltsStatus
    );

    const profile = await storage.updateProfile(userId, {
      ...input,
      profileCompleted: isComplete,
    });

    res.json(profile);
  });

  /* ---------- UNIVERSITIES ---------- */

  app.get(api.universities.list.path, async (_, res) => {
    res.json(await storage.getUniversities());
  });

  app.get(api.universities.get.path, async (req, res) => {
    const uni = await storage.getUniversity(Number(req.params.id));
    if (!uni) return res.sendStatus(404);
    res.json(uni);
  });

  /* ---------- SHORTLIST ---------- */

  app.get(api.shortlist.list.path, async (req, res) => {
    res.json(await storage.getShortlist((req.user as any).id));
  });

  app.post(api.shortlist.add.path, async (req, res) => {
    try {
      const item = await storage.addToShortlist(
        (req.user as any).id,
        req.body.universityId
      );
      res.status(201).json(item);
    } catch {
      res.status(400).json({ message: "Already shortlisted" });
    }
  });

  app.delete(api.shortlist.remove.path, async (req, res) => {
    await storage.removeFromShortlist(
      (req.user as any).id,
      Number(req.params.id)
    );
    res.sendStatus(200);
  });

  /* ---------- TASKS ---------- */

  app.get(api.tasks.list.path, async (req, res) => {
    res.json(await storage.getTasks((req.user as any).id));
  });

  /* =========================
     GEMINI CHAT (WORKING)
  ========================= */

  app.post(api.chat.send.path, async (req, res) => {
    try {
      const userId = (req.user as any).id;
      const { message } = req.body;

      if (!message) {
        return res.status(400).json({ message: "Message required", actions: [] });
      }

      const profile = await storage.getProfile(userId);
      const shortlist = await storage.getShortlist(userId);
      const locked = await storage.getLockedUniversities(userId);

      const prompt = `
You are an expert AI Study Abroad Counsellor.

User Profile:
${JSON.stringify(profile, null, 2)}

Shortlisted Universities:
${shortlist.map(u => u.name).join(", ")}

Locked Universities:
${locked.map(u => u.name).join(", ")}

If suggesting universities, append:

ACTIONS:
[{"id":1,"name":"University Name"}]
`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt + "\n\nUser: " + message,
      });

      const text = response.text || "";

      const parts = text.split("ACTIONS:");
      const reply = parts[0].trim();

      let actions: any[] = [];
      if (parts[1]) {
        try {
          actions = JSON.parse(parts[1].trim());
        } catch {}
      }

      res.json({ message: reply, actions });

    } catch (e) {
      console.error("GEMINI 3 ERROR:", e);
      res.status(500).json({
        message: "Gemini service error",
        actions: [],
      });
    }
  });

  return httpServer;
}
