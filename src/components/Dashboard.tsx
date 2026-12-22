import { Users } from 'lucide-react';
import { UserManagementModal } from './UserManagementModal';
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Radicacion, MetaMensual, EstadoRadicacion } from '../types/database';
import { formatCOP, ESTADOS_CONFIG } from '../utils/formatters';
import { getBusinessDaysInfo, getElapsedBusinessDays } from '../utils/colombiaHolidays';
import {
  Plus,
  LogOut,
  Target,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  CalendarClock,
  Search,
  Trash2,
  Edit3,
  Pencil,
  AlertTriangle,
  MessageSquareWarning,
  Phone,
  Calendar,
  X,
  Save,
  Building2,
  Calculator,
} from 'lucide-react';

interface DashboardProps {
  userEmail: string;
  userId: string;
  isAdmin?: boolean;
}

const formatearMilesCOP = (valor: string | number): string => {
  const soloDigitos = String(valor).replace(/\D/g, '');
  if (!soloDigitos) return '';
  return Number(soloDigitos).toLocaleString('es-CO');
};

const parsearMontoCOP = (valorFormateado: string): number => {
  const soloDigitos = valorFormateado.replace(/\D/g, '');
  return soloDigitos ? Number(soloDigitos) : 0;
};

export const Dashboard: React.FC<DashboardProps> = ({ userEmail, userId, isAdmin = false }) => {
  const [radicaciones, setRadicaciones] = useState<Radicacion[]>([]);
  const [metaActual, setMetaActual] = useState<MetaMensual | null>(null);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState<string>('todos');
  const [filtroOrigen, setFiltroOrigen] = useState<string>('todos');
  const [modalUsuariosAbierto, setModalUsuariosAbierto] = useState(false);

  // Modales
  const [modalNueva, setModalNueva] = useState(false);
  const [modalMeta, setModalMeta] = useState(false);
  const [radicacionEliminar, setRadicacionEliminar] = useState<Radicacion | null>(null);
  const [eliminando, setEliminando] = useState(false);

  // Estado para edición de radicación existente
  const [radicacionEditando, setRadicacionEditando] = useState<Radicacion | null>(null);

  // Formulario Radicación (crear o editar)
  const [fechaRadicacion, setFechaRadicacion] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [nombreCliente, setNombreCliente] = useState('');
  const [cedula, setCedula] = useState('');
  const [celular, setCelular] = useState('');
  const [monto, setMonto] = useState('');
  const [estado, setEstado] = useState<EstadoRadicacion>('radicado');
  const [observaciones, setObservaciones] = useState('');
  const [esColchon, setEsColchon] = useState(false);

  const BORRADOR_KEY = 'mis_creditos_borrador_radicacion';

  useEffect(() => {
    try {
      const saved = localStorage.getItem(BORRADOR_KEY);
      if (saved) {
        const b = JSON.parse(saved);
        if (b.fechaRadicacion) setFechaRadicacion(b.fechaRadicacion);
        if (b.nombreCliente) setNombreCliente(b.nombreCliente);
        if (b.cedula) setCedula(b.cedula);
        if (b.celular) setCelular(b.celular);
        if (b.monto) setMonto(b.monto);
        if (b.estado) setEstado(b.estado);
        if (b.observaciones) setObservaciones(b.observaciones);
        if (typeof b.esColchon === 'boolean') setEsColchon(b.esColchon);
        if (b.modalNueva) setModalNueva(true);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (radicacionEditando || !modalNueva) return;
    try {
      localStorage.setItem(
        BORRADOR_KEY,
        JSON.stringify({
          modalNueva: true,
          fechaRadicacion,
          nombreCliente,
          cedula,
          celular,
          monto,
          estado,
          observaciones,
          esColchon,
        })
      );
    } catch {}
  }, [modalNueva, radicacionEditando, fechaRadicacion, nombreCliente, cedula, celular, monto, estado, observaciones, esColchon]);

  // Mes actual y días hábiles en Colombia
  const [mesActual, setMesActual] = useState<string>(new Date().toISOString().slice(0, 7));
  const { totalHabiles: habilesColombia } = getBusinessDaysInfo(mesActual);

  // Parámetros del embudo comercial
  const [metaMontoInput, setMetaMontoInput] = useState('130.000.000');
  const [efectividadPorcentaje, setEfectividadPorcentaje] = useState<number>(65);
  const [diasHabilesMes, setDiasHabilesMes] = useState<number>(18);

  useEffect(() => {
    const savedConfig = localStorage.getItem(`creditopro_funnel_${mesActual}`);
    if (savedConfig) {
      try {
        const parsed = JSON.parse(savedConfig);
        if (parsed.efectividad) setEfectividadPorcentaje(Number(parsed.efectividad));
        if (parsed.diasHabiles) setDiasHabilesMes(Number(parsed.diasHabiles));
      } catch {
        // Ignorar error de lectura
      }
    } else {
      setDiasHabilesMes(habilesColombia || 18);
    }
  }, [mesActual, habilesColombia]);

  const cargarDatos = async () => {
    setLoading(true);
    const [{ data: rads }, { data: metas }] = await Promise.all([
      supabase
        .from('radicaciones')
        .select('*')
        .order('created_at', { ascending: false }),
      supabase
        .from('metas_mensuales')
        .select('*')
        .eq('mes', mesActual)
        .maybeSingle(),
    ]);

    if (rads) setRadicaciones(rads);
    if (metas) {
      setMetaActual(metas);
      setMetaMontoInput(formatearMilesCOP(metas.meta_monto));
    }
    setLoading(false);
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const abrirModalCrear = () => {
    setRadicacionEditando(null);
    setFechaRadicacion(new Date().toISOString().slice(0, 10));
    setNombreCliente('');
    setCedula('');
    setCelular('');
    setMonto('');
    setEstado('radicado');
    setObservaciones('');
    setEsColchon(false);
    setModalNueva(true);
  };

  const abrirModalEditar = (item: Radicacion) => {
    setRadicacionEditando(item);
    setFechaRadicacion(item.fecha);
    setNombreCliente(item.nombre_cliente);
    setCedula(item.cedula);
    setCelular(item.celular);
    setMonto(formatearMilesCOP(item.monto));
    setEstado(item.estado);
    setObservaciones(item.observaciones || '');
    setEsColchon(Boolean(item.es_colchon));
    setModalNueva(true);
  };

  const cerrarModalRadicacion = () => {
    setModalNueva(false); try { localStorage.removeItem(BORRADOR_KEY); } catch {} setEsColchon(false);
    setRadicacionEditando(null);
  };

  const handleGuardarRadicacion = async (e: React.FormEvent) => {
    e.preventDefault();

    const montoNumerico = parsearMontoCOP(monto);
    if (montoNumerico < 100000) {
      alert('Por favor ingresa un monto válido (mínimo $ 100.000).');
      return;
    }

    const payload = {
      es_colchon: esColchon,
      fecha: fechaRadicacion,
      nombre_cliente: nombreCliente.trim(),
      cedula: cedula.trim(),
      celular: celular.trim(),
      monto: montoNumerico,
      estado,
      observaciones: observaciones.trim(),
    };

    if (radicacionEditando) {
      const { error } = await supabase
        .from('radicaciones')
        .update(payload)
        .eq('id', radicacionEditando.id);

      if (!error) {
        cerrarModalRadicacion();
        cargarDatos();
      } else {
        alert('Error al actualizar radicación: ' + error.message);
      }
    } else {
      const { error } = await supabase.from('radicaciones').insert({
        user_id: userId,
        ...payload,
      });

      if (!error) {
        cerrarModalRadicacion();
        cargarDatos();
      } else {
        alert('Error al guardar radicación: ' + error.message);
      }
    }
  };

  const handleCambiarEstado = async (id: string, nuevoEstado: EstadoRadicacion) => {
    const { error } = await supabase
      .from('radicaciones')
      .update({ estado: nuevoEstado })
      .eq('id', id);

    if (!error) {
      setRadicaciones((prev) =>
        prev.map((r) => (r.id === id ? { ...r, estado: nuevoEstado } : r))
      );
    }
  };

  const confirmarEliminacion = async () => {
    if (!radicacionEliminar) return;
    setEliminando(true);

    const { error } = await supabase
      .from('radicaciones')
      .delete()
      .eq('id', radicacionEliminar.id);

    setEliminando(false);

    if (!error) {
      setRadicaciones((prev) =>
        prev.filter((r) => r.id !== radicacionEliminar.id)
      );
      setRadicacionEliminar(null);
    } else {
      alert('Error al eliminar la radicación: ' + error.message);
    }
  };

  const handleGuardarMeta = async (e: React.FormEvent) => {
    e.preventDefault();

    const metaNumerica = parsearMontoCOP(metaMontoInput);
    if (metaNumerica < 1000000) {
      alert('Por favor ingresa una meta válida (mínimo $ 1.000.000).');
      return;
    }

    localStorage.setItem(
      `creditopro_funnel_${mesActual}`,
      JSON.stringify({
        efectividad: efectividadPorcentaje,
        diasHabiles: diasHabilesMes,
      })
    );

    if (metaActual) {
      await supabase
        .from('metas_mensuales')
        .update({
          meta_monto: metaNumerica,
        })
        .eq('id', metaActual.id);
    } else {
      await supabase.from('metas_mensuales').insert({
        user_id: userId,
        mes: mesActual,
        meta_monto: metaNumerica,
        meta_cantidad: 10,
      });
    }
    setModalMeta(false);
    cargarDatos();
  };

  // --- CÁLCULOS DE EMBUDO COMERCIAL Y DESFASE ---
  const metaDesembolsoObjetivo =
    metaActual?.meta_monto || parsearMontoCOP(metaMontoInput) || 130000000;
  const factorEfectividad = Math.max(0.01, efectividadPorcentaje / 100);
  const diasActivos = Math.max(1, diasHabilesMes);

  const metaRadicacionRequerida = Math.round(metaDesembolsoObjetivo / factorEfectividad);
  const metaDiariaRadicacion = Math.round(metaRadicacionRequerida / diasActivos);

  const radsDelMes = radicaciones.filter((r) => r.fecha.startsWith(mesActual) || Boolean(r.es_colchon));
  const totalRadicadoMes = radsDelMes
    .filter((r) => !r.es_colchon)
    
    .reduce((acc, r) => acc + Number(r.monto), 0);

  const totalColchon = radsDelMes.filter((r) => Boolean(r.es_colchon)).reduce((acc, r) => acc + Number(r.monto || 0), 0);
  const totalGeneralMes = totalRadicadoMes + totalColchon;

  const hoyStr = new Date().toISOString().slice(0, 10);
  const radicadoHoy = radsDelMes
    .filter((r) => r.fecha === hoyStr)
    .reduce((acc, r) => acc + Number(r.monto), 0);

  const diasTranscurridos = getElapsedBusinessDays(mesActual, diasActivos);
  const acumuladoIdealHoy = metaDiariaRadicacion * diasTranscurridos;
  const diferenciaRitmo = totalRadicadoMes - acumuladoIdealHoy;
  const tieneDesfase = diferenciaRitmo < 0;
  const diasDeAtraso =
    tieneDesfase && metaDiariaRadicacion > 0
      ? (Math.abs(diferenciaRitmo) / metaDiariaRadicacion).toFixed(1)
      : '0';

  const diasRestantesPlan = Math.max(1, diasActivos - diasTranscurridos);
  const saldoRadicacionPendiente = Math.max(0, metaRadicacionRequerida - totalRadicadoMes);
  const nuevaCuotaDiariaAjustada = Math.round(saldoRadicacionPendiente / diasRestantesPlan);

  const legalizadosDesembolsadosMes = radsDelMes.filter(
    (r) => r.estado === 'legalizado' || r.estado === 'desembolsado'
  );
  const montoDesembolsadoMes = legalizadosDesembolsadosMes.reduce(
    (acc, r) => acc + Number(r.monto),
    0
  );

  const porcentajeRadicacion = Math.min(
    100,
    Math.round((totalRadicadoMes / metaRadicacionRequerida) * 100)
  );
  const porcentajeDesembolso = Math.min(
    100,
    Math.round((montoDesembolsadoMes / metaDesembolsoObjetivo) * 100)
  );

  const previewMetaNumerica = parsearMontoCOP(metaMontoInput);
  const previewMetaRadicacion = Math.round(
    previewMetaNumerica / Math.max(0.01, efectividadPorcentaje / 100)
  );
  const previewMetaDiaria = Math.round(
    previewMetaRadicacion / Math.max(1, diasHabilesMes)
  );

  const radicacionesFiltradas = radicaciones.filter((r) => {
    const coincideTexto =
      r.nombre_cliente.toLowerCase().includes(busqueda.toLowerCase()) ||
      r.cedula.includes(busqueda) || (r.celular || '').toLowerCase().includes(busqueda.toLowerCase()) || (r.observaciones || '').toLowerCase().includes(busqueda.toLowerCase());
    const coincideEstado =
      (filtroEstado === 'todos' || r.estado === filtroEstado) && (filtroOrigen === 'todos' || (filtroOrigen === 'colchon' ? Boolean(r.es_colchon) : !r.es_colchon));
    return coincideTexto && coincideEstado;
  });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col">
      {/* Barra superior responsiva */}
      <header className="bg-slate-900 text-white px-3 sm:px-6 py-3 shadow-md sticky top-0 z-20">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="bg-emerald-500 p-2 rounded-lg shrink-0">
              <Building2 className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base sm:text-lg leading-tight truncate">
                Mis Créditos
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate max-w-[180px] sm:max-w-xs">
                {userEmail}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 w-full sm:w-auto sm:ml-auto">
            <input type="month" value={mesActual} onChange={(e) => setMesActual(e.target.value)} className="flex-1 sm:flex-none min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-800/80 border border-slate-600 text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer" style={{ colorScheme: "dark" }} title="Seleccionar mes" />
            <button
              onClick={() => setModalMeta(true)}
              className="bg-slate-800 hover:bg-slate-700 active:bg-slate-700 text-slate-200 text-xs sm:text-sm px-2.5 sm:px-3 py-2 rounded-lg flex items-center gap-1.5 border border-slate-700 cursor-pointer min-h-[38px]"
            >
              <Target className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="hidden xs:inline sm:inline">Meta y Embudo</span>
              <span className="xs:hidden sm:hidden">Meta</span>
            </button>

            <button
              onClick={abrirModalCrear}
              className="bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs sm:text-sm font-medium px-3 sm:px-3.5 py-2 rounded-lg flex items-center gap-1.5 shadow cursor-pointer min-h-[38px]"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Radicar</span>
              <span className="hidden sm:inline">Crédito</span>
            </button>


          {isAdmin && (
            <button
              onClick={() => setModalUsuariosAbierto(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Usuarios</span>
            </button>
          )}

          <button
            onClick={() => supabase.auth.signOut()}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg cursor-pointer min-h-[38px] min-w-[38px] flex items-center justify-center"
            >
              
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6 flex-1">
        {/* Tarjetas KPI: 1 col en móvil, 2 cols en tablet, 5 cols en PC */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          {/* 1. Radicado vs Meta */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase mb-1">
              <span>Radicado vs Meta ({efectividadPorcentaje}%)</span>
              <TrendingUp className="w-4 h-4 text-blue-600 shrink-0" />
            </div>
            <p className="text-xl sm:text-2xl lg:text-xl font-bold text-slate-900">
              {formatCOP(totalRadicadoMes)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Colchón: <span className="font-semibold text-amber-600">{formatCOP(totalColchon)}</span>
              {' · '}
              Total: <span className="font-semibold text-emerald-700">{formatCOP(totalGeneralMes)}</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Meta radicación:{' '}
              <strong className="text-slate-700">{formatCOP(metaRadicacionRequerida)}</strong>
            </p>
            <div className="w-full bg-slate-200 h-2 rounded-full mt-2.5 overflow-hidden">
              <div
                className="bg-blue-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${porcentajeRadicacion}%` }}
              />
            </div>
          </div>

          {/* 2. Cuota Diaria */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase mb-1">
              <span>Cuota Diaria ({diasActivos} días)</span>
              <CalendarClock className="w-4 h-4 text-amber-600 shrink-0" />
            </div>
            <p className="text-xl sm:text-2xl lg:text-xl font-bold text-amber-700">
              {formatCOP(metaDiariaRadicacion)}
              <span className="text-xs font-normal text-slate-500"> /día</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Radicado hoy:{' '}
              <strong className="text-slate-800">{formatCOP(radicadoHoy)}</strong>
            </p>
            <p className="text-[11px] text-slate-400 mt-1.5">
              {formatCOP(metaRadicacionRequerida)} ÷ {diasActivos} días hábiles
            </p>
          </div>

          {/* 3. Desfase / Ritmo Acumulado */}
          <div
            className={`p-4 sm:p-5 rounded-xl border shadow-sm ${
              tieneDesfase
                ? 'bg-rose-50/70 border-rose-200'
                : 'bg-emerald-50/60 border-emerald-200'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-medium uppercase mb-1">
              <span
                className={
                  tieneDesfase ? 'text-rose-700 font-bold' : 'text-emerald-700 font-bold'
                }
              >
                {tieneDesfase ? 'Desfase Acumulado' : 'Ritmo al Día'}
              </span>
              {tieneDesfase ? (
                <TrendingDown className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
            </div>

            <p
              className={`text-xl sm:text-2xl lg:text-xl font-bold ${
                tieneDesfase ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {tieneDesfase ? '-' : '+'}
              {formatCOP(Math.abs(diferenciaRitmo))}
            </p>

            <p className="text-xs text-slate-600 mt-1">
              Deberías llevar ({diasTranscurridos}d):{' '}
              <strong className="text-slate-800">{formatCOP(acumuladoIdealHoy)}</strong>
            </p>

            {tieneDesfase ? (
              <p className="text-[11px] text-rose-700 font-medium mt-1.5">
                Atraso de {diasDeAtraso} días · Nueva cuota: {formatCOP(nuevaCuotaDiariaAjustada)}/día
              </p>
            ) : (
              <p className="text-[11px] text-emerald-700 font-medium mt-1.5">
                ¡Excelente! Vas por encima de la cuota esperada
              </p>
            )}
          </div>

          {/* 4. Desembolsado / Legalizado */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase mb-1">
              <span>Desembolsado / Legalizado</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
            <p className="text-xl sm:text-2xl lg:text-xl font-bold text-emerald-700">
              {formatCOP(montoDesembolsadoMes)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Meta real:{' '}
              <strong className="text-slate-700">{formatCOP(metaDesembolsoObjetivo)}</strong>
            </p>
            <div className="w-full bg-slate-200 h-2 rounded-full mt-2.5 overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${porcentajeDesembolso}%` }}
              />
            </div>
          </div>

          {/* 5. Cumplimiento Meta (en tablet ocupa 2 cols para balance visual) */}
          <div className="bg-white p-4 sm:p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between sm:col-span-2 lg:col-span-1">
            <div>
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium uppercase mb-1">
                <span>Cumplimiento Meta</span>
                <button
                  onClick={() => setModalMeta(true)}
                  className="text-xs text-emerald-700 hover:underline flex items-center gap-1 cursor-pointer normal-case"
                >
                  <Edit3 className="w-3 h-3" /> Ajustar
                </button>
              </div>
              <div className="flex items-baseline justify-between">
                <p className="text-2xl font-bold text-slate-900">{porcentajeDesembolso}%</p>
                <span className="text-xs text-slate-500">
                  {legalizadosDesembolsadosMes.length} desembolsos
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Faltan{' '}
              <strong className="text-slate-700">
                {formatCOP(Math.max(0, metaDesembolsoObjetivo - montoDesembolsadoMes))}
              </strong>{' '}
              para tu meta.
            </p>
          </div>
        </div>

        {/* Contenedor de Búsqueda + Vista Móvil (Tarjetas) + Vista Tablet/PC (Tabla) */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Barra de búsqueda y filtro */}
          <div className="p-3 sm:p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-2.5 sm:gap-3 justify-between">
            <div className="relative flex-1 sm:max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar por cliente, cédula, teléfono u observaciones..."
                className="w-full pl-9 pr-3 py-2 sm:py-1.5 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 outline-none"
              />
            </div>

            <select value={filtroOrigen} onChange={(e) => setFiltroOrigen(e.target.value)} className="px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"><option value="todos">Todos los orígenes</option><option value="mes">Radicados del mes</option><option value="colchon">Solo Colchón</option></select>
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="text-sm border border-slate-300 rounded-lg px-3 py-2 sm:py-1.5 bg-white outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="todos">Todos los estados</option>
              <option value="solo_mes">Solo Radicado del mes</option>
              <option value="colchon">Solo Colchón (mes pasado)</option>
              {Object.entries(ESTADOS_CONFIG).map(([key, cfg]) => (
                <option key={key} value={key}>
                  {cfg.label}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="p-8 text-center text-slate-500 text-sm">
              Cargando radicaciones...
            </div>
          ) : radicacionesFiltradas.length === 0 ? (
            <div className="p-8 sm:p-10 text-center text-slate-500 text-sm">
              No hay radicaciones registradas aún. Toca <strong>"Radicar"</strong> para agregar la primera.
            </div>
          ) : (
            <>
              {/* VISTA MÓVIL (< 768px): Tarjetas individuales sin scroll horizontal */}
              <div className="md:hidden divide-y divide-slate-200">
                {radicacionesFiltradas.map((item) => (
                  <div key={item.id} className="p-4 space-y-3 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-slate-900 text-base leading-snug">
                          {item.nombre_cliente} {item.es_colchon && <span className='ml-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300'>COLCHÓN</span>}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 mt-0.5">
                          <span>CC {item.cedula}</span>
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {item.fecha}
                          </span>
                          <a
                            href={`tel:${item.celular}`}
                            className="inline-flex items-center gap-1 text-emerald-700 font-medium"
                          >
                            <Phone className="w-3 h-3" /> {item.celular}
                          </a>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => abrirModalEditar(item)}
                          title="Editar radicación"
                          className="text-blue-600 bg-blue-50 hover:bg-blue-100 p-2 rounded-lg transition cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setRadicacionEliminar(item)}
                          title="Eliminar radicación"
                          className="text-rose-600 bg-rose-50 hover:bg-rose-100 p-2 rounded-lg transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Monto y selector de estado */}
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-lg font-extrabold text-slate-900">
                        {formatCOP(item.monto)}
                      </span>

                      <select
                        value={item.estado}
                        onChange={(e) =>
                          handleCambiarEstado(
                            item.id,
                            e.target.value as EstadoRadicacion
                          )
                        }
                        className={`text-xs font-semibold px-3 py-1.5 rounded-full border cursor-pointer outline-none ${
                          ESTADOS_CONFIG[item.estado].color
                        }`}
                      >
                        {Object.entries(ESTADOS_CONFIG).map(([key, cfg]) => (
                          <option key={key} value={key} className="bg-white text-slate-800">
                            {cfg.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Observación destacada en móvil */}
                    {item.observaciones && (
                      <div className="flex items-start gap-2 bg-amber-50 border-l-4 border-amber-500 px-3 py-2 rounded-r-lg">
                        <MessageSquareWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                        <span className="text-sm font-medium text-slate-800 leading-snug">
                          {item.observaciones}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* VISTA TABLET Y PC (>= 768px): Tabla completa */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 text-xs uppercase">
                    <tr>
                      <th className="px-4 py-3">Fecha</th>
                      <th className="px-4 py-3">Cliente / Cédula</th>
                      <th className="px-4 py-3">Contacto</th>
                      <th className="px-4 py-3">Monto</th>
                      <th className="px-4 py-3">Estado</th>
                      <th className="px-4 py-3">Observaciones</th>
                      <th className="px-4 py-3 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {radicacionesFiltradas.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/80">
                        <td className="px-4 py-3 whitespace-nowrap text-slate-500">
                          {item.fecha}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">
                            {item.nombre_cliente} {item.es_colchon && <span className='ml-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300'>COLCHÓN</span>}
                          </div>
                          <div className="text-xs text-slate-500">CC {item.cedula}</div>
                        </td>
                        <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                          {item.celular}
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                          {formatCOP(item.monto)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <select
                            value={item.estado}
                            onChange={(e) =>
                              handleCambiarEstado(
                                item.id,
                                e.target.value as EstadoRadicacion
                              )
                            }
                            className={`text-xs font-medium px-2.5 py-1 rounded-full border cursor-pointer outline-none ${
                              ESTADOS_CONFIG[item.estado].color
                            }`}
                          >
                            {Object.entries(ESTADOS_CONFIG).map(([key, cfg]) => (
                              <option
                                key={key}
                                value={key}
                                className="bg-white text-slate-800"
                              >
                                {cfg.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 min-w-[220px] max-w-sm">
                          {item.observaciones ? (
                            <div className="flex items-start gap-2 bg-amber-50 border-l-4 border-amber-500 px-3 py-2 rounded-r-lg shadow-2xs">
                              <MessageSquareWarning className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                              <span className="text-sm font-medium text-slate-800 leading-snug">
                                {item.observaciones}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-slate-400 italic">
                              Sin observaciones
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => abrirModalEditar(item)}
                              title="Editar radicación"
                              className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setRadicacionEliminar(item)}
                              title="Eliminar radicación"
                              className="text-slate-400 hover:text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg transition cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </main>

      {/* Pie de página profesional con insignia del creador */}
      <footer className="max-w-7xl w-full mx-auto px-3 sm:px-6 pb-8 pt-2">
        <div className="border-t border-slate-200/80 pt-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400 text-center sm:text-left">
          <span>
            Mis Créditos · Sistema de Gestión Comercial y Radicaciones
          </span>
          <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200/90 px-3 py-1 rounded-full shadow-2xs text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>
              Diseñado y desarrollado por{' '}
              <strong className="font-semibold text-slate-700">Leandro</strong>
            </span>
          </div>
        </div>
      </footer>

      {/* Modal Advertencia de Eliminación */}
      {radicacionEliminar && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl border border-rose-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start gap-3.5">
              <div className="bg-rose-100 text-rose-600 p-2.5 rounded-xl shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <h2 className="text-lg font-bold text-slate-900">
                  ¿Eliminar este registro?
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Estás a punto de eliminar permanentemente la radicación de este cliente. Esta acción no se puede deshacer.
                </p>

                <div className="mt-3 bg-rose-50/70 border border-rose-200 rounded-xl p-3 text-xs space-y-1">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Cliente:</span>
                    <span className="font-bold text-slate-900 text-right truncate">
                      {radicacionEliminar.nombre_cliente}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Cédula:</span>
                    <span className="font-medium text-slate-800">
                      CC {radicacionEliminar.cedula}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Monto:</span>
                    <span className="font-bold text-rose-700">
                      {formatCOP(radicacionEliminar.monto)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 mt-6">
              <button
                type="button"
                disabled={eliminando}
                onClick={() => setRadicacionEliminar(null)}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={eliminando}
                onClick={confirmarEliminacion}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium bg-rose-600 hover:bg-rose-700 text-white rounded-lg flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {eliminando ? 'Eliminando...' : 'Sí, eliminar registro'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Radicación (adaptado para teclado móvil) */}
      {modalNueva && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-900">
                {radicacionEditando ? 'Editar Radicación' : 'Nueva Radicación'}
              </h2>
              <button
                onClick={cerrarModalRadicacion}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarRadicacion} className="space-y-3.5">
<div>
  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
    Origen de la Radicación
  </label>
  <div className="grid grid-cols-2 gap-2">
    <button
      type="button"
      onClick={() => setEsColchon(false)}
      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
        !esColchon
          ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
      }`}
    >
      Radicado este mes
    </button>
    <button
      type="button"
      onClick={() => setEsColchon(true)}
      className={`py-2 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
        esColchon
          ? 'bg-amber-50 border-amber-500 text-amber-700'
          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
      }`}
    >
      Colchón (mes pasado)
    </button>
  </div>
</div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Fecha de Radicación
                </label>
                <input
                  type="date"
                  required
                  value={fechaRadicacion}
                  onChange={(e) => setFechaRadicacion(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 sm:py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nombre Completo del Cliente
                </label>
                <input
                  type="text"
                  required
                  value={nombreCliente}
                  onChange={(e) => setNombreCliente(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2.5 sm:py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Cédula
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={cedula}
                    onChange={(e) => setCedula(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 sm:py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Celular / WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={celular}
                    onChange={(e) => setCelular(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 sm:py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Monto Solicitado (COP)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2.5 sm:top-2 text-sm font-semibold text-slate-400">
                      $
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={monto}
                      onChange={(e) => setMonto(formatearMilesCOP(e.target.value))}
                      placeholder="30.000.000"
                      className="w-full border border-slate-300 rounded-lg pl-7 pr-3 py-2.5 sm:py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Estado
                  </label>
                  <select
                    value={estado}
                    onChange={(e) => setEstado(e.target.value as EstadoRadicacion)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 sm:py-2 text-sm bg-white"
                  >
                    {Object.entries(ESTADOS_CONFIG).map(([key, cfg]) => (
                      <option key={key} value={key}>
                        {cfg.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Observaciones / Línea de Crédito
                </label>
                <textarea
                  rows={2}
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Ej: Libranza Colpensiones, tasa preferencial..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={cerrarModalRadicacion}
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  {radicacionEditando ? 'Guardar Cambios' : 'Guardar Radicación'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Configurar Meta y Embudo */}
      {modalMeta && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-xl max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-600 shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-slate-900">
                  Calculadora de Meta ({mesActual})
                </h2>
              </div>
              <button
                onClick={() => setModalMeta(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleGuardarMeta} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  1. Meta Desembolsada del Mes (COP)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 sm:top-2 text-sm font-semibold text-slate-400">
                    $
                  </span>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={metaMontoInput}
                    onChange={(e) =>
                      setMetaMontoInput(formatearMilesCOP(e.target.value))
                    }
                    placeholder="130.000.000"
                    className="w-full border border-slate-300 rounded-lg pl-7 pr-3 py-2.5 sm:py-2 text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    2. Efectividad Cierre (%)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100}
                    value={efectividadPorcentaje}
                    onChange={(e) => setEfectividadPorcentaje(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 sm:py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    3. Días Hábiles Mes
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={31}
                    value={diasHabilesMes}
                    onChange={(e) => setDiasHabilesMes(Number(e.target.value))}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2.5 sm:py-2 text-sm"
                  />
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Meta Desembolso:</span>
                  <span className="font-medium text-slate-900">
                    {formatCOP(previewMetaNumerica)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>÷ Efectividad ({(efectividadPorcentaje / 100).toFixed(2)}):</span>
                  <span className="font-bold text-blue-700">
                    {formatCOP(previewMetaRadicacion)} a radicar
                  </span>
                </div>
                <div className="border-t border-slate-200 pt-1.5 flex justify-between text-slate-700">
                  <span>÷ {diasHabilesMes} días hábiles:</span>
                  <span className="font-bold text-emerald-700 text-sm">
                    {formatCOP(previewMetaDiaria)} / día
                  </span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg cursor-pointer"
              >
                Guardar y Aplicar Fórmula
              </button>
            </form>
          </div>
        </div>
      )}
      {isAdmin && (
  <UserManagementModal
    isOpen={modalUsuariosAbierto}
    onClose={() => setModalUsuariosAbierto(false)}
    currentUserId={userId}
  />
)}
    </div>
  );
};