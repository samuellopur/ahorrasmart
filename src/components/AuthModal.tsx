/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Landmark, 
  Mail, 
  Lock, 
  ArrowRight, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  Sparkles 
} from 'lucide-react';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup 
} from 'firebase/auth';
import { 
  registerLocalAccount, 
  loginLocalAccount, 
  AuthSessionUser 
} from '../accountManager';
import { auth, googleProvider } from '../firebase';


interface AuthModalProps {
  key?: React.Key;
  onSuccess?: (user?: AuthSessionUser) => void;
}

export const AuthModal = ({ onSuccess }: AuthModalProps) => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const translateFirebaseError = (errCode: string): string => {
    switch (errCode) {
      case 'auth/invalid-email':
        return 'El correo electrónico no tiene un formato válido.';
      case 'auth/user-disabled':
        return 'Esta cuenta ha sido deshabilitada.';
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        return 'Correo o contraseña incorrectos.';
      case 'auth/email-already-in-use':
        return 'Ya existe una cuenta registrada con este correo.';
      case 'auth/weak-password':
        return 'La contraseña debe tener al menos 6 caracteres.';
      case 'auth/popup-closed-by-user':
        return 'Se cerró la ventana de inicio con Google antes de completar.';
      case 'auth/popup-blocked':
        return 'El navegador bloqueó la ventana emergente. Por favor permítela para continuar.';
      case 'auth/operation-not-allowed':
        return 'Operación no permitida.';
      default:
        return 'Ocurrió un error al autenticar. Por favor verifica tus datos e intenta de nuevo.';
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Por favor ingresa tu correo electrónico.');
      return;
    }

    if (!password) {
      setError('Por favor ingresa tu contraseña.');
      return;
    }

    if (isRegister) {
      if (password.length < 6) {
        setError('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Las contraseñas no coinciden.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isRegister) {
        try {
          const res = await createUserWithEmailAndPassword(auth, cleanEmail, password);
          onSuccess?.({ uid: res.user.uid, email: cleanEmail });
        } catch (fbErr: any) {
          if (
            fbErr.code === 'auth/operation-not-allowed' || 
            fbErr.code === 'auth/admin-restricted-operation' ||
            fbErr.code === 'auth/configuration-not-found'
          ) {
            const localUser = registerLocalAccount(cleanEmail, password);
            onSuccess?.(localUser);
          } else {
            throw fbErr;
          }
        }
      } else {
        try {
          const res = await signInWithEmailAndPassword(auth, cleanEmail, password);
          onSuccess?.({ uid: res.user.uid, email: cleanEmail });
        } catch (fbErr: any) {
          if (
            fbErr.code === 'auth/operation-not-allowed' || 
            fbErr.code === 'auth/user-not-found' || 
            fbErr.code === 'auth/invalid-credential' ||
            fbErr.code === 'auth/configuration-not-found'
          ) {
            try {
              const localUser = loginLocalAccount(cleanEmail, password);
              onSuccess?.(localUser);
            } catch (localErr: any) {
              throw fbErr;
            }
          } else {
            throw fbErr;
          }
        }
      }
    } catch (err: any) {
      console.error('Auth error:', err);
      setError(translateFirebaseError(err.code || err.message || ''));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await signInWithPopup(auth, googleProvider);
      onSuccess?.({
        uid: res.user.uid,
        email: res.user.email || '',
        displayName: res.user.displayName || undefined,
        photoURL: res.user.photoURL || undefined,
      });
    } catch (err: any) {
      console.error('Google Auth error:', err);
      if (err.code !== 'auth/popup-closed-by-user') {
        setError(translateFirebaseError(err.code || ''));
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/70 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden my-8 transition-colors"
      >
        {/* Brand Banner */}
        <div className="p-8 pb-6 bg-slate-900 dark:bg-slate-950 text-white text-center relative overflow-hidden transition-colors border-b border-slate-800">
          <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-white/10 shadow-lg">
            <Landmark size={28} className="text-[#10b981]" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-white">
            Ahorra<span className="text-[#10b981]">Smart</span>
          </h2>
          <p className="text-xs text-slate-400 font-medium mt-1">
            {isRegister ? 'Crea tu cuenta personal y controla tus gastos' : 'Bienvenido de nuevo a tu panel de finanzas'}
          </p>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8 space-y-6">
          {/* Google Quick Sign-in Button */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full py-3.5 px-4 bg-white hover:bg-gray-50 dark:bg-slate-800 dark:hover:bg-slate-700/80 text-slate-700 dark:text-white rounded-2xl font-bold text-sm border border-gray-200 dark:border-slate-700 transition-all flex items-center justify-center gap-3 shadow-xs active:scale-[0.98] cursor-pointer disabled:opacity-50"
          >
            {/* Google "G" icon */}
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Entrar rápido con Google</span>
          </button>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-gray-200 dark:border-slate-800" />
            <span className="absolute px-3 bg-white dark:bg-slate-900 text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-slate-500">
              o con tu correo
            </span>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 p-1 bg-gray-100 dark:bg-slate-800/80 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setIsRegister(false);
                setError(null);
              }}
              className={`py-2 text-xs font-bold rounded-xl transition-all ${
                !isRegister 
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' 
                  : 'text-gray-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegister(true);
                setError(null);
              }}
              className={`py-2 text-xs font-bold rounded-xl transition-all ${
                isRegister 
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' 
                  : 'text-gray-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Crear Cuenta
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-2xl flex items-center gap-2.5 text-red-600 dark:text-red-400 text-xs font-semibold"
            >
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Form */}
          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div>
              <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest block mb-1.5">
                Correo Electrónico
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500">
                  <Mail size={16} />
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="tu@correo.com"
                  className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 focus:border-[#10b981] dark:focus:border-[#10b981] focus:bg-white dark:focus:bg-slate-900 text-sm font-medium text-slate-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none transition-all"
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest block mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500">
                  <Lock size={16} />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? 'Mínimo 6 caracteres' : '••••••••'}
                  className="w-full pl-11 pr-11 py-3 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 focus:border-[#10b981] dark:focus:border-[#10b981] focus:bg-white dark:focus:bg-slate-900 text-sm font-medium text-slate-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-slate-300"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest block mb-1.5">
                  Confirmar Contraseña
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500">
                    <Lock size={16} />
                  </span>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repite tu contraseña"
                    className="w-full pl-11 pr-4 py-3 bg-gray-50 dark:bg-slate-800 rounded-2xl border border-gray-200 dark:border-slate-700 focus:border-[#10b981] dark:focus:border-[#10b981] focus:bg-white dark:focus:bg-slate-900 text-sm font-medium text-slate-900 dark:text-white placeholder-gray-400 dark:placeholder-slate-500 focus:outline-none transition-all"
                    required
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#10b981] hover:bg-[#0d9488] text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-200/50 dark:shadow-none transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>{isRegister ? 'Crear mi cuenta' : 'Ingresar a mi cuenta'}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Privacy Note */}
          <p className="text-[11px] text-center text-gray-400 dark:text-slate-500">
            Cada cuenta mantiene sus registros y presupuesto completamente aislados y seguros.
          </p>
        </div>
      </motion.div>
    </div>
  );
};
