import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Folder, 
  File, 
  FileText, 
  FileCode, 
  Plus, 
  MoreHorizontal,
  Trash2,
  Edit,
  Copy,
  FileJson,
  FileJs,
  FileTs,
  FileHtml,
  FileCss,
  FileMarkdown,
  FileImage,
  FileVideo,
  FileAudio,
  FileArchive,
  FilePdf,
  FileWord,
  FileExcel,
  FilePowerpoint,
  FileType2,
  FileQuestion,
  FilePlus,
  FileMinus,
  FileX,
  FileCheck,
  FileEdit,
  FileCopy,
  FileUpload,
  FileDownload,
  FileUp,
  FileDown,
  FileClock,
  FileSearch,
  FileLock,
  FileUnlock,
  FileStar,
  FileHeart,
  FileCloud,
  FileDatabase,
  FileTerminal,
  FileSettings,
  FileReact
} from 'lucide-react';
import { useEditorStore } from '@/store/editor-store';
import { useToast } from '@/components/ui/ToastContext';

interface FileExplorerProps {
  className?: string;
}

export function FileExplorer({ className = '' }: FileExplorerProps) {
  const [newFileName, setNewFileName] = useState('');
  const [showNewFileDialog, setShowNewFileDialog] = useState(false);
  const { 
    files, 
    activeFile, 
    openFile, 
    setActiveFile, 
    createFile, 
    deleteFile,
    currentProject 
  } = useEditorStore();
  const { addToast } = useToast();

  const fileTypes = Object.keys(files || {});
  
  const getFileIcon = (fileName: string, size = 16) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'html':
      case 'css':
      case 'js':
      case 'ts':
      case 'json':
        return <FileCode style={{ width: size, height: size, color: '#eab308' }} />;
      case 'jsx':
      case 'tsx':
        return <FileCode style={{ width: size, height: size, color: '#61dafb' }} />;
      case 'md':
      case 'txt':
        return <FileText style={{ width: size, height: size, color: '#6f42c1' }} />;
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'gif':
      case 'svg':
        return <FileImage style={{ width: size, height: size, color: '#a3e635' }} />;
      case 'zip':
      case 'rar':
        return <FileArchive style={{ width: size, height: size, color: '#fbbf24' }} />;
      default:
        return <FileType2 style={{ width: size, height: size, color: '#a1a1aa' }} />;
    }
  };

  const handleCreateFile = () => {
    if (!newFileName.trim()) return;
    
    const fileName = newFileName.trim();
    if (files[fileName]) {
      addToast({
        title: "Error",
        description: "File already exists",
        variant: "destructive"
      });
      return;
    }
    
    createFile(fileName);
    setNewFileName('');
    setShowNewFileDialog(false);
    
    addToast({
      title: "Success",
      description: `Created ${fileName}`,
    });
  };

  const handleDeleteFile = (fileName: string) => {
    deleteFile(fileName);
    addToast({
      title: "Success",
      description: `Deleted ${fileName}`,
    });
  };

  const handleFileClick = (fileName: string) => {
    const file = files[fileName];
    if (file) {
      openFile(fileName, file.content);
    }
  };

  // Utility: Convert flat file map to tree
  function buildFileTree(files: Record<string, any>) {
    const root: any = { name: '', children: {}, isFolder: true };
    Object.keys(files).forEach((path) => {
      const parts = path.split('/');
      let node = root;
      parts.forEach((part, idx) => {
        if (!node.children[part]) {
          node.children[part] = {
            name: part,
            children: {},
            isFolder: idx < parts.length - 1,
            path: parts.slice(0, idx + 1).join('/'),
          };
        }
        node = node.children[part];
      });
    });
    return root;
  }

  // Recursive tree renderer
  function FileTree({ node, files, activeFile, openFile, handleFileClick, getFileIcon, level = 0 }: any) {
    const [open, setOpen] = useState(true);
    if (!node.isFolder) {
      const file = files[node.path];
      // Extract just the file name
      const fileName = node.name;
      return (
        <div
          className={`flex items-center justify-between rounded cursor-pointer group transition-colors ml-${level * 2}`}
          style={{
            padding: '2px 4px',
            fontSize: '12px',
            minHeight: 22,
            background: activeFile === node.path ? 'rgba(139,92,246,0.13)' : undefined,
            color: '#d1d5db',
            marginBottom: 1,
          }}
          onClick={() => handleFileClick(node.path)}
        >
          <div className="flex items-center space-x-1">
            {getFileIcon(fileName, 13)}
            <span style={{ fontSize: 12 }}>{fileName}</span>
            {file?.unsaved && <div style={{ width: 6, height: 6, background: '#f59e42', borderRadius: 3 }}></div>}
          </div>
        </div>
      );
    }
    return (
      <div className={`ml-${level === 0 ? 0 : 2}`}
        style={{ marginBottom: 1 }}>
        {node.name && (
          <div
            className="flex items-center space-x-1 rounded cursor-pointer select-none"
            style={{ padding: '2px 4px', fontSize: 12, minHeight: 22, color: '#60a5fa', fontWeight: 600 }}
            onClick={() => setOpen((o) => !o)}
          >
            <Folder className="h-3.5 w-3.5 text-blue-400" />
            <span style={{ fontSize: 12 }}>{node.name}</span>
            <span style={{ fontSize: 10, color: '#64748b' }}>{open ? '▼' : '▶'}</span>
          </div>
        )}
        {open && (
          <div style={{ marginLeft: 8 }}>
            {Object.values(node.children).map((child: any) => (
              <FileTree
                key={child.path}
                node={child}
                files={files}
                activeFile={activeFile}
                openFile={openFile}
                handleFileClick={handleFileClick}
                getFileIcon={getFileIcon}
                level={level + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  const fileTree = buildFileTree(files);

  return (
    <div className={`flex flex-col h-full ${className}`} style={{ fontSize: 12, padding: 0 }}>
      {/* Header */}
      <div className="p-2 border-b border-gray-700" style={{ fontSize: 12 }}>
        <h3 className="font-semibold text-xs mb-2 text-gray-200">Project Explorer</h3>
        
        <Dialog open={showNewFileDialog} onOpenChange={setShowNewFileDialog}>
          <DialogTrigger asChild>
            <Button className="w-full bg-purple-600 hover:bg-purple-700">
              <Plus className="h-4 w-4 mr-2" />
              New File
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-800 text-white">
            <DialogHeader>
              <DialogTitle>Create New File</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <Input
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="Enter file name (e.g., index.html)"
                className="bg-gray-700 border-gray-600"
                onKeyPress={(e) => e.key === 'Enter' && handleCreateFile()}
              />
              <div className="flex space-x-2">
                <Button onClick={handleCreateFile} className="bg-purple-600 hover:bg-purple-700">
                  Create
                </Button>
                <Button variant="outline" onClick={() => setShowNewFileDialog(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* File List */}
      <div className="flex-1 p-2 overflow-y-auto" style={{ fontSize: 12 }}>
        <div className="space-y-1">
          {/* Project folder */}
          <div className="flex items-center space-x-1 p-1 hover:bg-gray-700 rounded cursor-pointer" style={{ fontSize: 12 }}>
            <Folder className="h-3.5 w-3.5 text-blue-400" />
            <span className="text-xs text-gray-200">{currentProject?.name || 'Project'}</span>
          </div>
          
          {/* Files */}
          <div className="ml-1">
            <FileTree
              node={fileTree}
              files={files}
              activeFile={activeFile}
              openFile={openFile}
              handleFileClick={handleFileClick}
              getFileIcon={getFileIcon}
            />
          </div>
        </div>
      </div>


    </div>
  );
}
