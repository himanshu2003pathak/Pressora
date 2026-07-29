'use client';

import React, { useState } from 'react';
import styles from '../page.module.css';
import { useAuth } from '../context/AuthContext';
import { signIn } from 'next-auth/react';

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
    <div className={styles.modalOverlay} onClick={closeAuthModal}>
      <div className={`glass-panel ${styles.modalContent}`} onClick={e => e.stopPropagation()}>
        <button className={styles.closeModalBtn} onClick={closeAuthModal}>
          <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"></path></svg>
        </button>
        
        <h2 className={styles.modalTitle}>Welcome Back</h2>
        <p className={styles.modalSubtitle}>Sign in to save your document history.</p>
        
        <div className={styles.authButtons}>
          <button 
            className="btn-secondary" 
            style={{ width: '100%', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
            onClick={() => signIn('google')}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
            Continue with Google
          </button>
          
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: '1.5rem', color: 'var(--text-secondary)' }}>
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color, rgba(255,255,255,0.1))' }}></div>
            <span style={{ padding: '0 10px', fontSize: '0.85rem' }}>OR</span>
            <div style={{ flex: 1, height: '1px', backgroundColor: 'var(--border-color, rgba(255,255,255,0.1))' }}></div>
          </div>

          <input 
            type="email" 
            placeholder="Email Address" 
            className="input-field" 
            style={{ marginBottom: '1rem', width: '100%' }} 
            value={email}
            onChange={e => setEmail(e.target.value)}
          />
          <input 
            type="password" 
            placeholder="Password" 
            className="input-field" 
            style={{ marginBottom: '1rem', width: '100%' }} 
            value={password}
            onChange={e => setPassword(e.target.value)}
          />
          
          {error && <p style={{ color: 'var(--accent-pink)', marginBottom: '1rem', fontSize: '0.85rem' }}>{error}</p>}
          
          <button className="btn-primary" onClick={handleLogin} disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
          
          <p style={{ marginTop: '1rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Demo mode: If your email doesn't exist, an account will be created automatically.
          </p>
        </div>
      </div>
    </div>
  );
}
