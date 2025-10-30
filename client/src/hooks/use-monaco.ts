import { useState, useEffect } from 'react';
import { loadMonaco, type MonacoEditor } from '@/lib/monaco-loader';

export function useMonaco() {
  const [monaco, setMonaco] = useState<MonacoEditor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    loadMonaco()
      .then((monacoInstance) => {
        if (mounted) {
          setMonaco(monacoInstance);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (mounted) {
          setError(err.message || 'Failed to load Monaco Editor');
          setLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { monaco, loading, error };
}
