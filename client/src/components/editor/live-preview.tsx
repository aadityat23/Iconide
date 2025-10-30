import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Monitor, Smartphone, Tablet, ExternalLink, RefreshCw } from 'lucide-react';

interface LivePreviewProps {
  files: Record<string, string>;
  className?: string;
}

type PreviewDevice = 'desktop' | 'tablet' | 'mobile';

export function LivePreview({ files, className = '' }: LivePreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [device, setDevice] = useState<PreviewDevice>('desktop');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const deviceSizes = {
    desktop: { width: '100%', height: '100%' },
    tablet: { width: '768px', height: '1024px' },
    mobile: { width: '375px', height: '667px' }
  };

  const generatePreviewHTML = (files: Record<string, string>) => {
    const html = files['index.html'] || '';
    const css = files['style.css'] || '';
    const js = files['script.js'] || '';

    // Create a complete HTML document
    const fullHTML = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Live Preview</title>
        <style>
          ${css}
        </style>
      </head>
      <body>
        ${html.replace(/<script[^>]*src[^>]*><\/script>/gi, '')}
        <script>
          try {
            ${js}
          } catch (error) {
            console.error('Script error:', error);
          }
        </script>
      </body>
      </html>
    `;

    return fullHTML;
  };

  const refreshPreview = () => {
    if (!iframeRef.current) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const previewHTML = generatePreviewHTML(files);
      const blob = new Blob([previewHTML], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      
      iframeRef.current.src = url;
      
      // Clean up blob URL after iframe loads
      const handleLoad = () => {
        URL.revokeObjectURL(url);
        setIsLoading(false);
      };
      
      const handleError = () => {
        URL.revokeObjectURL(url);
        setError('Failed to load preview');
        setIsLoading(false);
      };
      
      iframeRef.current.onload = handleLoad;
      iframeRef.current.onerror = handleError;
      
    } catch (err) {
      console.error('Preview generation error:', err);
      setError('Failed to generate preview');
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshPreview();
  }, [files]);

  const openInNewTab = () => {
    const previewHTML = generatePreviewHTML(files);
    const blob = new Blob([previewHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
    
    // Clean up after a delay
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className={`flex flex-col h-full ${className}`}>
      {/* Preview Controls */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h3 className="font-semibold text-sm text-gray-200">Live Preview</h3>
        
        <div className="flex items-center space-x-2">
          <Button
            variant={device === 'mobile' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setDevice('mobile')}
          >
            <Smartphone className="h-4 w-4" />
          </Button>
          
          <Button
            variant={device === 'tablet' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setDevice('tablet')}
          >
            <Tablet className="h-4 w-4" />
          </Button>
          
          <Button
            variant={device === 'desktop' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setDevice('desktop')}
          >
            <Monitor className="h-4 w-4" />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={refreshPreview}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={openInNewTab}
          >
            <ExternalLink className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Preview Content */}
      <div className="flex-1 p-4 bg-gray-800 overflow-auto">
        {error ? (
          <Card className="p-8 text-center">
            <p className="text-red-400">{error}</p>
            <Button onClick={refreshPreview} className="mt-4">
              Try Again
            </Button>
          </Card>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div 
              className="bg-white rounded-lg shadow-2xl transition-all duration-300 overflow-hidden"
              style={{
                width: deviceSizes[device].width,
                height: deviceSizes[device].height,
                maxWidth: '100%',
                maxHeight: '100%'
              }}
            >
              {/* Browser Chrome */}
              <div className="bg-gray-100 px-4 py-2 border-b flex items-center space-x-2">
                <div className="flex space-x-2">
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                </div>
                <div className="ml-4 text-sm text-gray-600">localhost:3000</div>
              </div>
              
              {/* Preview Frame */}
              <div className="relative w-full h-full">
                {isLoading && (
                  <div className="absolute inset-0 bg-white flex items-center justify-center">
                    <Skeleton className="w-full h-full" />
                  </div>
                )}
                
                <iframe
                  ref={iframeRef}
                  className="w-full h-full border-none"
                  sandbox="allow-scripts allow-same-origin"
                  title="Live Preview"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
