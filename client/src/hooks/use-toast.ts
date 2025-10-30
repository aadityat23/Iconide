// Deprecated: use the new ToastContext and useToast from '@/components/ui/ToastContext'
export function useToast() {
  throw new Error('useToast from use-toast.ts is deprecated. Use useToast from components/ui/ToastContext instead.');
}
export const toast = () => { throw new Error('toast from use-toast.ts is deprecated. Use addToast from components/ui/ToastContext instead.'); };
