'use client';

import React, { useEffect, useState } from 'react';
import styles from '../page.module.css';
import { useAuth } from '../context/AuthContext';
import { useSession } from 'next-auth/react';
import { 
  FileText, 
  Download, 
  HardDrive, 
  Lightbulb, 
  Clock
} from 'lucide-react';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8080';

interface HistoryDocument {
  id: string;
  originalName: string;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  downloadUrl?: string;
  createdAt: string;
  [key: string]: unknown;
}

export default function Sidebar() {
  const { openAuthModal } = useAuth();
  const { data: session } = useSession();
  const [documents, setDocuments] = useState<HistoryDocument[]>([]);

  // Fetch user's documents if logged in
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

  const totalSavedBytes = documents.reduce((acc, doc) => acc + Math.max(0, doc.originalSize - doc.achievedSize), 0);
  const totalSaved = formatBytes(totalSavedBytes);
  const [savedValue, savedUnit] = totalSaved.split(' ');

  return (
    <aside className={styles.sidebar}>
      {/* Total Space Saved Card */}
      <div className={styles.sidebarCard}>
        <div className={styles.sidebarCardHeader}>
          <div className={styles.sidebarHeaderIcon}>
            <HardDrive size={18} />
          </div>
          <h3 className={styles.sidebarTitle}>Storage Recovered</h3>
        </div>

        <div className={styles.statsValueContainer}>
          <span className={styles.statsMainNumber}>{savedValue || '0'}</span>
          <span className={styles.statsUnitLabel}>{savedUnit || 'MB'}</span>
        </div>
        <p className={styles.statsSubtext}>
          Across {documents.length} {documents.length === 1 ? 'document' : 'documents'} processed
        </p>
      </div>

      {/* Recent Compressions / User Document History */}
      <div className={styles.sidebarCard}>
        <div className={styles.sidebarCardHeader}>
          <div className={styles.sidebarHeaderIcon}>
            <Clock size={18} />
          </div>
          <h3 className={styles.sidebarTitle}>
            {session?.user ? 'Document History' : 'Recent Compressions'}
          </h3>
        </div>

        {session?.user ? (
          <ul className={styles.recentDocList}>
            {documents.length === 0 ? (
              <li className={styles.emptyHistoryState}>
                <p>No documents compressed yet.</p>
                <span className={styles.emptyHistoryHint}>Your processed files will appear here.</span>
              </li>
            ) : (
              documents.map(doc => {
                const saved = Math.max(0, doc.originalSize - doc.achievedSize);
                return (
                  <li key={doc.id} className={styles.recentDocItem}>
                    <div className={styles.recentDocIconBadge}>
                      <FileText size={16} />
                    </div>
                    <div className={styles.recentDocInfo}>
                      <div className={styles.recentDocName} title={doc.filename}>
                        {doc.filename}
                      </div>
                      <div className={styles.recentDocMeta}>
                        Saved {formatBytes(saved)}
                      </div>
                    </div>
                    <a 
                      href={`${BACKEND_URL}/api/documents/${doc.id}/download`} 
                      className={styles.sidebarDownloadBtn} 
                      title="Download file" 
                      download
                    >
                      <Download size={15} />
                    </a>
                  </li>
                );
              })
            )}
          </ul>
        ) : (
          <div className={styles.unauthHistoryCard}>
            <p className={styles.unauthText}>
              Sign in to retain compression history and download links across sessions.
            </p>
            <button 
              className="btn-secondary" 
              onClick={openAuthModal}
              style={{ width: '100%', fontSize: '0.85rem', padding: '8px 12px' }}
              type="button"
            >
              <span>Sign In to Sync History</span>
            </button>
          </div>
        )}
      </div>

      {/* Productivity & Best Practice Tip */}
      <div className={styles.sidebarCard}>
        <div className={styles.sidebarCardHeader}>
          <div className={styles.sidebarHeaderIcon}>
            <Lightbulb size={18} />
          </div>
          <h3 className={styles.sidebarTitle}>Smart Guidance</h3>
        </div>
        <div className={styles.tipCardContent}>
          <p className={styles.tipCardText}>
            <strong>Target Size vs Quality:</strong> Setting a strict target size uses binary search to retain the highest possible DPI that still passes your boundary.
          </p>
        </div>
      </div>
    </aside>
  );
}
