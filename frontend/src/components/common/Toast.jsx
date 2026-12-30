import toast from 'react-hot-toast';
import { Toaster } from 'react-hot-toast';

export const notify = {
  success: (message) => toast.success(message),
  error: (message) => toast.error(message),
  info: (message) =>
    toast(message, {
      icon: 'ℹ️',
    }),
  gold: (message) =>
    toast(message, {
      icon: '👑',
      style: {
        borderColor: 'rgba(245, 196, 81, 0.45)',
      },
    }),
};

export default function ToastContainer() {
  return (
    <Toaster
      position="top-right"
      toastOptions={{
        duration: 3800,
        style: {
          background: '#151A2E',
          color: '#F8FAFC',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          borderRadius: '14px',
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
          fontSize: '14px',
        },
        success: {
          iconTheme: { primary: '#22C55E', secondary: '#090B16' },
        },
        error: {
          iconTheme: { primary: '#EF4444', secondary: '#090B16' },
        },
      }}
    />
  );
}
