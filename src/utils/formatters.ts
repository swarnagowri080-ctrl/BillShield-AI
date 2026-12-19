import { UserSettings } from '../types/audit';

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number, currency: UserSettings['currency'] = 'INR'): string {
  const safe = Number.isFinite(amount) ? roundCurrency(amount) : 0;
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safe);
}

export function formatDate(dateStr: string, format: UserSettings['dateFormat'] = 'DD MMM YYYY'): string {
  if (!dateStr) return '—';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const [year, month, day] = parts;
  const parsed = new Date(`${year}-${month}-${day}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;

  if (format === 'YYYY-MM-DD') {
    return `${year}-${month}-${day}`;
  }
  if (format === 'DD/MM/YYYY') {
    return `${day}/${month}/${year}`;
  }
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function maskIdentifier(value: string, visibleEnd = 3): string {
  if (!value) return '—';
  const trimmed = value.trim();
  if (trimmed.length <= visibleEnd) return '••••';
  const maskedPart = '•'.repeat(Math.min(8, trimmed.length - visibleEnd));
  return `${maskedPart}${trimmed.slice(-visibleEnd)}`;
}

export function maskPatientName(name: string): string {
  if (!name) return '—';
  const parts = name.trim().split(/\s+/);
  return parts
    .map((part) => {
      if (part.length <= 1) return '*';
      return `${part[0]}${'•'.repeat(Math.min(5, part.length - 1))}`;
    })
    .join(' ');
}

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}

export function parseDateToEpoch(dateStr: string): number | null {
  if (!dateStr) return null;
  const d = new Date(`${dateStr}T00:00:00`);
  const t = d.getTime();
  return Number.isNaN(t) ? null : t;
}

export function daysBetweenDates(startStr: string, endStr: string): number {
  const s = parseDateToEpoch(startStr);
  const e = parseDateToEpoch(endStr);
  if (s === null || e === null) return 0;
  return Math.round((e - s) / (1000 * 60 * 60 * 24));
}
