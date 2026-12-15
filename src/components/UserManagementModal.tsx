import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  Users,
  X,
  CheckCircle2,
  Ban,
  Shield,
  RefreshCw,
  Search,
} from 'lucide-react';

export interface PerfilUsuario {
  id: string;
  email: string;
  nombre: string | null;
  autorizado: boolean;
  es_admin: boolean;
  created_at: string;
}

interface UserManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUserId: string;
}

export const UserManagementModal: React.FC<UserManagementModalProps> = ({
  isOpen,
  onClose,
  currentUserId,
}) => {
  const [usuarios, setUsuarios] = useState<PerfilUsuario[]>([]);
  const [loading, setLoading] = useState(false);
  const [actualizandoId, setActualizandoId] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');

  const cargarUsuarios = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('perfiles_usuarios')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setUsuarios(data as PerfilUsuario[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      cargarUsuarios();
    }
  }, [isOpen]);

  const toggleAutorizacion = async (usuario: PerfilUsuario) => {
    if (usuario.id === currentUserId) return;
    setActualizandoId(usuario.id);

    const nuevoEstado = !usuario.autorizado;
    const { error } = await supabase
      .from('perfiles_usuarios')
      .update({ autorizado: nuevoEstado })
      .eq('id', usuario.id);

    if (!error) {
      setUsuarios((prev) =>
        prev.map((u) =>
          u.id === usuario.id ? { ...u, autorizado: nuevoEstado } : u
        )
      );
    }
    setActualizandoId(null);
  };

  if (!isOpen) return null;

  const filtrados = usuarios.filter((u) =>
    u.email.toLowerCase().includes(busqueda.toLowerCase())
  );

  const pendientes = usuarios.filter((u) => !u.autorizado).length;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Cabecera */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center">
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-base">Control de Acceso de Usuarios</h3>
              <p className="text-xs text-slate-400">
                Autoriza o bloquea el ingreso de asesores al sistema
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Barra de resumen y búsqueda */}
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por correo electrónico..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>
          <div className="flex items-center gap-2 justify-between sm:justify-end">
            {pendientes > 0 && (
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                {pendientes} pendiente{pendientes > 1 ? 's' : ''}
              </span>
            )}
            <button
              onClick={cargarUsuarios}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white border border-slate-300 rounded-xl hover:bg-slate-100 text-slate-700 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
          </div>
        </div>

        {/* Lista de usuarios */}
        <div className="p-4 overflow-y-auto divide-y divide-slate-100">
          {loading && usuarios.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-8">
              Cargando usuarios registrados...
            </p>
          ) : filtrados.length === 0 ? (
            <p className="text-center text-sm text-slate-500 py-8">
              No se encontraron usuarios con ese correo.
            </p>
          ) : (
            filtrados.map((usuario) => {
              const esYo = usuario.id === currentUserId;
              return (
                <div
                  key={usuario.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900">
                        {usuario.email}
                      </span>
                      {usuario.es_admin && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                          <Shield className="w-3 h-3" /> Admin
                        </span>
                      )}
                      {usuario.autorizado ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Activo
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          <Ban className="w-3 h-3" /> Sin acceso
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Registrado el{' '}
                      {new Date(usuario.created_at).toLocaleDateString('es-CO', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </p>
                  </div>

                  {!esYo && (
                    <button
                      onClick={() => toggleAutorizacion(usuario)}
                      disabled={actualizandoId === usuario.id}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer disabled:opacity-50 ${
                        usuario.autorizado
                          ? 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs'
                      }`}
                    >
                      {actualizandoId === usuario.id
                        ? 'Guardando...'
                        : usuario.autorizado
                        ? 'Bloquear acceso'
                        : 'Autorizar ingreso'}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};