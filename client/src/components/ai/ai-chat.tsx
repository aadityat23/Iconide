import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAiChat, ChatMessage } from '@/hooks/use-ai-chat';
import { Bot, User, Send, Code, Bug, HelpCircle, Trash2, Copy, Wand2, FileEdit, Zap } from 'lucide-react';
import { useToast } from '@/components/ui/ToastContext';
import { useEditorStore } from '@/store/editor-store';

interface AiChatProps {
  projectId?: number;
  currentFile?: string;
  selectedCode?: string;
  className?: string;
}

export function AiChat({ projectId, currentFile, selectedCode, className = '' }: AiChatProps) {
  const [inputValue, setInputValue] = useState('');
  const [activeMode, setActiveMode] = useState<'chat' | 'code' | 'debug' | 'explain'>('chat');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { addToast } = useToast();
  const { files, activeFile, updateFileContent, createFile, openFile } = useEditorStore();
  
  const {
    messages,
    sendMessage,
    generateCode,
    explainCode,
    debugCode,
    clearConversation,
    isLoading,
    // Add setMessages for local message updates
    setMessages
  } = useAiChat(projectId) as any;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const isProjectCreationPrompt = (prompt: string) => {
    // Simple keyword-based detection (can be improved)
    const keywords = [
      'create app', 'create project', 'build app', 'build project',
      'scaffold', 'generate app', 'generate project', 'start a', 'setup a', 'make a', 'new app', 'new project'
    ];
    return keywords.some(kw => prompt.toLowerCase().includes(kw));
  };

  const handleProjectCreation = async (prompt: string) => {
    setIsAnalyzing(true);
    setMessages((prev: ChatMessage[]) => [
      ...prev,
      { role: 'assistant', content: `🛠️ Creating project based on your prompt...`, timestamp: new Date() }
    ]);
    try {
      // Call backend to generate project structure and code
      const result = await generateCode.mutateAsync({
        prompt: `${prompt}\n\nPlease generate a full project structure. Return a JSON object with an 'actions' array. Each action should have type 'create', 'file', and 'content'.`,
        language: 'project',
        context: 'Project creation'
      });
      if (Array.isArray(result.actions) && result.actions.length > 0) {
        for (const action of result.actions) {
          if (action.type === 'create') {
            createFile(action.file);
            updateFileContent(action.file, action.content);
            openFile(action.file, action.content);
            setMessages((prev: ChatMessage[]) => [
              ...prev,
              { role: 'assistant', content: `🆕 Created file: ${action.file}`, timestamp: new Date() }
            ]);
          }
        }
        setMessages((prev: ChatMessage[]) => [
          ...prev,
          { role: 'assistant', content: `✨ Project creation complete. ${result.actions.length} file(s) created.`, timestamp: new Date() }
        ]);
        addToast({
          title: 'Project Created',
          description: `Created ${result.actions.length} file(s) automatically.`,
        });
      } else {
        setMessages((prev: ChatMessage[]) => [
          ...prev,
          { role: 'assistant', content: `❌ Failed to parse AI project actions. Raw AI response:\n\n${result.raw}`, timestamp: new Date() }
        ]);
        addToast({
          title: 'AI Error',
          description: 'Failed to parse AI project actions.',
          variant: 'destructive'
        });
      }
    } catch (error: any) {
      setMessages((prev: ChatMessage[]) => [
        ...prev,
        { role: 'assistant', content: `❌ Error: ${error?.message || error?.toString() || 'Unknown error'}`, timestamp: new Date() }
      ]);
      addToast({
        title: 'Error',
        description: error?.message || error?.toString() || 'Unknown error',
        variant: 'destructive'
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const message = inputValue.trim();
    setInputValue('');

    try {
      // Always use the new intelligent AI generation logic
          await handleIntelligentCodeGeneration(message);
    } catch (error) {
      console.error('AI Chat Error:', error);
      addToast({
        title: 'Error',
        description: 'Failed to get AI response. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    addToast({
      title: "Copied",
      description: "Text copied to clipboard",
    });
  };

  const analyzeAndApplyChanges = async (prompt: string) => {
    if (!activeFile || !files[activeFile]) return;
    
    setIsAnalyzing(true);
    try {
      const result = await generateCode.mutateAsync({
        prompt: `${prompt}\n\nCurrent code:\n${files[activeFile].content}`,
        language: files[activeFile].language,
        context: `File: ${activeFile}`
      });
      
      // Apply the generated code directly to the file
      updateFileContent(activeFile, result.code);
      
      // Show the AI's response in chat
      setMessages((prev: ChatMessage[]) => [
        ...prev,
        { role: 'assistant', content: `I've analyzed your code and applied improvements automatically.`, timestamp: new Date() }
      ]);
      
      addToast({
        title: "Code Updated",
        description: "AI has automatically applied changes to your code",
      });
    } catch (error) {
      addToast({
        title: "Error",
        description: "Failed to analyze and update code",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleIntelligentCodeGeneration = async (prompt: string) => {
    setIsAnalyzing(true);
    try {
      let result: any;

      // Check if this is a project analysis request
      if (prompt.toLowerCase().includes('analyze') || prompt.toLowerCase().includes('review') || prompt.toLowerCase().includes('assess')) {
        // Use the new project analysis endpoint
        const res = await fetch('http://localhost:5001/api/ai/analyze-project', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            files: Object.fromEntries(
              Object.entries(files).map(([path, file]) => [path, file.content])
            )
          })
        });
        result = await res.json();
        
        if (result.analysis) {
          setMessages((prev: ChatMessage[]) => [
            ...prev,
            { role: 'assistant', content: `📊 **Project Analysis Complete!**\n\n${JSON.stringify(result.analysis, null, 2)}`, timestamp: new Date() }
          ]);
        }
        return;
      }

      // Check if this is a refactoring suggestion request
      if (prompt.toLowerCase().includes('refactor') || prompt.toLowerCase().includes('improve') || prompt.toLowerCase().includes('optimize')) {
        // Use the new refactoring suggestion endpoint
        const res = await fetch('http://localhost:5001/api/ai/suggest-refactor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            files: Object.fromEntries(
              Object.entries(files).map(([path, file]) => [path, file.content])
            ),
            target_file: activeFile || '',
            refactor_type: 'general'
          })
        });
        result = await res.json();
        
        if (result.suggestions) {
          setMessages((prev: ChatMessage[]) => [
            ...prev,
            { role: 'assistant', content: `💡 **Refactoring Suggestions:**\n\n${JSON.stringify(result.suggestions, null, 2)}`, timestamp: new Date() }
          ]);
        }
        return;
      }

      // Check if this is a refactoring implementation request
      if (prompt.toLowerCase().includes('implement') || prompt.toLowerCase().includes('apply') || prompt.toLowerCase().includes('execute')) {
        // Use the new refactoring implementation endpoint
        const res = await fetch('http://localhost:5001/api/ai/implement-refactor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            files: Object.fromEntries(
              Object.entries(files).map(([path, file]) => [path, file.content])
            ),
            refactor_plan: prompt,
            target_files: Object.keys(files)
          })
        });
        result = await res.json();
        
        if (result.actions && Array.isArray(result.actions)) {
          // Apply the refactoring changes
          for (const action of result.actions) {
            if (action.type === 'update' && action.file) {
              updateFileContent(action.file, action.content);
              setMessages((prev: ChatMessage[]) => [
                ...prev,
                { role: 'assistant', content: `✅ **Refactoring Applied:** Updated ${action.file}`, timestamp: new Date() }
              ]);
            }
          }
          addToast({
            title: 'Refactoring Complete',
            description: `Applied ${result.actions.length} refactoring changes`,
          });
        }
        return;
      }

      // Check if this is an editing request (has existing files and active file)
      if (Object.keys(files).length > 0 && activeFile && files[activeFile as keyof typeof files]) {
        // This is an editing request - use the edit endpoint
        const res = await fetch('http://localhost:5001/api/ai/edit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            file: activeFile,
            content: files[activeFile as keyof typeof files].content,
            project_files: Object.fromEntries(
              Object.entries(files).map(([path, file]) => [path, file.content])
            )
          })
        });
        result = await res.json();
        
        if (result.file && result.content) {
          // Apply the editing changes using the new response format
          updateFileContent(result.file, result.content);
          setMessages((prev: ChatMessage[]) => [
            ...prev,
            { role: 'assistant', content: `✅ **File Updated:** ${result.file}`, timestamp: new Date() }
          ]);
          
          addToast({
            title: 'File Updated',
            description: `Successfully updated ${result.file}`,
          });
        } else if (result.actions && Array.isArray(result.actions)) {
          // Fallback to old actions format if present
          for (const action of result.actions) {
            if (action.type === 'update' && action.file) {
              updateFileContent(action.file, action.content);
              setMessages((prev: ChatMessage[]) => [
                ...prev,
                { role: 'assistant', content: `✅ **File Updated:** ${action.file}`, timestamp: new Date() }
              ]);
            }
          }
        } else {
          setMessages((prev: ChatMessage[]) => [
            ...prev,
            { role: 'assistant', content: `❌ **Error:** Unexpected response format from AI`, timestamp: new Date() }
          ]);
        }
        return;
      }

      // Check if this is a project creation request (no existing files or specific creation keywords)
      const creationKeywords = ['create', 'build', 'make', 'generate', 'new project', 'new app', 'start project'];
      const isProjectCreation = creationKeywords.some(keyword => prompt.toLowerCase().includes(keyword)) || Object.keys(files).length === 0;
      
      // Check if this is an editing request (has existing files and contains editing keywords)
      const editingKeywords = [
        'change', 'modify', 'update', 'edit', 'fix', 'add', 'remove', 'replace',
        'color', 'background', 'bg', 'style', 'styling', 'css', 'design',
        'button', 'text', 'font', 'size', 'width', 'height', 'margin', 'padding',
        'border', 'shadow', 'gradient', 'animation', 'hover', 'click', 'function',
        'dark', 'light', 'theme', 'layout', 'position', 'display', 'flex', 'grid'
      ];
      const isEditingRequest = Object.keys(files).length > 0 && editingKeywords.some(keyword => prompt.toLowerCase().includes(keyword));
      
      if (isEditingRequest) {
        // This is an editing request - use the edit endpoint with the first available file
        const targetFile = activeFile || Object.keys(files)[0];
        const res = await fetch('http://localhost:5001/api/ai/edit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            file: targetFile,
            content: files[targetFile as keyof typeof files].content,
            project_files: Object.fromEntries(
              Object.entries(files).map(([path, file]) => [path, file.content])
            )
          })
        });
        result = await res.json();
        
        if (result.actions && Array.isArray(result.actions)) {
          // Apply the editing changes
          for (const action of result.actions) {
            if (action.type === 'update' && action.file) {
              updateFileContent(action.file, action.content);
              setMessages((prev: ChatMessage[]) => [
                ...prev,
                { role: 'assistant', content: `✅ **File Updated:** ${action.file}`, timestamp: new Date() }
              ]);
            }
          }
          
          addToast({
            title: 'Editing Complete',
            description: `Applied changes to ${result.actions.length} file(s)`,
          });
        }
        return;
      }
      
      if (isProjectCreation) {
        // This is a project creation request - use the generate endpoint
        const res = await fetch('http://localhost:5001/api/ai/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            language: 'project',
            context: 'Project creation'
          })
        });
        result = await res.json();
        
        if (result.actions && Array.isArray(result.actions)) {
          // Create the new project files
          for (const action of result.actions) {
            if (action.type === 'create' && action.file) {
              createFile(action.file);
              updateFileContent(action.file, action.content);
              setMessages((prev: ChatMessage[]) => [
                ...prev,
                { role: 'assistant', content: `🆕 **File Created:** ${action.file}`, timestamp: new Date() }
              ]);
            }
          }
          
          addToast({
            title: 'Project Created',
            description: `Created ${result.actions.length} new file(s)`,
          });
        }
        return;
      }

      // Fallback: treat as editing if we have files, otherwise as creation
      if (Object.keys(files).length > 0) {
        // Fallback to editing with the first available file
        const firstFile = Object.keys(files)[0];
        const res = await fetch('http://localhost:5001/api/ai/edit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            file: firstFile,
            content: files[firstFile as keyof typeof files].content,
            project_files: Object.fromEntries(
              Object.entries(files).map(([path, file]) => [path, file.content])
            )
          })
        });
        result = await res.json();
      } else {
        // Fallback to project creation
        const res = await fetch('http://localhost:5001/api/ai/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt,
            language: 'project',
            context: 'Project creation'
          })
        });
        result = await res.json();
      }

      // Handle the fallback result
      if (result.actions && Array.isArray(result.actions)) {
        for (const action of result.actions) {
          if (action.type === 'update' && action.file) {
            updateFileContent(action.file, action.content);
            setMessages((prev: ChatMessage[]) => [
              ...prev,
              { role: 'assistant', content: `✅ **File Updated:** ${action.file}`, timestamp: new Date() }
            ]);
          } else if (action.type === 'create' && action.file) {
            createFile(action.file);
            updateFileContent(action.file, action.content);
            setMessages((prev: ChatMessage[]) => [
              ...prev,
              { role: 'assistant', content: `🆕 **File Created:** ${action.file}`, timestamp: new Date() }
            ]);
          }
        }
        
        addToast({
          title: 'Changes Applied',
          description: `Applied ${result.actions.length} changes to your project`,
        });
      } else {
        setMessages((prev: ChatMessage[]) => [
          ...prev,
          { role: 'assistant', content: '❌ No actions returned from AI. Please try rephrasing your request.', timestamp: new Date() }
        ]);
      }
    } catch (error: any) {
      setMessages((prev: ChatMessage[]) => [
        ...prev,
        { role: 'assistant', content: `❌ **Error:** ${error.message || 'Failed to process request'}`, timestamp: new Date() }
      ]);
      addToast({
        title: 'AI Error',
        description: error.message || 'Failed to process AI request',
        variant: 'destructive'
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <aside
      className={`flex flex-col h-full w-80 min-w-[18rem] max-w-xs border-r border-gray-800 bg-gray-900 shadow-lg ${className}`}
      style={{ zIndex: 20, background: '#232323' }}
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800 bg-gradient-to-r from-purple-700 to-blue-700">
        <Bot className="h-5 w-5 text-white" />
        <span className="font-semibold text-white text-lg tracking-tight">AI Chat</span>
      </div>
      {/* Chat content */}
      <div className="flex-1 overflow-y-auto p-4 text-gray-100">
        <div className="space-y-4">
          {messages.map((message: ChatMessage, index: number) => (
            <div
              key={index}
              className={`flex space-x-3 ${
                message.role === 'user' ? 'flex-row-reverse space-x-reverse' : ''
              }`}
            >
              <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                message.role === 'user' 
                  ? 'bg-blue-500' 
                  : 'bg-gradient-to-br from-purple-500 to-blue-500'
              }`}>
                {message.role === 'user' ? (
                  <User className="h-4 w-4 text-white" />
                ) : (
                  <Bot className="h-4 w-4 text-white" />
                )}
              </div>
              
              <div className={`flex-1 ${
                message.role === 'user' ? 'text-right' : 'text-left'
              }`}>
                <div
                  style={{
                    background: message.role === 'assistant'
                      ? 'rgba(40, 48, 60, 0.55)'
                      : '#23272f',
                    color: message.role === 'assistant'
                      ? '#fff'
                      : '#e0e0e0',
                    backdropFilter: message.role === 'assistant' ? 'blur(8px)' : undefined,
                    borderRadius: 12,
                    padding: '14px 18px',
                    margin: '12px 0',
                    maxWidth: '70%',
                    alignSelf: message.role === 'assistant' ? 'flex-start' : 'flex-end',
                    boxShadow: message.role === 'assistant'
                      ? '0 4px 24px 0 rgba(40,48,60,0.08)'
                      : '0 2px 8px 0 rgba(35,39,47,0.08)'
                  }}
                >
                  <div className="text-sm whitespace-pre-wrap">
                    {message.content}
                  </div>
                  
                  {message.role === 'assistant' && (
                    <div className="mt-2 flex space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(message.content)}
                        className="h-6 px-2 text-xs"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex space-x-3">
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1">
                <Card className="p-3 bg-gray-700">
                  <div className="flex space-x-2">
                    <Skeleton className="w-2 h-2 bg-gray-600 rounded-full animate-pulse" />
                    <Skeleton className="w-2 h-2 bg-gray-600 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }} />
                    <Skeleton className="w-2 h-2 bg-gray-600 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }} />
                  </div>
                </Card>
              </div>
            </div>
          )}
          
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-gray-700">
        <div style={{ display: 'flex', alignItems: 'center', background: '#111', borderRadius: 8, padding: 8, marginTop: 8 }}>
          <input
            type="text"
            value={inputValue}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setInputValue(e.target.value)}
            onKeyDown={handleKeyPress}
            placeholder="Ask anything..."
            style={{
              flex: 1,
              background: '#000',
              color: '#fff',
              border: 'none',
              outline: 'none',
              padding: '10px 14px',
              borderRadius: 6,
              fontSize: 16,
              marginRight: 8
            }}
            disabled={isLoading}
            autoFocus
          />
          <button
            onClick={handleSend}
            disabled={isLoading || !inputValue.trim()}
            style={{
              background: '#2563eb',
              border: 'none',
              borderRadius: '50%',
              width: 40,
              height: 40,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: isLoading || !inputValue.trim() ? 'not-allowed' : 'pointer',
              opacity: isLoading || !inputValue.trim() ? 0.6 : 1,
              transition: 'background 0.2s',
              boxShadow: '0 2px 8px 0 rgba(37,99,235,0.08)'
            }}
            title="Send"
          >
            <Send style={{ color: '#fff', width: 22, height: 22 }} />
          </button>
        </div>
      </div>
    </aside>
  );
}

function getLanguageFromFile(fileName?: string): string {
  if (!fileName) return 'javascript';
  
  const ext = fileName.split('.').pop()?.toLowerCase();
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
    case 'py':
      return 'python';
    default:
      return 'javascript';
  }
}
