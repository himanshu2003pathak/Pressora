'use client';

import React, { useEffect, useState } from 'react';
import styles from '../page.module.css';
import { useAuth } from '../context/AuthContext';
import { useSession } from 'next-auth/react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8080';

export default function Sidebar() {
  const { openAuthModal } = useAuth();
  const { data: session } = useSession();
  const [documents, setDocuments] = useState<any[]>([]);

  // Simple poll/fetch for documents
  useEffect(() => {
    if (session?.user) {
      fetch('/api/documents')
        .then(res => res.json())
        .then(data => {
          if (data.documents) {
            setDocuments(data.documents);
          }
        })
        .catch(console.error);
    }
  }, [session]);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const totalSavedBytes = documents.reduce((acc, doc) => acc + (doc.originalSize - doc.achievedSize), 0);
  const totalSaved = formatBytes(totalSavedBytes);
  const [savedValue, savedUnit] = totalSaved.split(' ');

  return (
    <aside className={styles.sidebar}>
      <div className={`glass-panel ${styles.sidebarWidget}`}>
        <h3 className={styles.widgetTitle}>{session?.user ? 'My Documents' : 'Recent Compressions'}</h3>
        {session?.user ? (
          <ul className={styles.recentList}>
            {documents.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', textAlign: 'center' }}>No documents yet.</p>
            ) : documents.map(doc => (
              <li key={doc.id} className={styles.recentItem}>
                <div className={styles.recentIcon}>{doc.mimeType?.includes('pdf') ? '📄' : '🖼️'}</div>
                <div className={styles.recentInfo}>
                  <div className={styles.recentName}>{doc.filename}</div>
                  <div className={styles.recentMeta}>Saved {formatBytes(doc.originalSize - doc.achievedSize)}</div>
                </div>
                <a href={`${BACKEND_URL}/api/documents/${doc.id}/download`} className={styles.downloadBtn} title="Download" download>
                  <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <div style={{ textAlign: 'center', padding: '1rem 0' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
              Sign in to save your compression history across devices.
            </p>
            <button className="btn-secondary" onClick={openAuthModal} style={{ width: '100%', padding: '8px' }}>
              Sign In
            </button>
          </div>
        )}
      </div>

      <div className={`glass-panel ${styles.sidebarWidget}`}>
        <h3 className={styles.widgetTitle}>Total Space Saved</h3>
        <div className={styles.statsDisplay}>
          <span className={styles.statsBig}>{savedValue || '0'}</span>
          <span className={styles.statsUnit}>{savedUnit || 'MB'}</span>
        </div>
        <p className={styles.statsSub}>Across {documents.length} files</p>
      </div>

      <div className={`glass-panel ${styles.sidebarWidget}`}>
        <h3 className={styles.widgetTitle}>Smart Tips</h3>
        <div className={styles.tipCard}>
          <p><strong>Images:</strong> Setting JPEG quality to ~75% usually cuts file size by half with no visible difference.</p>
        </div>
      </div>
    </aside>
  );
}
