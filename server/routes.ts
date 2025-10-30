import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertProjectSchema, insertAiConversationSchema, insertUserSchema } from "@shared/schema";
import { getCodeCompletion, generateCode, chatWithAI, explainCode, debugCode } from "./services/openai";
import { z } from "zod";
import simpleGit from 'simple-git';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import bcrypt from 'bcrypt';
import session from 'express-session';

// Recursively read all files in a directory, skipping .git
async function readFiles(dir: string, base = ''): Promise<Record<string, string>> {
  let files: Record<string, string> = {};
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === '.git') continue;
    const relPath = path.join(base, entry.name);
    const absPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const subFiles = await readFiles(absPath, relPath);
      files = { ...files, ...subFiles };
    } else {
      try {
        const content = await fs.readFile(absPath, 'utf8');
        files[relPath.replace(/\\/g, '/')] = content;
      } catch (e) {
        // skip binary or unreadable files
      }
    }
  }
  return files;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Session middleware
  app.use(session({
    secret: process.env.SESSION_SECRET || 'your-secret-key-here',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false, // Set to true in production with HTTPS
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  }));

  // Authentication middleware
  const requireAuth = (req: any, res: any, next: any) => {
    if (req.session?.userId) {
      next();
    } else {
      res.status(401).json({ error: "Authentication required" });
    }
  };

  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { username, email, password } = req.body;
      
      if (!username || !email || !password) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(409).json({ error: "Username already exists" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);
      
      // Create user (using username as both username and email for now)
      const userData = insertUserSchema.parse({
        username,
        password: hashedPassword
      });
      
      const user = await storage.createUser(userData);
      
      // Set session
      (req.session as any).userId = user.id;
      (req.session as any).username = user.username;
      
      res.status(201).json({ 
        message: "User created successfully", 
        user: { id: user.id, username: user.username } 
      });
    } catch (error) {
      console.error("Signup error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid user data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.post("/api/auth/signin", async (req, res) => {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: "Missing username or password" });
      }

      // Find user
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Check password
      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: "Invalid credentials" });
      }

      // Set session
      (req.session as any).userId = user.id;
      (req.session as any).username = user.username;
      
      res.json({ 
        message: "Signed in successfully", 
        user: { id: user.id, username: user.username } 
      });
    } catch (error) {
      console.error("Signin error:", error);
      res.status(500).json({ error: "Failed to sign in" });
    }
  });

  app.post("/api/auth/signout", (req, res) => {
    req.session?.destroy((err) => {
      if (err) {
        return res.status(500).json({ error: "Failed to sign out" });
      }
      res.clearCookie('connect.sid');
      res.json({ message: "Signed out successfully" });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if ((req.session as any)?.userId) {
      res.json({ 
        user: { 
          id: (req.session as any).userId, 
          username: (req.session as any).username 
        } 
      });
    } else {
      res.status(401).json({ error: "Not authenticated" });
    }
  });
  // Project routes
  app.get("/api/projects", requireAuth, async (req, res) => {
    try {
      const userId = (req.session as any).userId;
      const projects = await storage.getProjectsByUser(userId);
      res.json(projects);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch projects" });
    }
  });

  app.get("/api/projects/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const project = await storage.getProject(id);
      if (!project) {
        return res.status(404).json({ error: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch project" });
    }
  });

  app.post("/api/projects", requireAuth, async (req, res) => {
    try {
      const validatedData = insertProjectSchema.parse({
        ...req.body,
        userId: (req.session as any).userId
      });
      
      const project = await storage.createProject(validatedData);
      res.status(201).json(project);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: "Invalid project data", details: error.errors });
      }
      res.status(500).json({ error: "Failed to create project" });
    }
  });

  app.put("/api/projects/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const project = await storage.updateProject(id, req.body);
      res.json(project);
    } catch (error) {
      res.status(500).json({ error: "Failed to update project" });
    }
  });

  app.delete("/api/projects/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteProject(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete project" });
    }
  });

  // AI routes
  app.post("/api/ai/complete", async (req, res) => {
    try {
      const body = req.body;
      const code = body.code;
      const language = body.language;
      const cursor = body.cursor;
      const apiKey = body.apiKey;
      const model = body.model;
      if (!code || !language || !cursor) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const completion = await getCodeCompletion({ code, language, cursor, apiKey, model });
      res.json(completion);
    } catch (error) {
      res.status(500).json({ error: "Failed to get code completion" });
    }
  });

  app.post("/api/ai/generate", async (req, res) => {
    try {
      const body = req.body;
      const prompt = body.prompt;
      const language = body.language;
      const context = body.context;
      const apiKey = body.apiKey;
      const model = body.model;
      if (!prompt || !language) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const result = await generateCode({ prompt, language, context, apiKey, model });
      res.json({ actions: result.actions, raw: result.raw });
    } catch (error) {
      res.status(500).json({ error: "Failed to generate code" });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    try {
      const body = req.body;
      const messages = body.messages;
      const apiKey = body.apiKey;
      const model = body.model;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Invalid messages format" });
      }
      const response = await chatWithAI(messages, apiKey, model);
      return res.json({ response });
    } catch (error) {
      res.status(500).json({ error: "Failed to get AI response" });
    }
  });

  app.post("/api/ai/explain", async (req, res) => {
    try {
      const { code, language } = req.body;
      if (!code || !language) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      
      const explanation = await explainCode(code, language);
      res.json({ explanation });
    } catch (error) {
      res.status(500).json({ error: "Failed to explain code" });
    }
  });

  app.post("/api/ai/debug", async (req, res) => {
    try {
      const { code, language, error } = req.body;
      if (!code || !language) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      
      const debugSuggestion = await debugCode(code, language, error);
      res.json({ suggestion: debugSuggestion });
    } catch (error) {
      res.status(500).json({ error: "Failed to debug code" });
    }
  });

  // API key check endpoint
  app.post("/api/ai/check-key", async (req, res) => {
    const { apiKey, provider, model } = req.body;
    try {
      if (!apiKey || !provider) {
        return res.status(400).json({ valid: false, error: "Missing apiKey or provider" });
      }
      if (provider === "openai") {
        const OpenAI = (await import("openai")).default;
        const openai = new OpenAI({ apiKey });
        try {
          await openai.chat.completions.create({
            model: model || "gpt-4o",
            messages: [{ role: "user", content: "Hello" }],
            max_tokens: 1,
          });
          return res.json({ valid: true });
        } catch (err: any) {
          return res.json({ valid: false, error: err.message || String(err) });
        }
      } else if (provider === "gemini") {
        const { GoogleGenAI } = await import("@google/genai");
        const genAI = new GoogleGenAI({ apiKey });
        try {
          await genAI.models.generateContent({
            model: model || "gemini-2.5-flash",
            contents: [
              { role: "user", parts: [{ text: "Hello" }] }
            ],
            config: { maxOutputTokens: 1 }
          });
          return res.json({ valid: true });
        } catch (err: any) {
          return res.json({ valid: false, error: err.message || String(err) });
        }
      } else {
        return res.status(400).json({ valid: false, error: "Unknown provider" });
      }
    } catch (error: any) {
      return res.json({ valid: false, error: error.message || String(error) });
    }
  });

  // Get AI conversation for a project
  app.get("/api/ai/conversation/:projectId", async (req, res) => {
    try {
      const projectId = parseInt(req.params.projectId);
      const conversation = await storage.getAiConversation(projectId);
      res.json(conversation || { messages: [] });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch conversation" });
    }
  });

  // File preview/execution endpoint
  app.post("/api/preview", async (req, res) => {
    try {
      const { files } = req.body;
      if (!files || typeof files !== 'object') {
        return res.status(400).json({ error: "Invalid files format" });
      }
      
      // Return the files for preview (client will handle rendering)
      res.json({ files });
    } catch (error) {
      res.status(500).json({ error: "Failed to process preview" });
    }
  });

  app.post('/api/clone-repo', async (req, res) => {
    try {
      const { repoUrl } = req.body;
      if (!repoUrl || typeof repoUrl !== 'string') {
        return res.status(400).json({ error: 'Missing or invalid repoUrl' });
      }
      // Create a temp directory
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'icon-ide-clone-'));
      const git = simpleGit();
      await git.clone(repoUrl, tempDir);
      const files = await readFiles(tempDir);
      res.json({ files });
    } catch (error: any) {
      res.status(500).json({ error: 'Failed to clone repository', details: error?.message || String(error) });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
