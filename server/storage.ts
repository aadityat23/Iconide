import { users, projects, aiConversations, type User, type InsertUser, type Project, type InsertProject, type AiConversation, type InsertAiConversation } from "@shared/schema";
import { db } from './db';
import { eq } from 'drizzle-orm';

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Project methods
  getProject(id: number): Promise<Project | undefined>;
  getProjectsByUser(userId: number): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(id: number, updates: Partial<Project>): Promise<Project>;
  deleteProject(id: number): Promise<void>;
  
  // AI Conversation methods
  getAiConversation(projectId: number): Promise<AiConversation | undefined>;
  createAiConversation(conversation: InsertAiConversation): Promise<AiConversation>;
  updateAiConversation(id: number, updates: Partial<AiConversation>): Promise<AiConversation>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private projects: Map<number, Project>;
  private aiConversations: Map<number, AiConversation>;
  private currentUserId: number;
  private currentProjectId: number;
  private currentConversationId: number;

  constructor() {
    this.users = new Map();
    this.projects = new Map();
    this.aiConversations = new Map();
    this.currentUserId = 1;
    this.currentProjectId = 1;
    this.currentConversationId = 1;
    
    // Create default user and project
    this.initializeDefaults();
  }

  private initializeDefaults() {
    const defaultUser: User = {
      id: 1,
      username: "developer",
      password: "password"
    };
    this.users.set(1, defaultUser);
    
    const defaultProject: Project = {
      id: 1,
      name: "My First Project",
      userId: 1,
      files: {
        "index.html": `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My App</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <div class="container">
        <h1>Welcome to My App</h1>
        <p>This is a sample application built with Icon IDE.</p>
        <button id="myButton" class="btn-primary">Click Me</button>
    </div>
    <script src="script.js"></script>
</body>
</html>`,
        "style.css": `body {
    font-family: 'Inter', sans-serif;
    margin: 0;
    padding: 0;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: #333;
}

.container {
    max-width: 800px;
    margin: 50px auto;
    padding: 40px;
    background: white;
    border-radius: 10px;
    box-shadow: 0 20px 40px rgba(0,0,0,0.1);
    text-align: center;
}

h1 {
    font-size: 2.5em;
    margin-bottom: 20px;
    color: #333;
}

p {
    font-size: 1.2em;
    margin-bottom: 30px;
    color: #666;
}

.btn-primary {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    border: none;
    padding: 15px 30px;
    font-size: 1.1em;
    color: white;
    border-radius: 5px;
    cursor: pointer;
    transition: transform 0.2s;
}

.btn-primary:hover {
    transform: translateY(-2px);
}`,
        "script.js": `document.addEventListener('DOMContentLoaded', function() {
    const button = document.getElementById('myButton');
    
    button.addEventListener('click', function() {
        alert('Hello from Icon IDE!');
        
        // Add some animation
        button.style.transform = 'scale(0.95)';
        setTimeout(() => {
            button.style.transform = 'scale(1)';
        }, 100);
    });
    
    // Add a simple counter
    let clickCount = 0;
    button.addEventListener('click', function() {
        clickCount++;
        console.log('Button clicked ' + clickCount + ' times');
    });
});`
      },
      template: "html",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.projects.set(1, defaultProject);
    this.currentProjectId = 2;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getProject(id: number): Promise<Project | undefined> {
    return this.projects.get(id);
  }

  async getProjectsByUser(userId: number): Promise<Project[]> {
    return Array.from(this.projects.values()).filter(project => project.userId === userId);
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const id = this.currentProjectId++;
    const project: Project = {
      ...insertProject,
      id,
      userId: insertProject.userId || null,
      files: insertProject.files || {},
      template: insertProject.template || "html",
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.projects.set(id, project);
    return project;
  }

  async updateProject(id: number, updates: Partial<Project>): Promise<Project> {
    const project = this.projects.get(id);
    if (!project) {
      throw new Error("Project not found");
    }
    
    const updatedProject = { 
      ...project, 
      ...updates, 
      updatedAt: new Date() 
    };
    this.projects.set(id, updatedProject);
    return updatedProject;
  }

  async deleteProject(id: number): Promise<void> {
    this.projects.delete(id);
  }

  async getAiConversation(projectId: number): Promise<AiConversation | undefined> {
    return Array.from(this.aiConversations.values()).find(conv => conv.projectId === projectId);
  }

  async createAiConversation(insertConversation: InsertAiConversation): Promise<AiConversation> {
    const id = this.currentConversationId++;
    const conversation: AiConversation = {
      ...insertConversation,
      id,
      projectId: insertConversation.projectId || null,
      messages: (insertConversation.messages || []) as {role: string; content: string}[],
      createdAt: new Date()
    };
    this.aiConversations.set(id, conversation);
    return conversation;
  }

  async updateAiConversation(id: number, updates: Partial<AiConversation>): Promise<AiConversation> {
    const conversation = this.aiConversations.get(id);
    if (!conversation) {
      throw new Error("Conversation not found");
    }
    
    const updatedConversation = { ...conversation, ...updates };
    this.aiConversations.set(id, updatedConversation);
    return updatedConversation;
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getProject(id: number): Promise<Project | undefined> {
    const [project] = await db.select().from(projects).where(eq(projects.id, id));
    return project || undefined;
  }

  async getProjectsByUser(userId: number): Promise<Project[]> {
    return await db.select().from(projects).where(eq(projects.userId, userId));
  }

  async createProject(insertProject: InsertProject): Promise<Project> {
    const [project] = await db
      .insert(projects)
      .values(insertProject)
      .returning();
    return project;
  }

  async updateProject(id: number, updates: Partial<Project>): Promise<Project> {
    const [project] = await db
      .update(projects)
      .set(updates)
      .where(eq(projects.id, id))
      .returning();
    return project;
  }

  async deleteProject(id: number): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  async getAiConversation(projectId: number): Promise<AiConversation | undefined> {
    const [conversation] = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.projectId, projectId));
    return conversation || undefined;
  }

  async createAiConversation(insertConversation: InsertAiConversation): Promise<AiConversation> {
    const conversationData = {
      projectId: insertConversation.projectId || null,
      messages: insertConversation.messages || []
    };
    
    const [conversation] = await db
      .insert(aiConversations)
      .values(conversationData)
      .returning();
    return conversation;
  }

  async updateAiConversation(id: number, updates: Partial<AiConversation>): Promise<AiConversation> {
    const [conversation] = await db
      .update(aiConversations)
      .set(updates)
      .where(eq(aiConversations.id, id))
      .returning();
    return conversation;
  }
}

export const storage = new DatabaseStorage();
