import { create } from 'zustand';

export interface EditorFile {
  path: string;
  content: string;
  language: string;
  unsaved?: boolean;
}

export interface EditorState {
  files: Record<string, EditorFile>;
  activeFile: string | undefined;
  openTabs: string[];
  currentProject: any;
  
  // Actions
  openFile: (path: string, content: string) => void;
  closeFile: (path: string) => void;
  setActiveFile: (path: string) => void;
  updateFileContent: (path: string, content: string) => void;
  saveFile: (path: string) => void;
  createFile: (path: string) => void;
  deleteFile: (path: string) => void;
  setCurrentProject: (project: any) => void;
  loadProject: (project: any) => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  files: {},
  activeFile: undefined,
  openTabs: [],
  currentProject: null,
  
  openFile: (path: string, content: string) => {
    const state = get();
    const language = getLanguageFromPath(path);
    const file: EditorFile = { path, content, language };
    
    set({
      files: { ...state.files, [path]: file },
      openTabs: state.openTabs.includes(path) ? state.openTabs : [...state.openTabs, path],
      activeFile: path
    });
  },
  
  closeFile: (path: string) => {
    const state = get();
    const newFiles = { ...state.files };
    delete newFiles[path];
    
    const newTabs = state.openTabs.filter(tab => tab !== path);
    const newActiveFile = state.activeFile === path 
      ? (newTabs.length > 0 ? newTabs[newTabs.length - 1] : undefined)
      : state.activeFile;
    
    set({
      files: newFiles,
      openTabs: newTabs,
      activeFile: newActiveFile
    });
  },
  
  setActiveFile: (path: string) => {
    set({ activeFile: path });
  },
  
  updateFileContent: (path: string, content: string) => {
    const state = get();
    const file = state.files[path];
    if (file) {
      set({
        files: {
          ...state.files,
          [path]: { ...file, content, unsaved: true }
        }
      });
    }
  },
  
  saveFile: (path: string) => {
    const state = get();
    const file = state.files[path];
    if (file) {
      set({
        files: {
          ...state.files,
          [path]: { ...file, unsaved: false }
        }
      });
    }
  },
  
  createFile: (path: string) => {
    const state = get();
    const language = getLanguageFromPath(path);
    const file: EditorFile = { path, content: '', language };
    set({
      files: { ...state.files, [path]: file }
      // Do NOT update openTabs or activeFile here
    });
  },
  
  deleteFile: (path: string) => {
    const state = get();
    const newFiles = { ...state.files };
    delete newFiles[path];
    
    const newTabs = state.openTabs.filter(tab => tab !== path);
    const newActiveFile = state.activeFile === path 
      ? (newTabs.length > 0 ? newTabs[newTabs.length - 1] : undefined)
      : state.activeFile;
    
    set({
      files: newFiles,
      openTabs: newTabs,
      activeFile: newActiveFile
    });
  },
  
  setCurrentProject: (project: any) => {
    set({ currentProject: project });
  },
  
  loadProject: (project: any) => {
    const files: Record<string, EditorFile> = {};
    const openTabs: string[] = [];
    
    if (project?.files) {
      Object.entries(project.files).forEach(([path, content]) => {
        const language = getLanguageFromPath(path);
        files[path] = { path, content: content as string, language };
        openTabs.push(path);
      });
    }
    
    set({
      files,
      openTabs,
      activeFile: openTabs[0] || undefined,
      currentProject: project
    });
  }
}));

function getLanguageFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'js':
    case 'jsx':
      return 'javascript';
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    case 'json':
      return 'json';
    case 'md':
      return 'markdown';
    case 'py':
      return 'python';
    default:
      return 'plaintext';
  }
}
