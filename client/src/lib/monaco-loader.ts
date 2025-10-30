export interface MonacoEditor {
  editor: typeof import('monaco-editor').editor;
  languages: typeof import('monaco-editor').languages;
  Uri: typeof import('monaco-editor').Uri;
}

let monacoPromise: Promise<MonacoEditor> | null = null;

export function loadMonaco(): Promise<MonacoEditor> {
  if (monacoPromise) {
    return monacoPromise;
  }

  monacoPromise = new Promise(async (resolve, reject) => {
    try {
      // Load Monaco Editor from CDN
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs/loader.min.js';
      
      script.onload = () => {
        // @ts-ignore
        window.require.config({ 
          paths: { vs: 'https://cdnjs.cloudflare.com/ajax/libs/monaco-editor/0.45.0/min/vs' }
        });
        
        // @ts-ignore
        window.require(['vs/editor/editor.main'], () => {
          // @ts-ignore
          const monaco = window.monaco;
          
          // Configure themes
          monaco.editor.defineTheme('icon-dark', {
            base: 'vs-dark',
            inherit: true,
            rules: [
              { token: 'comment', foreground: '6B7280' },
              { token: 'keyword', foreground: 'F59E0B' },
              { token: 'string', foreground: 'A3E635' },
              { token: 'number', foreground: '32C5FF' },
              { token: 'type', foreground: '7B61FF' },
              { token: 'function', foreground: '32C5FF' },
              { token: 'variable', foreground: 'E2E8F0' },
            ],
            colors: {
              'editor.background': '#1E1E2F',
              'editor.foreground': '#E2E8F0',
              'editor.lineHighlightBackground': '#252540',
              'editor.selectionBackground': '#7B61FF40',
              'editor.inactiveSelectionBackground': '#7B61FF20',
              'editorCursor.foreground': '#7B61FF',
              'editorLineNumber.foreground': '#A0A0A0',
              'editorLineNumber.activeForeground': '#E2E8F0',
            }
          });
          
          resolve({
            editor: monaco.editor,
            languages: monaco.languages,
            Uri: monaco.Uri
          });
        });
      };
      
      script.onerror = reject;
      document.head.appendChild(script);
    } catch (error) {
      reject(error);
    }
  });

  return monacoPromise;
}
