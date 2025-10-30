import { db } from './db';
import { users, projects, aiConversations } from '@shared/schema';

async function seedDatabase() {
  try {
    // Create default user
    const [user] = await db.insert(users).values({
      username: 'developer',
      password: 'password123'
    }).returning();

    console.log('Created user:', user.id);

    // Create default project
    const [project] = await db.insert(projects).values({
      name: 'My First Project',
      userId: user.id,
      template: 'html',
      files: {
        'index.html': `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My First Project</title>
</head>
<body>
    <h1>Welcome to Icon IDE!</h1>
    <p>Start coding with AI assistance.</p>
</body>
</html>`,
        'styles.css': `body {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 20px;
    background-color: #f5f5f5;
}

h1 {
    color: #333;
    text-align: center;
}

p {
    color: #666;
    text-align: center;
    font-size: 16px;
}`,
        'script.js': `// Welcome to Icon IDE!
console.log('Hello, World!');

// Start building your project with AI assistance
function initializeApp() {
    console.log('App initialized');
}

initializeApp();`
      }
    }).returning();

    console.log('Created project:', project.id);

    // Create AI conversation for the project
    const [conversation] = await db.insert(aiConversations).values({
      projectId: project.id,
      messages: []
    }).returning();

    console.log('Created AI conversation:', conversation.id);

    console.log('Database seeded successfully!');
  } catch (error) {
    console.error('Error seeding database:', error);
  }
}

seedDatabase();