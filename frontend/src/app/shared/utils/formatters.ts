export const formatBytes = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, idx);
  return `${value >= 10 || idx === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[idx]}`;
};

export const formatDate = (dateInput: string | Date): string => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateInput: string | Date): string => {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const extractApiErrorMessage = (err: unknown, fallback = 'Something went wrong'): string => {
  if (typeof err === 'object' && err !== null) {
    const anyErr = err as { status?: number; error?: { message?: string }; message?: string };
    if (anyErr.status === 0) {
      return 'Unable to reach the server. Please check your connection and try again.';
    }
    if (anyErr.error?.message) return anyErr.error.message;
    if (anyErr.message && !anyErr.message.startsWith('Http failure')) return anyErr.message;
  }
  return fallback;
};

export const getInitials = (name?: string | null): string => {
  const cleaned = (name || '').trim();
  if (!cleaned) return 'U';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const getFileBadgeStyle = (
  fileType: string
): { bg: string; text: string; border: string } => {
  const type = (fileType || '').toUpperCase();
  if (type === 'PDF') {
    return {
      bg: 'bg-rose-50 dark:bg-rose-950/60',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-200 dark:border-rose-800/70',
    };
  }
  if (type === 'DOC' || type === 'DOCX') {
    return {
      bg: 'bg-blue-50 dark:bg-blue-950/60',
      text: 'text-blue-700 dark:text-blue-300',
      border: 'border-blue-200 dark:border-blue-800/70',
    };
  }
  if (type === 'XLS' || type === 'XLSX') {
    return {
      bg: 'bg-emerald-50 dark:bg-emerald-950/60',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-200 dark:border-emerald-800/70',
    };
  }
  if (type === 'PNG' || type === 'JPG' || type === 'JPEG') {
    return {
      bg: 'bg-amber-50 dark:bg-amber-950/60',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-200 dark:border-amber-800/70',
    };
  }
  return {
    bg: 'bg-slate-100 dark:bg-slate-800/80',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700',
  };
};
