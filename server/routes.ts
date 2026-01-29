import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api, errorSchemas } from "@shared/routes";
import { z } from "zod";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";
import { hashPassword, comparePasswords } from "./auth";
import { OpenAI } from "openai";

// Initialize OpenAI (using env vars from integration)
const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // --- Auth Setup ---
  const PgSession = connectPg(session);
  
  app.use(session({
    store: new PgSession({ pool, tableName: 'session' }),
    secret: process.env.SESSION_SECRET || "default_secret",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 } // 30 days
  }));

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(new LocalStrategy(async (username, password, done) => {
    try {
      const user = await storage.getUserByUsername(username);
      if (!user) return done(null, false, { message: "Incorrect username." });
      if (!(await comparePasswords(password, user.password))) {
        return done(null, false, { message: "Incorrect password." });
      }
      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }));

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // --- Auth Routes ---
  app.post(api.auth.register.path, async (req, res, next) => {
    try {
      const input = api.auth.register.input.parse(req.body);
      const existing = await storage.getUserByUsername(input.username);
      if (existing) return res.status(400).json({ message: "Username already exists" });

      const hashedPassword = await hashPassword(input.password);
      const user = await storage.createUser({ ...input, password: hashedPassword });
      
      // Initialize profile
      await storage.createProfile(user.id, {
        fullName: input.fullName,
        profileCompleted: false
      });

      req.login(user, (err) => {
        if (err) return next(err);
        res.status(201).json(user);
      });
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err.errors);
      next(err);
    }
  });

  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res) => {
    req.logout(() => {
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  // --- Protected Middleware ---
  const isAuthenticated = (req: any, res: any, next: any) => {
    if (req.isAuthenticated()) return next();
    res.sendStatus(401);
  };

  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth")) return next();
    if (req.path === "/user") return next(); // handled above
    if (req.path === "/register") return next(); // handled above
    if (req.path === "/login") return next(); // handled above
    if (req.path === "/logout") return next(); // handled above
    isAuthenticated(req, res, next);
  });

  // --- Profile Routes ---
  app.get(api.profile.get.path, async (req, res) => {
    const profile = await storage.getProfile((req.user as any).id);
    if (!profile) return res.status(404).json({ message: "Profile not found" });
    res.json(profile);
  });

  app.post(api.profile.update.path, async (req, res) => {
    const userId = (req.user as any).id;
    try {
      const input = api.profile.update.input.parse(req.body);
      let profile = await storage.getProfile(userId);
      
      // Check completion status (simple logic)
      const isComplete = !!(input.educationLevel && input.intendedDegree && input.budgetRange && input.ieltsStatus);
      const updates = { ...input, profileCompleted: isComplete };

      if (!profile) {
        // Should exist from registration, but just in case
         profile = await storage.createProfile(userId, { fullName: "User", ...updates });
      } else {
         profile = await storage.updateProfile(userId, updates);
      }
      res.json(profile);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json(err.errors);
      throw err;
    }
  });

  // --- University Routes ---
  app.get(api.universities.list.path, async (req, res) => {
    const unis = await storage.getUniversities();
    res.json(unis);
  });

  app.get(api.universities.get.path, async (req, res) => {
    const uni = await storage.getUniversity(Number(req.params.id));
    if (!uni) return res.status(404).json({ message: "Not found" });
    res.json(uni);
  });

  // --- Shortlist Routes ---
  app.get(api.shortlist.list.path, async (req, res) => {
    const list = await storage.getShortlist((req.user as any).id);
    res.json(list);
  });

  app.post(api.shortlist.add.path, async (req, res) => {
    const userId = (req.user as any).id;
    const { universityId } = req.body;
    try {
      const item = await storage.addToShortlist(userId, universityId);
      res.status(201).json(item);
    } catch (e) {
      res.status(400).json({ message: "Already shortlisted or invalid" });
    }
  });

  app.delete(api.shortlist.remove.path, async (req, res) => {
    const userId = (req.user as any).id;
    await storage.removeFromShortlist(userId, Number(req.params.id));
    res.sendStatus(200);
  });

  // --- Locked Routes ---
  app.get(api.locked.get.path, async (req, res) => {
    const list = await storage.getLockedUniversities((req.user as any).id);
    res.json(list);
  });

  app.post(api.locked.add.path, async (req, res) => {
    const userId = (req.user as any).id;
    const { universityId } = req.body;
    // Rule: logic to allow locking? (e.g. max 1) - Implementing unrestricted for now or enforce logic in frontend/AI
    const item = await storage.addLockedUniversity(userId, universityId);
    
    // Auto-generate tasks when a university is locked
    await storage.createTask(userId, { 
      title: "Draft SOP", 
      description: "Write your Statement of Purpose",
      status: "pending",
      isAiGenerated: true
    });
    await storage.createTask(userId, { 
      title: "Request Transcripts", 
      description: "Get official transcripts from your previous institution",
      status: "pending",
      isAiGenerated: true
    });

    res.status(201).json(item);
  });

  app.delete(api.locked.remove.path, async (req, res) => {
    const userId = (req.user as any).id;
    await storage.removeLockedUniversity(userId, Number(req.params.id));
    res.sendStatus(200);
  });

  // --- Task Routes ---
  app.get(api.tasks.list.path, async (req, res) => {
    const list = await storage.getTasks((req.user as any).id);
    res.json(list);
  });

  app.post(api.tasks.create.path, async (req, res) => {
    const userId = (req.user as any).id;
    const task = await storage.createTask(userId, req.body);
    res.status(201).json(task);
  });

  app.patch(api.tasks.update.path, async (req, res) => {
    const task = await storage.updateTask(Number(req.params.id), req.body);
    res.json(task);
  });

  // --- Chat Route ---
  app.post(api.chat.send.path, async (req, res) => {
    const userId = (req.user as any).id;
    const { message } = req.body;
    
    // Gather Context
    const profile = await storage.getProfile(userId);
    const shortlist = await storage.getShortlist(userId);
    const locked = await storage.getLockedUniversities(userId);
    
    // System Prompt
    const systemPrompt = `
      You are an expert AI Study Abroad Counsellor. 
      User Profile: ${JSON.stringify(profile)}
      Shortlisted Universities: ${shortlist.map(u => u.name).join(", ")}
      Locked Universities: ${locked.map(u => u.name).join(", ")}
      
      Your goal is to guide the student from confusion to clarity.
      Be encouraging, realistic, and helpful.
      If the student asks for university recommendations, suggest real universities based on their profile.
      
      You can recommend actions formatted as JSON at the end of your response like:
      
      Response text...
      
      ACTIONS:
      [{"type": "suggest_university", "data": {"name": "Uni Name", "id": 123}}]
    `;

    try {
      const completion = await openai.chat.completions.create({
        model: "gpt-5.2",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message }
        ],
        max_tokens: 500
      });

      const responseContent = completion.choices[0].message.content || "";
      
      // Simple parsing (could be robustified)
      const actionSplit = responseContent.split("ACTIONS:");
      const textResponse = actionSplit[0].trim();
      let actions = [];
      if (actionSplit[1]) {
        try {
          actions = JSON.parse(actionSplit[1].trim());
        } catch (e) {}
      }

      res.json({ message: textResponse, actions });
    } catch (e) {
      console.error("AI Error:", e);
      res.status(500).json({ message: "Sorry, I'm having trouble connecting to the counselling service right now." });
    }
  });

  // Seed Data
  await seed();

  return httpServer;
}

async function seed() {
  const unis = await storage.getUniversities();
  if (unis.length === 0) {
    await storage.createUniversity({
      name: "Harvard University",
      country: "USA",
      avgTuition: "$55,000",
      rankingTier: "Top 10",
      acceptanceDifficulty: "Dream",
      details: { risk: "High", acceptanceRate: "4%" }
    });
    await storage.createUniversity({
      name: "University of Melbourne",
      country: "Australia",
      avgTuition: "$30,000",
      rankingTier: "Top 50",
      acceptanceDifficulty: "Target",
      details: { risk: "Medium", acceptanceRate: "30%" }
    });
    await storage.createUniversity({
      name: "Arizona State University",
      country: "USA",
      avgTuition: "$25,000",
      rankingTier: "Top 200",
      acceptanceDifficulty: "Safe",
      details: { risk: "Low", acceptanceRate: "85%" }
    });
     await storage.createUniversity({
      name: "University of Toronto",
      country: "Canada",
      avgTuition: "$40,000",
      rankingTier: "Top 30",
      acceptanceDifficulty: "Target",
      details: { risk: "Medium", acceptanceRate: "43%" }
    });
  }
}
