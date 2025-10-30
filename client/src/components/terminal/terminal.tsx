import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Terminal as TerminalIcon, 
  Play, 
  AlertCircle, 
  Bug, 
  Minus, 
  X,
  ChevronRight
} from 'lucide-react';
import { useEditorStore } from '@/store/editor-store';

interface TerminalProps {
  className?: string;
}

interface LogEntry {
  id: string;
  type: 'info' | 'error' | 'warning' | 'success' | 'stdout' | 'stderr';
  message: string;
  timestamp: Date;
}

export function Terminal({ className = '' }: TerminalProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [command, setCommand] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const { files } = useEditorStore();

  useEffect(() => {
    // Connect to backend WebSocket
    const ws = new window.WebSocket(
      window.location.protocol === 'https:'
        ? `wss://${window.location.hostname}:5000/terminal`
        : `ws://${window.location.hostname}:5000/terminal`
    );
    wsRef.current = ws;
    ws.onopen = () => setWsConnected(true);
    ws.onclose = () => setWsConnected(false);
    ws.onerror = () => setWsConnected(false);
    ws.onmessage = (event) => {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return;
      }
      if (data.type === 'stdout') {
        addLog('stdout', data.data);
      } else if (data.type === 'stderr') {
        addLog('stderr', data.data);
      } else if (data.type === 'exit') {
        addLog('info', `Process exited with code ${data.code}`);
      } else if (data.type === 'error') {
        addLog('error', data.data);
      }
    };
    return () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const addLog = (type: LogEntry['type'], message: string) => {
    const newLog: LogEntry = {
      id: Date.now().toString() + Math.random(),
      type,
      message,
      timestamp: new Date()
    };
    setLogs(prev => [...prev, newLog]);
  };

  const handleCommand = (cmd: string) => {
    if (!cmd.trim() || !wsRef.current || wsRef.current.readyState !== 1) return;
    addLog('info', `C:\\Windows\\System32> ${cmd}`);
    setCommandHistory(prev => [...prev, cmd]);
    setHistoryIndex(-1);
    wsRef.current.send(JSON.stringify({ type: 'command', command: cmd }));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommand(command);
      setCommand('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (historyIndex < commandHistory.length - 1) {
        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        setCommand(commandHistory[commandHistory.length - 1 - newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        setCommand(commandHistory[commandHistory.length - 1 - newIndex]);
      } else if (historyIndex === 0) {
        setHistoryIndex(-1);
        setCommand('');
      }
    }
  };

  const handleLaunchProject = () => {
    console.log('Launch clicked, files:', files);
    alert(`Available files: ${Object.keys(files || {}).join(', ')}`);
    
    // Find the first HTML file
    const htmlFile = Object.keys(files || {}).find(filename => filename.endsWith('.html'));
    
    if (files && htmlFile) {
      let htmlContent = files[htmlFile].content;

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

  return (
    <div
      className={`w-full h-64 overflow-y-auto ${className}`}
      style={{
        background: '#000',
        color: '#cfcfcf',
        fontFamily: 'Consolas, "Courier New", monospace',
        fontSize: '1rem',
        borderRadius: 0,
        border: '1px solid #222',
        padding: '0.5rem 1rem',
        boxShadow: 'none',
        minHeight: '16rem',
        maxHeight: '24rem',
        display: 'flex',
        flexDirection: 'column',
      }}
      ref={scrollRef}
    >
      {logs.map((log) => (
        <div key={log.id} style={{ whiteSpace: 'pre-wrap', color: log.type === 'error' || log.type === 'stderr' ? '#ff5555' : '#cfcfcf' }}>
          {log.type === 'stdout' || log.type === 'stderr' ? log.message : log.message}
        </div>
      ))}
      <div style={{ display: 'flex', alignItems: 'center', marginTop: 4 }}>
        <span style={{ color: '#cfcfcf', marginRight: 4, fontFamily: 'inherit' }}>C:\Windows\System32&gt;</span>
        <input
          ref={inputRef}
          type="text"
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{
            background: 'transparent',
            color: '#fff',
            border: 'none',
            outline: 'none',
            fontFamily: 'inherit',
            fontSize: '1rem',
            flex: 1,
          }}
          autoFocus
          disabled={!wsConnected}
          spellCheck={false}
        />
        <Button
          style={{ marginLeft: 8 }}
          onClick={handleLaunchProject}
          disabled={!files || !Object.keys(files).some(filename => filename.endsWith('.html'))}
          className="bg-blue-600 hover:bg-blue-700"
        >
          Launch
        </Button>
      </div>
    </div>
  );
}