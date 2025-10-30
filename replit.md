# Icon IDE - AI-First Web Development Platform

## Overview

Icon IDE is a modern, browser-based web development platform that combines coding, design, and AI assistance into a unified development experience. The application follows a full-stack architecture with a React frontend, Express backend, and PostgreSQL database, designed to provide an integrated development environment similar to VS Code, Replit, and Figma.

## User Preferences

Preferred communication style: Simple, everyday language.
AI Assistant behavior: Cursor-style AI that can analyze code and make automatic changes, removed AI templates section.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite for fast development and optimized builds
- **Styling**: Tailwind CSS with shadcn/ui component library
- **State Management**: Zustand for editor state management
- **Routing**: Wouter for lightweight client-side routing
- **Data Fetching**: TanStack Query for server state management
- **Code Editor**: Monaco Editor (VS Code editor) loaded via CDN
- **UI Components**: Radix UI primitives with custom styling

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL (configured with Replit Database)
- **AI Integration**: Gemini AI for code completion, generation, and chat
- **Development**: Hot reload with Vite integration in development mode

### Key Components

#### 1. IDE Workspace
- **Monaco Editor**: Full-featured code editor with syntax highlighting, IntelliSense, and themes
- **File Explorer**: Tree view for project files with CRUD operations
- **Project Launch**: Launch button to open web projects in new tab
- **Resizable Panels**: Configurable layout with drag-to-resize functionality

#### 2. AI Assistant (Cursor-style)
- **Chat Interface**: Conversational AI for coding assistance with full file context
- **Auto-Code Generation**: AI writes code directly into files without manual copying
- **Auto-Apply Changes**: Automatically analyze and apply code improvements
- **Quick Actions**: One-click fix errors, optimize, add comments, and refactor
- **Code Completion**: Context-aware code suggestions
- **File Analysis**: Analyze current file and suggest improvements automatically

#### 3. Project Management
- **File System**: JSON-based file storage in database
- **Project Templates**: Support for different project types (HTML, React, etc.)
- **Version Control**: Basic file versioning through database snapshots

#### 4. Terminal & Debugging
- **Virtual Terminal**: Browser-based terminal interface
- **Error Logging**: Centralized error and warning display
- **Console Output**: Real-time application logs and debugging info

## Data Flow

1. **User Authentication**: Basic user system with session management
2. **Project Loading**: Projects loaded from database with file contents
3. **Real-time Editing**: File changes stored in Zustand state, persisted to database
4. **AI Interactions**: Chat messages and code requests sent to OpenAI API
5. **Live Preview**: File changes trigger real-time preview updates
6. **Auto-save**: Periodic saving of project state to database

## External Dependencies

### Frontend Dependencies
- **Monaco Editor**: Code editor functionality via CDN
- **Radix UI**: Accessible UI primitives
- **Lucide React**: Icon library
- **TanStack Query**: Server state management
- **Wouter**: Lightweight routing

### Backend Dependencies
- **OpenAI API**: AI code assistance and chat functionality
- **Drizzle ORM**: Database operations and migrations
- **Neon Database**: Serverless PostgreSQL hosting
- **Express.js**: Web server framework

### Development Tools
- **Vite**: Build tool and development server
- **TypeScript**: Type safety across the stack
- **Tailwind CSS**: Utility-first styling
- **ESBuild**: Fast JavaScript bundling for production

## Deployment Strategy

### Development Environment
- **Hot Reload**: Vite handles frontend hot reload
- **API Proxy**: Express server proxies API requests during development
- **Database**: Development database connection via environment variables

### Production Build
- **Frontend**: Vite builds optimized static assets
- **Backend**: ESBuild bundles server code for Node.js
- **Database**: Drizzle migrations handle schema changes
- **Environment**: Environment variables for API keys and database connections

### Architecture Decisions

1. **Monorepo Structure**: Single repository with shared TypeScript types between frontend and backend
2. **Memory Storage Fallback**: In-memory storage implementation for development/testing
3. **Monaco CDN Loading**: Reduces bundle size by loading Monaco Editor externally
4. **AI-First Design**: OpenAI integration built into core workflows
5. **Serverless Database**: Neon PostgreSQL for scalable, serverless data storage
6. **Type Safety**: Full TypeScript coverage with Drizzle for database types

The application prioritizes developer experience with hot reload, type safety, and integrated AI assistance while maintaining a clean separation between frontend and backend concerns.