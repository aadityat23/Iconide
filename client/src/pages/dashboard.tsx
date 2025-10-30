import React, { useRef, useState, useEffect } from 'react';
import { useEditorStore } from '@/store/editor-store';
import signAnimation from '../sign.json';
import Lottie from 'lottie-react';
import { apiRequest } from '@/lib/queryClient';
import cubeAnimation from '../cube.json';
import dasAnimation from '../das.json';
import aniAnimation from '../Ani.json'; // Loading animation for prompt processing
import MousePointer from '@/components/ui/MousePointer';
import styles from './dashboard.module.css';
import { useAuth } from '@/hooks/use-auth';

export default function Dashboard() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { createFile, updateFileContent, setActiveFile } = useEditorStore();
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadTotal, setUploadTotal] = useState(0);
  const [uploading, setUploading] = useState(false);
  
  const { user, isLoading: authLoading, isAuthenticated, signOut } = useAuth();

  // Test AI backend connectivity on component mount
  useEffect(() => {
    const testAIConnection = async () => {
      try {
        // Test direct connection to Flask server
        const response = await fetch('http://localhost:5001/api/ai/health');
        const data = await response.json();
        console.log('AI Backend Health Check (direct):', data);
        
        // Test through Vite proxy
        const proxyResponse = await fetch('/api/ai/health');
        const proxyData = await proxyResponse.json();
        console.log('AI Backend Health Check (proxy):', proxyData);
      } catch (error) {
        console.error('AI Backend connection failed:', error);
      }
    };
    
    if (isAuthenticated) {
      testAIConnection();
    }
  }, [isAuthenticated]);

  // Redirect to sign in if not authenticated and not loading
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      window.location.href = '/signin';
    }
  }, [authLoading, isAuthenticated]);

  // Show loading spinner while checking authentication
  if (authLoading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(120deg, #232b3b 0%, #232b3b 60%, #232b3b 100%)',
        color: '#fff',
        fontSize: 24
      }}>
        Loading...
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  // Handle prompt submit (AI project creation)
  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setIsLoading(true);
    try {
      // Direct fetch to AI backend with proper CORS handling
      const response = await fetch('/api/ai/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          prompt,
          language: 'javascript'
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      console.log('AI Response:', data);
      
      let actions = data.actions;
      if ((!actions || !Array.isArray(actions)) && typeof data.raw === 'string') {
        try {
          const parsed = JSON.parse(data.raw);
          if (Array.isArray(parsed.actions)) {
            actions = parsed.actions;
          }
        } catch (e) {
          console.warn('Could not parse raw AI response:', e);
        }
      }
      
      let firstFile: string | undefined = undefined;
      const importedFiles: Record<string, string> = {};
      
      if (Array.isArray(actions) && actions.length > 0) {
        actions.forEach((action: any, idx: number) => {
          if (action.type === 'create') {
            createFile(action.file);
            updateFileContent(action.file, action.content);
            importedFiles[action.file] = action.content;
            if (idx === 0) firstFile = action.file;
          }
        });
        
        // Persist files for IDE to load
        localStorage.setItem('imported-project-files', JSON.stringify(importedFiles));
        if (firstFile) setActiveFile(firstFile);
        window.location.href = '/ide';
      } else {
        alert('AI did not return any file actions. Please try rephrasing your prompt.');
      }
    } catch (err: any) {
      console.error('Project creation error:', err);
      alert('Failed to create project: ' + (err?.message || 'Unknown error'));
    } finally {
      setIsLoading(false);
    }
  };

  // Open Project: Import folder
  const handleOpenProject = () => {
    fileInputRef.current?.click();
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    setUploading(true);
    setUploadTotal(files.length);
    setUploadProgress(0);
    let firstFile: string | undefined = undefined;
    const importedFiles: Record<string, string> = {};
    Array.from(files).forEach((file, idx) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const path = file.webkitRelativePath || file.name;
        importedFiles[path] = ev.target?.result as string;
        if (idx === 0) firstFile = path;
        setUploadProgress(prev => prev + 1);
        if (idx === files.length - 1) {
          // Save all files to localStorage for IDE to load
          localStorage.setItem('imported-project-files', JSON.stringify(importedFiles));
          setUploading(false);
          setTimeout(() => {
            if (firstFile) setActiveFile(firstFile);
            window.location.href = '/ide';
          }, 500);
        }
      };
      reader.readAsText(file);
    });
  };

  // Clone Repo: Prompt for repo URL and call backend to clone
  const handleCloneRepo = async () => {
    const repoUrl = window.prompt('Enter Git repository URL to clone:');
    if (!repoUrl) return;
    const res = await fetch('/api/clone-repo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ repoUrl })
    });
    if (!res.ok) {
      alert('Failed to clone repository');
      return;
    }
    const data = await res.json();
    const files = data.files || {};
    let firstFile: string | undefined = undefined;
    Object.entries(files).forEach(([path, content], idx) => {
      createFile(path);
      updateFileContent(path, content as string);
      if (idx === 0) firstFile = path;
    });
    if (firstFile) setActiveFile(firstFile);
    window.location.href = '/ide';
  };

  // Back button handler
  const handleBack = () => {
    window.history.back();
  };

  return (
    <div
      style={{
        position: 'relative',
        minHeight: '100vh',
        width: '100vw',
        background: `
          radial-gradient(ellipse 40% 35% at 0% 0%, #00e6d0 0%, transparent 80%),
          radial-gradient(ellipse 40% 35% at 100% 100%, #3b82f6 0%, transparent 80%),
          #161616
        `,
        fontFamily: 'Inter, sans-serif',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 5vw',
        overflow: 'hidden',
      }}
    >
      {/* Loading Overlay with Animation */}
      {isLoading && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: 'rgba(22, 22, 22, 0.95)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            zIndex: 1000,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'fadeIn 0.3s ease-in-out',
          }}
        >
          {/* Animated Background Elements */}
          <div
            style={{
              position: 'absolute',
              top: '20%',
              left: '10%',
              width: 200,
              height: 200,
              background: 'radial-gradient(circle, rgba(59, 130, 246, 0.1) 0%, transparent 70%)',
              borderRadius: '50%',
              animation: 'pulse 3s ease-in-out infinite',
            }}
          />
          <div
            style={{
              position: 'absolute',
              bottom: '20%',
              right: '15%',
              width: 150,
              height: 150,
              background: 'radial-gradient(circle, rgba(0, 230, 208, 0.1) 0%, transparent 70%)',
              borderRadius: '50%',
              animation: 'pulse 3s ease-in-out infinite 1s',
            }}
          />
              
          {/* Main Loading Content */}
          <div
            style={{
              position: 'relative',
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
            }}
          >
            <Lottie
              animationData={aniAnimation} // Your custom loading animation
              loop
              style={{
                width: 300,
                height: 300,
                marginBottom: 32,
                filter: 'drop-shadow(0 0 20px rgba(0, 230, 208, 0.3))',
              }}
            />
            <div
              style={{
                color: '#00e6d0',
                fontSize: 28,
                fontWeight: 700,
                textAlign: 'center',
                marginBottom: 16,
                background: 'linear-gradient(90deg, #00e6d0 0%, #3b82f6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                animation: 'textGlow 2s ease-in-out infinite alternate',
              }}
            >
              Creating your project...
            </div>
            <div
              style={{
                color: '#b0b8c1',
                fontSize: 16,
                textAlign: 'center',
                maxWidth: 450,
                lineHeight: 1.6,
                opacity: 0.9,
              }}
            >
              Our AI is analyzing your prompt and generating a custom project tailored to your needs. This may take a few moments.
            </div>
                
            {/* Loading Progress Dots */}
            <div
              style={{
                display: 'flex',
                gap: 8,
                marginTop: 24,
              }}
            >
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: '#00e6d0',
                    animation: `loadingDot 1.5s ease-in-out infinite ${i * 0.5}s`,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
      {/* Glassy overlay for glassmorphism effect */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          pointerEvents: 'none',
          zIndex: 0,
          background: 'rgba(22,22,22,0.35)',
          backdropFilter: 'blur(16px) saturate(1.2)',
          WebkitBackdropFilter: 'blur(16px) saturate(1.2)',
        }}
      />
      {/* Main content (zIndex 1) */}
      <div style={{ position: 'relative', zIndex: 1, width: '100%', display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        {/* Left: Greeting and prompt */}
        <div
          style={{
            flex: 1,
            maxWidth: 440,
            minWidth: 320,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
          }}
        >
          {/* Greeting with blue gradient */}
          <h1
            style={{
              fontSize: 44,
              fontWeight: 700,
              marginBottom: 8,
              background: 'linear-gradient(90deg, #3b82f6 0%, #06b6d4 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: -1.5,
            }}
          >
            Hello, {user?.username || 'User'}
          </h1>
          <div style={{ fontSize: 26, color: '#fff', fontWeight: 400, marginBottom: 32 }}>Welcome back</div>
          {/* Prompt Section */}
          <form
            onSubmit={handlePromptSubmit}
            style={{
              background: 'linear-gradient(120deg, #181a1b 80%, #232b3b 100%)',
              borderRadius: 18,
              boxShadow: '0 0 0 2px #a78bfa, 0 4px 32px 0 rgba(80,0,255,0.10)',
              border: '1.5px solid #a78bfa',
              padding: 0,
              marginBottom: 32,
              width: '100%',
              maxWidth: 1000,
              minWidth: 700,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 0,
              position: 'relative',
              height: 58,
            }}
          >
            <input
              type="text"
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="How can I help you?"
              style={{
                flex: 1,
                fontSize: 18,
                fontWeight: 500,
                padding: '12px 24px',
                border: 'none',
                background: 'transparent',
                color: '#d1d5db',
                outline: 'none',
                borderRadius: 18,
                boxShadow: 'none',
                letterSpacing: 0.1,
                height: 56,
              }}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !prompt.trim()}
              className={styles['create-btn']}
              style={{ flex: 0, paddingLeft: 18, paddingRight: 24 }}
            >
              {isLoading ? 'Creating...' : 'Create'}
            </button>
          </form>
          {/* Upload Progress Bar */}
          {uploading && (
            <div style={{ width: '100%', marginBottom: 16 }}>
              <div style={{ height: 8, background: '#232b3b', borderRadius: 6, overflow: 'hidden', boxShadow: '0 1px 4px 0 rgba(80,0,255,0.10)' }}>
                <div style={{ width: `${(uploadProgress / uploadTotal) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #3b82f6 0%, #00e6d0 100%)', transition: 'width 0.3s' }} />
              </div>
              <div style={{ color: '#a78bfa', fontSize: 14, marginTop: 4, textAlign: 'right' }}>
                Uploading files... {uploadProgress} / {uploadTotal}
              </div>
            </div>
          )}
          {/* Main action buttons */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'row',
              gap: 20,
              marginTop: 8,
              marginBottom: 0,
            }}
          >
            <button
              onClick={handleOpenProject}
              className={styles['main-action-btn']}
            >
              Open project
            </button>
            <button
              onClick={handleCloneRepo}
              className={styles['main-action-btn']}
            >
              Clone repo
            </button>
            <button
              onClick={() => window.location.href = '/ide'}
              className={styles['main-action-btn']}
            >
              Create new project
            </button>
            <button
              onClick={signOut}
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                color: '#ef4444',
                border: '1px solid rgba(239, 68, 68, 0.3)',
                borderRadius: 8,
                padding: '12px 24px',
                fontWeight: 600,
                fontSize: 16,
                cursor: 'pointer',
                transition: 'all 0.2s',
                marginTop: 20
              }}
            >
              Sign Out
            </button>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            multiple
            onChange={handleFileChange}
            // @ts-ignore
            webkitdirectory=""
            // @ts-ignore
            directory=""
          />
        </div>
        {/* Right: Professional animation area */}
        <div
          style={{
            flex: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            minHeight: 900,
            background: 'transparent',
            marginLeft: 0,
            marginRight: '4vw',
          }}
        >
          <Lottie
            animationData={dasAnimation}
            loop
            style={{ width: 700, height: 500, background: 'transparent', filter: 'none' }}
          />
        </div>
      </div>
      {/* Mouse pointer animation overlay */}
      <MousePointer />
    </div>
  );
} 