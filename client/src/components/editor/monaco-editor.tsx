import { useEffect, useRef, useState } from 'react';
import { useMonaco } from '@/hooks/use-monaco';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';

interface MonacoEditorProps {
  value: string;
  language: string;
  onChange: (value: string) => void;
  onCursorPositionChange?: (position: { line: number; column: number }) => void;
  className?: string;
}

export function MonacoEditor({ 
  value, 
  language, 
  onChange, 
  onCursorPositionChange,
  className = '' 
}: MonacoEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);
  const modelRef = useRef<any>(null);
  const { monaco, loading, error } = useMonaco();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (!monaco || !containerRef.current || mounted) return;
    
    try {
      // Create model
      modelRef.current = monaco.editor.createModel(value, language);
      
      // Create editor
      editorRef.current = monaco.editor.create(containerRef.current, {
        model: modelRef.current,
        theme: 'icon-dark',
        fontSize: 14,
        fontFamily: 'JetBrains Mono, Monaco, Consolas, monospace',
        lineHeight: 1.5,
        automaticLayout: true,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        renderLineHighlight: 'line',
        selectionHighlight: false,
        occurrencesHighlight: false,
        cursorBlinking: 'blink',
        cursorStyle: 'line',
        roundedSelection: false,
        folding: true,
        foldingStrategy: 'indentation',
        showUnused: false,
        matchBrackets: 'always',
        contextmenu: true,
        mouseWheelZoom: true,
        quickSuggestions: {
          other: true,
          comments: false,
          strings: false
        },
        suggestOnTriggerCharacters: true,
        acceptSuggestionOnEnter: 'on',
        tabCompletion: 'on',
        wordBasedSuggestions: true,
        parameterHints: { enabled: true },
        autoClosingBrackets: 'always',
        autoClosingQuotes: 'always',
        formatOnType: true,
        formatOnPaste: true,
      });

      // Listen to content changes
      const disposable = editorRef.current.onDidChangeModelContent(() => {
        const newValue = editorRef.current.getValue();
        onChange(newValue);
      });

      // Listen to cursor position changes
      const cursorDisposable = editorRef.current.onDidChangeCursorPosition((e: any) => {
        if (onCursorPositionChange) {
          onCursorPositionChange({
            line: e.position.lineNumber,
            column: e.position.column
          });
        }
      });

      setMounted(true);
      
      return () => {
        disposable.dispose();
        cursorDisposable.dispose();
      };
    } catch (err) {
      console.error('Failed to initialize Monaco Editor:', err);
    }
  }, [monaco, value, language, onChange, onCursorPositionChange, mounted]);

  // Update model when language changes
  useEffect(() => {
    if (!monaco || !editorRef.current) return;
    
    if (modelRef.current) {
      monaco.editor.setModelLanguage(modelRef.current, language);
    }
  }, [monaco, language]);

  // Update value when prop changes
  useEffect(() => {
    if (!editorRef.current || !modelRef.current) return;
    
    const currentValue = editorRef.current.getValue();
    if (currentValue !== value) {
      editorRef.current.setValue(value);
    }
  }, [value]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (editorRef.current) {
        editorRef.current.dispose();
      }
      if (modelRef.current) {
        modelRef.current.dispose();
      }
    };
  }, []);

  if (loading) {
    return (
      <div className={`w-full h-full ${className}`}>
        <Skeleton className="w-full h-full bg-gray-800" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`w-full h-full flex items-center justify-center ${className}`}>
        <Alert className="max-w-md">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Failed to load Monaco Editor: {error}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div 
      ref={containerRef} 
      className={`w-full h-full ${className}`}
      style={{ minHeight: '200px' }}
    />
  );
}
