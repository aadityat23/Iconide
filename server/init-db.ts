import { db } from './db';
import { users, projects, aiConversations } from "@shared/schema";
import { sql } from 'drizzle-orm';

async function initDatabase() {
  try {
    console.log('Initializing database...');
    
    // Create tables if they don't exist
    // Note: In production, you should use proper migrations
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL
      )
    `);
    
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        user_id INTEGER REFERENCES users(id),
        files TEXT DEFAULT '{}',
        template TEXT DEFAULT 'html',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    await db.run(sql`
      CREATE TABLE IF NOT EXISTS ai_conversations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER REFERENCES projects(id),
        messages TEXT DEFAULT '[]',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    console.log('Database tables created successfully');
    
    // Test the connection
    const result = await db.select().from(users).limit(1);
    console.log('Database connection successful');
    
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  initDatabase();
}