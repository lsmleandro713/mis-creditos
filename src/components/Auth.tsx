import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  ShieldCheck,
  Mail,
  Lock,
  ArrowRight,
  KeyRound,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
} from 'lucide-react';

interface AuthProps {
  isRecoveryMode?: boolean;
  onRecoveryComplete?: () => void;
}

type ModoAuth = 'login' | 'register' | 'forgot' | 'reset';

export const Auth: React.FC<AuthProps> = ({
  isRecoveryMode = false,
  onRecoveryComplete,
}) => {
  const [modo, setModo] = useState<ModoAuth>(isRecoveryMode ? 'reset' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mostrarPass, setMostrarPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mensajeError, setMensajeError] = useState<string | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  // Sincroniza modo recuperación si el usuario llega desde el enlace de su correo
  useEffect(() => {
    if (isRecoveryMode) {
      setModo('reset');
      setPassword('');
      setConfirmPassword('');
      setMensajeError(null);
      setMensajeExito(null);
    }
  }, [isRecoveryMode]);

  // Limpia siempre los campos al cambiar de vista o entrar al login
  const cambiarModo = (nuevoModo: ModoAuth) => {
    setModo(nuevoModo);
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setMostrarPass(false);
    setMensajeError(null);
    setMensajeExito(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMensajeError(null);
    setMensajeExito(null);

    try {
      if (modo === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setEmail('');
        setPassword('');
      } else if (modo === 'register') {
        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        setMensajeExito(
          'Cuenta creada. Si no ingresas automáticamente, revisa tu correo para confirmar o inicia sesión.'
        );
        setEmail('');
        setPassword('');
      } else if (modo === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: window.location.origin,
          }
        );
        if (error) throw error;
        setMensajeExito(
          'Te enviamos un enlace de recuperación a tu correo. Ábrelo desde este navegador para crear tu nueva contraseña.'
        );
        setEmail('');
      } else if (modo === 'reset') {
        if (password.length < 6) {
          throw new Error('La nueva contraseña debe tener al menos 6 caracteres.');
        }
        if (password !== confirmPassword) {
          throw new Error('Las contraseñas no coinciden.');
        }
        const { error } = await supabase.auth.updateUser({
          password,
        });
        if (error) throw error;

        setPassword('');
        setConfirmPassword('');
        setMensajeExito('¡Contraseña actualizada con éxito! Ya puedes ingresar.');
        if (onRecoveryComplete) {
          setTimeout(() => {
            onRecoveryComplete();
            cambiarModo('login');
          }, 1500);
        }
      }
    } catch (err: any) {
      const msg = err?.message || 'Ocurrió un error inesperado.';
      if (msg.includes('Invalid login credentials')) {
        setMensajeError('Correo o contraseña incorrectos.');
      } else {
        setMensajeError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const titulos: Record<ModoAuth, string> = {
    login: 'Iniciar Sesión',
    register: 'Crear Cuenta Nueva',
    forgot: 'Recuperar Contraseña',
    reset: 'Nueva Contraseña',
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
        {/* Cabecera */}
        <div className="bg-emerald-600 px-6 py-7 text-center text-white">
          <div className="w-12 h-12 bg-emerald-500/70 border border-emerald-300/40 rounded-xl flex items-center justify-center mx-auto mb-3">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Mis Créditos</h1>
          <p className="text-emerald-100 text-xs mt-1">
            Control de Radicaciones, Legalizaciones y Metas
          </p>
        </div>

        {/* Formulario con autocompletado desactivado */}
        <div className="p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900 text-center mb-5">
            {titulos[modo]}
          </h2>

          {mensajeError && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
              {mensajeError}
            </div>
          )}

          {mensajeExito && (
            <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{mensajeExito}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            autoComplete="off"
            className="space-y-4"
          >
            {/* Campos trampa ocultos para evitar que Edge/Chrome rellenen credenciales guardadas */}
            <input
              type="text"
              name="fake_user"
              autoComplete="username"
              className="hidden"
              tabIndex={-1}
              readOnly
            />
            <input
              type="password"
              name="fake_pass"
              autoComplete="current-password"
              className="hidden"
              tabIndex={-1}
              readOnly
            />

            {(modo === 'login' || modo === 'register' || modo === 'forgot') && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Correo Electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="email"
                    name="asesor_email_campo"
                    autoComplete="off"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="asesor@entidad.com"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white text-slate-900"
                  />
                </div>
              </div>
            )}

            {(modo === 'login' || modo === 'register' || modo === 'reset') && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    {modo === 'reset' ? 'Nueva Contraseña' : 'Contraseña'}
                  </label>
                  {modo === 'login' && (
                    <button
                      type="button"
                      onClick={() => cambiarModo('forgot')}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={mostrarPass ? 'text' : 'password'}
                    name="asesor_pass_campo"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setMostrarPass(!mostrarPass)}
                    tabIndex={-1}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {mostrarPass ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {modo === 'reset' && (
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Confirmar Nueva Contraseña
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type={mostrarPass ? 'text' : 'password'}
                    name="asesor_confirm_pass"
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite la nueva contraseña"
                    className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none bg-white text-slate-900"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-sm rounded-xl shadow-sm flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
            >
              <span>
                {loading
                  ? 'Procesando...'
                  : modo === 'login'
                  ? 'Ingresar al Panel'
                  : modo === 'register'
                  ? 'Crear mi Cuenta'
                  : modo === 'forgot'
                  ? 'Enviar Enlace de Recuperación'
                  : 'Guardar Nueva Contraseña'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Enlaces inferiores */}
          <div className="mt-5 text-center space-y-2">
            {modo === 'login' && (
              <button
                type="button"
                onClick={() => cambiarModo('register')}
                className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                ¿No tienes cuenta? Regístrate gratis
              </button>
            )}

            {(modo === 'register' || modo === 'forgot' || modo === 'reset') && (
              <button
                type="button"
                onClick={() => cambiarModo('login')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-emerald-700 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Volver a Iniciar Sesión
              </button>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-50 border-t border-slate-100 py-3 text-center text-xs text-slate-400">
          Diseñado y desarrollado por{' '}
          <strong className="font-semibold text-slate-600">Leandro</strong>
        </div>
      </div>
    </div>
  );
};