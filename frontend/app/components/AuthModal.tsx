'use client';

import React, { useState } from 'react';
import styles from '../page.module.css';
import { useAuth } from '../context/AuthContext';
import { signIn } from 'next-auth/react';
import { X, AlertCircle } from 'lucide-react';

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isAuthModalOpen) return null;

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter both email and password');
      return;
    }
    setLoading(true);
    setError('');

    const res = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    if (res?.error) {
      setError('Invalid email or password');
    } else {
      closeAuthModal();
    }
    setLoading(false);
  };

  return (
    <div className={styles.modalOverlay} onClick={closeAuthModal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className={styles.modalContent} onClick={e => e.stopPropagation()}>
        <button 
          className={styles.closeModalBtn} 
          onClick={closeAuthModal}
          aria-label="Close authentication modal"
          type="button"
        >
          <X size={20} />
        </button>
        
        <div className={styles.modalHeader}>
          <h2 id="modal-title" className={styles.modalTitle}>Sign in to Pressora</h2>
          <p className={styles.modalSubtitle}>
            Save your documents, track compression history, and sync across devices.
          </p>
        </div>
        
        <div className={styles.authButtons}>
          <button 
            type="button"
            className={styles.socialBtn} 
            onClick={() => signIn('google')}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            <span>Continue with Google</span>
          </button>
          
          <div className={styles.divider}>
            <span>or sign in with email</span>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); handleLogin(); }} className={styles.authForm}>
            <div className={styles.formGroup}>
              <label htmlFor="auth-email" className={styles.formLabel}>Email address</label>
              <input 
                id="auth-email"
                type="email" 
                placeholder="name@example.com" 
                className="input-field" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="auth-password" className={styles.formLabel}>Password</label>
              <input 
                id="auth-password"
                type="password" 
                placeholder="••••••••" 
                className="input-field" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
            </div>
            
            {error && (
              <div className={styles.authErrorAlert}>
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}
            
            <button 
              type="submit"
              className="btn-primary" 
              disabled={loading} 
              style={{ width: '100%', marginTop: '0.5rem' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
          
          <p className={styles.modalFooterNote}>
            New user? An account is created automatically on your first sign in.
          </p>
        </div>
      </div>
    </div>
  );
}
