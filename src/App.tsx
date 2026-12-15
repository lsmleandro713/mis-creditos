import { useEffect, useState, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { ShieldAlert, LogOut, RefreshCw } from 'lucide-react';

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [autorizado, setAutorizado] = useState<boolean | null>(null);
  const [esAdmin, setEsAdmin] = useState(false);

  const verificarPerfil = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('perfiles_usuarios')
      .select('autorizado, es_admin')
      .eq('id', userId)
      .single();

    if (!error && data) {
      setAutorizado(data.autorizado);
      setEsAdmin(data.es_admin);
    } else {
      setAutorizado(false);
      setEsAdmin(false);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session?.user) {
        verificarPerfil(session.user.id);
      } else {
        setLoading(false);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
      setSession(session);
      if (session?.user) {
        setLoading(true);
        verificarPerfil(session.user.id);
      } else {
        setAutorizado(null);
        setEsAdmin(false);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, [verificarPerfil]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white text-sm">
        Verificando permisos de acceso...
      </div>
    );
  }

  if (!session || isRecoveryMode) {
    return (
      <Auth
        isRecoveryMode={isRecoveryMode}
        onRecoveryComplete={() => setIsRecoveryMode(false)}
      />
    );
  }

  if (!autorizado) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-6 sm:p-8 text-center">
          <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Acceso Pendiente de Aprobación
          </h2>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">
            Tu cuenta (<strong>{session.user.email}</strong>) fue registrada, pero
            requiere autorización del administrador para ingresar al sistema.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              onClick={() => {
                setLoading(true);
                verificarPerfil(session.user.id);
              }}
              className="flex-1 py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Verificar de nuevo
            </button>
            <button
              onClick={() => supabase.auth.signOut()}
              className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Salir
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <Dashboard
      userEmail={session.user.email || 'Asesor'}
      userId={session.user.id}
      isAdmin={esAdmin}
    />
  );
}

export default App;