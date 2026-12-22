export type EstadoRadicacion =
  | 'pendiente_docs'
  | 'radicado'
  | 'en_estudio'
  | 'aprobado'
  | 'legalizado'
  | 'desembolsado'
  | 'negado';

export interface Radicacion {
  id: string;
  user_id: string;
  fecha: string;
  nombre_cliente: string;
  cedula: string;
  celular: string;
  monto: number;
  estado: EstadoRadicacion;
  observaciones: string;
  created_at: string;
  es_colchon?: boolean;
}

export interface MetaMensual {
  id: string;
  user_id: string;
  mes: string; // Formato YYYY-MM
  meta_monto: number;
  meta_cantidad: number;
  created_at: string;
}