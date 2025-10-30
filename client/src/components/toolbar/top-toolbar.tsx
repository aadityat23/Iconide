import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { 
  Save, 
  Play, 
  Rocket, 
  Share, 
  Settings, 
  Code, 
  Circle 
} from 'lucide-react';
import { useEditorStore } from '@/store/editor-store';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/components/ui/ToastContext';
import JSZip from 'jszip';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TopToolbarProps {
  className?: string;
  onToggleTerminal?: () => void;
  showTerminal?: boolean;
}

export function TopToolbar({ className = '', onToggleTerminal, showTerminal }: TopToolbarProps) {
  const [isAiActive, setIsAiActive] = useState(true);
  const { files, currentProject, activeFile } = useEditorStore();
  const { addToast } = useToast();
  const queryClient = useQueryClient();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('ai-api-key') || '');
  const [provider, setProvider] = useState(() => localStorage.getItem('ai-provider') || 'openai');
  const [model, setModel] = useState(() => localStorage.getItem('ai-model') || 'gpt-4o');

  const handleLaunchProject = () => {
    if (files && files['index.html']) {
      let htmlContent = files['index.html'].content;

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

      // Open in new tab
      const newWindow = window.open('', '_blank');
      if (newWindow) {
        newWindow.document.write(htmlContent);
        newWindow.document.close();
      }

      addToast({
        title: "Project Launched",
        description: "Your project has been opened in a new tab"
      });
    } else {
      addToast({
        title: "No HTML file",
        description: "Create an index.html file to launch your project",
        variant: "destructive"
      });
    }
  };

  const saveProjectMutation = useMutation({
    mutationFn: async () => {
      if (!currentProject) throw new Error('No project selected');
      
      const response = await apiRequest('PUT', `/api/projects/${currentProject.id}`, {
        files: files ? Object.fromEntries(
          Object.entries(files).map(([path, file]) => [path, file.content])
        ) : {}
      });
      
      return response.json();
    },
    onSuccess: () => {
      addToast({
        title: "Success",
        description: "Project saved successfully"
      });
      queryClient.invalidateQueries({ queryKey: ['/api/projects'] });
    },
    onError: () => {
      addToast({
        title: "Error",
        description: "Failed to save project",
        variant: "destructive"
      });
    }
  });

  const handleSave = () => {
    saveProjectMutation.mutate();
  };

  const handleRun = () => {
    addToast({
      title: "Running",
      description: "Code is being executed..."
    });
  };

  const handleDeploy = () => {
    addToast({
      title: "Deploy",
      description: "Preparing deployment..."
    });
  };

  const handleShare = () => {
    if (!files || Object.keys(files).length === 0) {
      addToast({
        title: "No files to download",
        description: "Create some files first",
        variant: "destructive"
      });
      return;
    }

    // Create a ZIP file with all project files
    const zip = new JSZip();
    
    Object.entries(files).forEach(([path, file]) => {
      zip.file(path, file.content);
    });

    // Generate and download the ZIP file
    zip.generateAsync({ type: "blob" }).then(function(content) {
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentProject?.name || 'project'}.zip`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      addToast({
        title: "Download Started",
        description: "Your project files have been downloaded as a ZIP file"
      });
    });
  };

  const handleSaveSettings = () => {
    localStorage.setItem('ai-api-key', apiKey);
    localStorage.setItem('ai-provider', provider);
    localStorage.setItem('ai-model', model);
    setSettingsOpen(false);
    addToast({ title: 'Settings saved', description: 'Your AI settings have been updated.' });
  };

  return (
    <div className={`flex items-center justify-between px-4 py-3 bg-gray-800 border-b border-gray-700 ${className}`}>
      {/* Left section - Logo and main actions */}
      <div className="flex items-center space-x-6">
        <div className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
            <Code className="h-4 w-4 text-white" />
          </div>
          <h1 className="text-xl font-bold bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
            Icon IDE
          </h1>
        </div>
        
        <div className="flex items-center space-x-3">
          <Button
            onClick={handleSave}
            disabled={saveProjectMutation.isPending}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Save className="h-4 w-4 mr-1" />
            Save
          </Button>
          
          <Button
            onClick={handleLaunchProject}
            disabled={!files || !files['index.html']}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Rocket className="h-4 w-4 mr-1" />
            Launch
          </Button>
          
          <Button
            onClick={handleShare}
            className="bg-green-600 hover:bg-green-700"
          >
            <Share className="h-4 w-4 mr-1" />
            Share
          </Button>
        </div>
      </div>
      
      {/* Right section - Status, terminal, and settings */}
      <div className="flex items-center space-x-4">
        <Button
          variant={showTerminal ? 'default' : 'ghost'}
          size="sm"
          onClick={onToggleTerminal}
          className={showTerminal ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'hover:bg-gray-700'}
        >
          <Code className="h-4 w-4 mr-1" />
          Terminal
        </Button>
        
        <div className="flex items-center space-x-2 px-3 py-1.5 bg-gray-700 rounded-lg">
          <Circle className={`h-2 w-2 ${isAiActive ? 'fill-green-500 text-green-500' : 'fill-gray-400 text-gray-400'} animate-pulse`} />
          <span className="text-sm text-gray-300">
            {isAiActive ? 'AI Active' : 'AI Inactive'}
          </span>
        </div>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={handleShare}
          className="hover:bg-gray-700"
        >
          <Share className="h-4 w-4" />
        </Button>
        
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" size="sm" className="hover:bg-gray-700">
              <Settings className="h-4 w-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Settings</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <Label htmlFor="ai-provider">Provider</Label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger id="ai-provider" className="w-full mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="openai">OpenAI</SelectItem>
                    <SelectItem value="gemini">Gemini</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="ai-model">Model</Label>
                <Input id="ai-model" value={model} onChange={e => setModel(e.target.value)} placeholder="e.g. gpt-4o, gemini-pro" className="mt-1" />
              </div>
              <div>
                <Label htmlFor="ai-api-key">API Key</Label>
                <Input id="ai-api-key" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="Enter your API key" className="mt-1" type="password" autoComplete="off" />
              </div>
              <div className="flex justify-end pt-2">
                <Button onClick={handleSaveSettings} className="bg-blue-600 hover:bg-blue-700">Save</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="hover:bg-gray-700">
              <Settings className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-gray-800 border-gray-700">
            <DropdownMenuItem onClick={() => setIsAiActive(!isAiActive)}>
              {isAiActive ? 'Disable AI' : 'Enable AI'}
            </DropdownMenuItem>
            <DropdownMenuItem>
              Preferences
            </DropdownMenuItem>
            <DropdownMenuItem>
              Keyboard Shortcuts
            </DropdownMenuItem>
            <DropdownMenuItem>
              About
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
