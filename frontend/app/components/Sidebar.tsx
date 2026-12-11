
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

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8080';

// Explicit document type
interface HistoryDocument {
  id: string;
  filename: string;
  originalSize: number;
  achievedSize: number;
}

// Safely convert API values into numbers
const toFiniteNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
};

export default function Sidebar() {
  const { openAuthModal } = useAuth();
  const { data: session } = useSession();

  const [documents, setDocuments] = useState<HistoryDocument[]>([]);

  // Fetch user's documents if logged in
  useEffect(() => {
    if (!session?.user) {
      setDocuments([]);
      return;
    }

    const controller = new AbortController();

    const fetchDocuments = async () => {
      try {
        const response = await fetch('/api/documents', {
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error('Failed to fetch documents');
        }

        const data: unknown = await response.json();

        if (
          typeof data !== 'object' ||
          data === null ||
          !('documents' in data) ||
          !Array.isArray(data.documents)
        ) {
          setDocuments([]);
          return;
        }

        const validDocuments: HistoryDocument[] = [];

        for (const item of data.documents) {
          if (typeof item !== 'object' || item === null) {
            continue;
          }

          const doc = item as Record<string, unknown>;

          const originalSize = toFiniteNumber(doc.originalSize);

          // Use achievedSize, falling back to compressedSize
          const achievedSize = toFiniteNumber(
            doc.achievedSize ?? doc.compressedSize
          );

          if (
            typeof doc.id !== 'string' ||
            originalSize === null ||
            achievedSize === null
          ) {
            continue;
          }

          validDocuments.push({
            id: doc.id,
            filename:
              typeof doc.filename === 'string'
                ? doc.filename
                : typeof doc.originalName === 'string'
                  ? doc.originalName
                  : 'Untitled document',
            originalSize,
            achievedSize
          });
        }

        setDocuments(validDocuments);

      } catch (error) {
        if (
          error instanceof Error &&
          error.name === 'AbortError'
        ) {
          return;
        }

        console.error('Error fetching documents:', error);
      }
    };

    fetchDocuments();

    return () => controller.abort();

  }, [session?.user]);

  // Convert bytes into readable format
  const formatBytes = (bytes: number) => {
    if (!Number.isFinite(bytes) || bytes <= 0) {
      return '0 Bytes';
    }

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];

    const i = Math.min(
      Math.floor(Math.log(bytes) / Math.log(k)),
      sizes.length - 1
    );

    return (
      parseFloat((bytes / Math.pow(k, i)).toFixed(2)) +
      ' ' +
      sizes[i]
    );
  };

  // Calculate total storage recovered
  const totalSavedBytes = documents.reduce(
    (acc, doc) =>
      acc + Math.max(0, doc.originalSize - doc.achievedSize),
    0
  );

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

          <h3 className={styles.sidebarTitle}>
            Storage Recovered
          </h3>
        </div>

        <div className={styles.statsValueContainer}>
          <span className={styles.statsMainNumber}>
            {savedValue || '0'}
          </span>

          <span className={styles.statsUnitLabel}>
            {savedUnit || 'Bytes'}
          </span>
        </div>

        <p className={styles.statsSubtext}>
          Across {documents.length}{' '}
          {documents.length === 1 ? 'document' : 'documents'} processed
        </p>
      </div>

      {/* Recent Compressions / User Document History */}
      <div className={styles.sidebarCard}>
        <div className={styles.sidebarCardHeader}>
          <div className={styles.sidebarHeaderIcon}>
            <Clock size={18} />
          </div>

          <h3 className={styles.sidebarTitle}>
            {session?.user
              ? 'Document History'
              : 'Recent Compressions'}
          </h3>
        </div>

        {session?.user ? (
          <ul className={styles.recentDocList}>
            {documents.length === 0 ? (
              <li className={styles.emptyHistoryState}>
                <p>No documents compressed yet.</p>

                <span className={styles.emptyHistoryHint}>
                  Your processed files will appear here.
                </span>
              </li>
            ) : (
              documents.map(doc => {
                const saved = Math.max(
                  0,
                  doc.originalSize - doc.achievedSize
                );

                return (
                  <li
                    key={doc.id}
                    className={styles.recentDocItem}
                  >
                    <div className={styles.recentDocIconBadge}>
                      <FileText size={16} />
                    </div>

                    <div className={styles.recentDocInfo}>
                      <div
                        className={styles.recentDocName}
                        title={doc.filename}
                      >
                        {doc.filename}
                      </div>

                      <div className={styles.recentDocMeta}>
                        Saved {formatBytes(saved)}
                      </div>
                    </div>

                    <a
                      href={`${BACKEND_URL}/api/documents/${encodeURIComponent(doc.id)}/download`}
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
              Sign in to retain compression history and download
              links across sessions.
            </p>

            <button
              className="btn-secondary"
              onClick={openAuthModal}
              style={{
                width: '100%',
                fontSize: '0.85rem',
                padding: '8px 12px'
              }}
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

          <h3 className={styles.sidebarTitle}>
            Smart Guidance
          </h3>
        </div>

        <div className={styles.tipCardContent}>
          <p className={styles.tipCardText}>
            <strong>Target Size vs Quality:</strong> Setting a strict
            target size uses binary search to retain the highest
            possible DPI that still passes your boundary.
          </p>
        </div>
      </div>

    </aside>
  );
}
