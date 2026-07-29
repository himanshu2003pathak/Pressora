'use client';

import React from 'react';
import styles from '../page.module.css';
import { useAuth } from '../context/AuthContext';
import { useSession, signOut } from 'next-auth/react';

export default function Header() {
  const { openAuthModal } = useAuth();
  const { data: session } = useSession();

  return (
    <header className={styles.header}>
      <div className={styles.headerContainer}>
        <div className={styles.logo}>
          <svg width="24" height="24" fill="none" stroke="url(#cyan-pink-grad)" viewBox="0 0 24 24" style={{ marginRight: '0.5rem' }}>
            <defs>
              <linearGradient id="cyan-pink-grad" x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#06b6d4" />
                <stop offset="1" stopColor="#ec4899" />
              </linearGradient>
            </defs>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
          </svg>
          <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Pressora</span>
        </div>
        
        <div className={styles.authNav}>
          {session?.user ? (
            <div className={styles.userProfile}>
              <div className={styles.avatar}>{session.user.name?.charAt(0).toUpperCase()}</div>
              <div className={styles.userDetails}>
                <span className={styles.userName}>{session.user.name}</span>
              </div>
              <button className={styles.logoutBtn} onClick={() => signOut()}>Sign Out</button>
            </div>
          ) : (
            <button className="btn-primary" onClick={openAuthModal} style={{ padding: '8px 20px', fontSize: '0.95rem' }}>
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
