import type { EstadoRadicacion } from '../types/database';
export const formatCOP = (valor: number): string => {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);
};

export const ESTADOS_CONFIG: Record<
  EstadoRadicacion,
  { label: string; color: string }
> = {
  pendiente_docs: {
    label: 'Pendiente Docs',
    color: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  radicado: {
    label: 'Radicado',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
  },
  en_estudio: {
    label: 'En Estudio',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  aprobado: {
    label: 'Aprobado',
    color: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  legalizado: {
    label: 'Legalizado',
    color: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  desembolsado: {
    label: 'Desembolsado',
    color: 'bg-green-600 text-white border-green-700',
  },
  negado: {
    label: 'Negado',
    color: 'bg-rose-100 text-rose-800 border-rose-200',
  },
};