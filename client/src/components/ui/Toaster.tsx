import { useToast } from '@/components/ui/ToastContext';

export function Toaster() {
  const { toasts, removeToast } = useToast();
  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <div key={toast.id} className="bg-gray-800 text-white p-4 rounded shadow flex items-center">
          <div>
            <div className="font-bold">{toast.title}</div>
            {toast.description && <div className="text-sm">{toast.description}</div>}
          </div>
          <button onClick={() => removeToast(toast.id)} className="ml-4 text-gray-400 hover:text-white">✕</button>
        </div>
      ))}
    </div>
  );
}
