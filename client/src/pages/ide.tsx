import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { useEditorStore } from '@/store/editor-store';
import { MonacoEditor } from '@/components/editor/monaco-editor';
import { AiChat } from '@/components/ai/ai-chat';
import { FileExplorer } from '@/components/file-explorer/file-explorer';
import { Terminal } from '@/components/terminal/terminal';
import { useEffect, useState, useRef } from 'react';
import { Rocket, FileCode2, FileText, ArrowLeft } from 'lucide-react';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

export default function IDE() {
  const { 
    files, 
    activeFile, 
    openTabs, 
    currentProject, 
    setActiveFile, 
    closeFile, 
    updateFileContent, 
    createFile,
    loadProject,
    setCurrentProject,
  } = useEditorStore();

  // Load imported project files from localStorage if present
  useEffect(() => {
    const imported = localStorage.getItem('imported-project-files');
    if (imported) {
      try {
        const files = JSON.parse(imported);
        let firstFile = undefined;
        Object.entries(files).forEach(([path, content], idx) => {
          createFile(path);
          updateFileContent(path, content as string);
          if (idx === 0) firstFile = path;
        });
        if (firstFile) setActiveFile(firstFile);
      } catch {}
      localStorage.removeItem('imported-project-files');
    }
  }, []);
  const [selectedCode, setSelectedCode] = useState('');
  const [cursorPosition, setCursorPosition] = useState({ line: 1, column: 1 });
  const [showChat, setShowChat] = useState(true);
  const [showTerminal, setShowTerminal] = useState(false);
  const [renameDialog, setRenameDialog] = useState(false);
  const [renameValue, setRenameValue] = useState(currentProject?.name || '');

  const activeFileData = activeFile ? files[activeFile] : null;

  // Add a hidden file input for importing files
  const fileInputRef = useRef<HTMLInputElement>(null);

  // File menu actions
  const handleNewFile = () => {
    const name = prompt('Enter new file name:', 'untitled.txt');
    if (name) createFile(name);
  };
  const handleOpenFile = () => {
    if (fileInputRef.current) fileInputRef.current.click();
  };
  const handleSave = async () => {
    // Download all files as a zip
    const zip = new JSZip();
    Object.entries(files).forEach(([path, file]) => {
      zip.file(path, file.content);
    });
    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, (currentProject?.name || 'project') + '.zip');
  };
  const handleRenameProject = () => {
    setRenameValue(currentProject?.name || '');
    setRenameDialog(true);
  };
  const doRenameProject = () => {
    setCurrentProject({ ...currentProject, name: renameValue });
    setRenameDialog(false);
  };

  // Update handleFileChange to handle multiple files and folder structure
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const filesMap = useEditorStore.getState().files;
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(file => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        const filePath = (file as any).webkitRelativePath || file.name;
        if (!filesMap[filePath]) {
          createFile(filePath);
        }
        updateFileContent(filePath, content);
      };
      reader.readAsText(file);
    });
  };

  // Add launch handler (same as TopToolbar)
  const handleLaunchProject = () => {
    console.log('Launch clicked, files:', files);
    alert(`Available files: ${Object.keys(files || {}).join(', ')}`);
    
    // Find the first HTML file
    const htmlFile = Object.keys(files || {}).find(filename => filename.endsWith('.html'));
    
    if (files && htmlFile) {
      let htmlContent = files[htmlFile].content;
      console.log('Launching file:', htmlFile, 'content length:', htmlContent.length);
      alert(`Launching ${htmlFile}, content length: ${htmlContent.length}`);

      // Remove only CSS link tags, not all link tags
      htmlContent = htmlContent.replace(/<link[^>]+href=["'][^"']+\.css["'][^>]*>/gi, '');
      // Remove script src tags
      htmlContent = htmlContent.replace(/<script[^>]*src=["'][^"']+["'][^>]*><\/script>/gi, '');

      // Prepend all CSS as a <style> at the very start of the HTML
      let allCss = '';
      Object.entries(files).forEach(([filename, file]) => {
        if (filename.endsWith('.css')) {
          allCss += `\n/* ${filename} */\n${file.content}`;
        }
      });
      if (allCss) {
        htmlContent = `<style>${allCss}</style>` + htmlContent;
      }

      // Append all JS as a <script> at the end of <body>
      let allJs = '';
      Object.entries(files).forEach(([filename, file]) => {
        if (filename.endsWith('.js')) {
          allJs += `\n// ${filename}\n${file.content}`;
        }
      });
      if (allJs) {
        // If there's no </body> tag, add one
        if (!htmlContent.includes('</body>')) {
          htmlContent += '</body>';
        }
        htmlContent = htmlContent.replace('</body>', `<script>${allJs}</script></body>`);
      }

      // Open in new tab using blob URL
      const blob = new Blob([htmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const newWindow = window.open(url, '_blank');
      if (!newWindow) {
        // Fallback if popup blocked
        window.location.href = url;
      }
    } else {
      alert('Create an index.html file to launch your project');
    }
  };

  useEffect(() => {
    if (fileInputRef.current) {
      fileInputRef.current.setAttribute('webkitdirectory', '');
      fileInputRef.current.setAttribute('directory', '');
      fileInputRef.current.setAttribute('multiple', '');
    }
  }, []);

    return (
    <div className="h-screen w-screen flex flex-col" style={{ background: 'var(--ide-bg)' }}>
    {/* Top Bar */}
      <div className="ide-topbar" style={{ justifyContent: 'space-between', position: 'relative', display: 'flex', alignItems: 'center', minHeight: 64 }}>
        <div className="ide-topbar-menu" style={{ fontSize: '0.97rem', gap: 24, display: 'flex', alignItems: 'center' }}>
          {/* File Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <span style={{ fontWeight: 500, cursor: 'pointer' }}>File</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={handleNewFile}>New File</DropdownMenuItem>
              <DropdownMenuItem onClick={handleOpenFile}>Open File</DropdownMenuItem>
              <DropdownMenuItem onClick={handleSave}>Save</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleRenameProject}>Rename Project</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* Edit Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <span style={{ fontWeight: 500, cursor: 'pointer' }}>Edit</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem disabled>Undo</DropdownMenuItem>
              <DropdownMenuItem disabled>Redo</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem disabled>Cut</DropdownMenuItem>
              <DropdownMenuItem disabled>Copy</DropdownMenuItem>
              <DropdownMenuItem disabled>Paste</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* View Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <span style={{ fontWeight: 500, cursor: 'pointer' }}>View</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => setShowChat((v) => !v)}>{showChat ? 'Hide AI Chat' : 'Show AI Chat'}</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowTerminal((v) => !v)}>{showTerminal ? 'Hide Terminal' : 'Show Terminal'}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* Help Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <span style={{ fontWeight: 500, cursor: 'pointer' }}>Help</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem disabled>About</DropdownMenuItem>
              <DropdownMenuItem disabled>Documentation</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {/* Terminal Dropdown */}
          <button
            onClick={() => setShowTerminal((v) => !v)}
            style={{
              marginLeft: 16,
              background: showTerminal ? 'rgba(62,166,255,0.08)' : 'transparent',
              color: showTerminal ? 'var(--ide-highlight)' : 'var(--ide-editor-fg)',
              border: 'none',
              borderRadius: 6,
              padding: '6px 16px',
              fontWeight: 600,
              fontSize: '0.97rem',
              cursor: 'pointer',
              transition: 'background 0.2s, color 0.2s',
            }}
          >
            {showTerminal ? 'Hide Terminal' : 'Show Terminal'}
          </button>
          {/* Launch Button beside Terminal */}
          <button
            onClick={handleLaunchProject}
            disabled={!files || !Object.keys(files).some(filename => filename.endsWith('.html'))}
            style={{
              marginLeft: 12,
              background: '#2563eb',
              color: '#fff',
              border: 'none',
              borderRadius: 6,
              padding: '6px 16px',
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              cursor: (!files || !Object.keys(files).some(filename => filename.endsWith('.html'))) ? 'not-allowed' : 'pointer',
              opacity: (!files || !Object.keys(files).some(filename => filename.endsWith('.html'))) ? 0.6 : 1,
              fontSize: '0.97rem',
              transition: 'background 0.2s',
            }}
            title="Launch Project"
          >
            <Rocket style={{ width: 16, height: 16, marginRight: 4 }} />
            Launch
          </button>
        </div>
        {/* Project name in center */}
        <div style={{
          position: 'absolute',
          left: '50%',
          transform: 'translateX(-50%)',
          background: '#232323',
          color: '#b0b8c1',
          borderRadius: 8,
          padding: '4px 28px',
          fontWeight: 600,
          fontSize: '1.02rem',
          letterSpacing: 0.1,
          boxShadow: '0 1px 4px 0 rgba(0,0,0,0.08)',
          border: '1px solid #222',
          minWidth: 120,
          textAlign: 'center',
          pointerEvents: 'none',
        }}>
          {currentProject?.name || 'No Project'}
        </div>
        {/* Rename Project Dialog (simple prompt) */}
        {renameDialog && (
          <div style={{
            position: 'fixed',
            top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(0,0,0,0.4)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
            <div style={{ background: '#232323', padding: 32, borderRadius: 12, minWidth: 320, boxShadow: '0 2px 16px 0 rgba(0,0,0,0.18)' }}>
              <div style={{ color: '#f5f5f5', fontWeight: 600, fontSize: 18, marginBottom: 16 }}>Rename Project</div>
              <input
                value={renameValue}
                onChange={e => setRenameValue(e.target.value)}
                style={{ width: '100%', padding: 8, borderRadius: 6, border: '1px solid #333', background: '#181a1b', color: '#f5f5f5', fontSize: 16, marginBottom: 16 }}
                autoFocus
              />
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button onClick={() => setRenameDialog(false)} style={{ background: '#232323', color: '#b0b8c1', border: '1px solid #333', borderRadius: 6, padding: '6px 18px', fontWeight: 500 }}>Cancel</button>
                <button onClick={doRenameProject} style={{ background: 'var(--ide-highlight)', color: '#181a1b', border: 'none', borderRadius: 6, padding: '6px 18px', fontWeight: 600 }}>Rename</button>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Main Layout */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        {/* Sidebar */}
        <div className="ide-sidebar">
          <div style={{ flex: 1, overflow: 'auto' }}>
            <FileExplorer />
          </div>
        </div>
        {/* Main Editor Area */}
        <div className="ide-main" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                {/* Editor Tabs */}
          <div className="ide-tabs" style={{ fontSize: '0.97rem', display: 'flex', alignItems: 'center' }}>
                        {openTabs.map((tab) => {
              let icon = <FileText style={{ width: 16, height: 16, marginRight: 4, opacity: 0.8 }} />;
              if (tab.endsWith('.html')) icon = <FileCode2 style={{ width: 16, height: 16, marginRight: 4, color: '#e44d26' }} />;
              else if (tab.endsWith('.js') || tab.endsWith('.css')) icon = <FileText style={{ width: 16, height: 16, marginRight: 4, color: '#2965f1' }} />;
              return (
                <button
                            key={tab}
                className={`ide-tab${activeFile === tab ? ' active' : ''}`}
                onClick={() => setActiveFile(tab)}
                style={{ fontSize: '0.97rem', fontWeight: 500, display: 'flex', alignItems: 'center' }}
                          >
                            {icon}
                            <span>{tab}</span>
                            {files[tab]?.unsaved && (
                  <span style={{ marginLeft: 8, color: '#ffb347', fontSize: '0.9em' }}>*</span>
                )}
                <span
                  style={{ marginLeft: 12, cursor: 'pointer', color: '#b0b8d1', fontSize: '1.1em' }}
                  onClick={e => { e.stopPropagation(); closeFile(tab); }}
                  title="Close tab"
                >
                  ×
                </span>
              </button>
            );
            })}
                </div>
                {/* Editor Content */}
          <div className="ide-editor" style={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex' }}>
            <div style={{ flex: 1, minWidth: 0, height: '100%' }}>
              {activeFileData ? (
                <MonacoEditor
                  value={activeFileData.content}
                  language={activeFileData.language}
                  onChange={value => {
                    if (typeof activeFile === 'string') updateFileContent(activeFile, value);
                  }}
                  onCursorPositionChange={setCursorPosition}
                  className="h-full"
                />
              ) : (
                <div className="h-full flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <p className="text-lg mb-2">No file selected</p>
                    <p className="text-sm">Open a file from the explorer to start editing</p>
                  </div>
                </div>
              )}
            </div>
            {/* AI Chat Panel */}
            {showChat && (
              <div className="ide-chat-panel" style={{ position: 'relative', height: '100%', background: '#000' }}>
                <AiChat
                  projectId={currentProject?.id}
                  currentFile={activeFile}
                  selectedCode={selectedCode}
                  className="h-full"
                />
              </div>
            )}
          </div>
          {/* Terminal Panel (bottom, toggled) */}
          {showTerminal && (
            <div style={{ width: '100%', minHeight: 180, maxHeight: 320, background: '#181a1b', borderTop: '1px solid var(--ide-border)' }}>
              <Terminal />
            </div>
          )}
        </div>
      </div>
      {/* Hidden file input for importing files */}
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
    </div>
  );
}
