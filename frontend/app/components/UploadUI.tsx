'use client';

import React, { useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import styles from '../page.module.css';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8080';

type Mode = 'target_size' | 'target_quality' | 'manual';

export default function UploadUI() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [mode, setMode] = useState<Mode>('target_size');
  const [targetSize, setTargetSize] = useState('2');
  const [sizeUnit, setSizeUnit] = useState('MB');
  
  const { data: session } = useSession();
  
  // Manual settings
  const [targetDpi, setTargetDpi] = useState('150');
  const [jpegQuality, setJpegQuality] = useState('75');
  const [subsetFonts, setSubsetFonts] = useState(true);
  const [stripMetadata, setStripMetadata] = useState(true);

  const [isCompressing, setIsCompressing] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobStatusText, setJobStatusText] = useState('');
  
  const [result, setResult] = useState<{ 
    achievedSize: number; 
    originalSize: number; 
    fileBase64: string; 
    iterations: number;
    metTarget?: boolean;
    message?: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) {
        setFile(droppedFile);
        setResult(null);
      }
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setResult(null);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const pollJobStatus = async (jobId: string) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/compress/${jobId}/status`);
      const data = await res.json();

      if (data.error) {
        alert(data.error);
        setIsCompressing(false);
        return;
      }

      if (data.status === 'COMPLETED') {
        setResult({
          originalSize: data.originalSize,
          achievedSize: data.achievedSize,
          fileBase64: data.fileBase64,
          iterations: data.iterations || 1,
          metTarget: data.metTarget,
          message: data.message
        });
        setIsCompressing(false);
        setJobProgress(100);
      } else if (data.status === 'FAILED') {
        alert(data.error || 'Job failed');
        setIsCompressing(false);
      } else {
        setJobProgress(data.progress || 0);
        setJobStatusText(`Processing (Iteration ${data.iterations || 1})...`);
        setTimeout(() => pollJobStatus(jobId), 500); // poll every 500ms
      }
    } catch (e) {
      console.error(e);
      alert('Error polling job status');
      setIsCompressing(false);
    }
  };

  const handleCompress = async () => {
    if (!file) return;

    setIsCompressing(true);
    setJobProgress(0);
    setJobStatusText('Starting job...');
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('mode', mode);
    
    if (session?.user?.email) {
      formData.append('userEmail', session.user.email);
    }
    
    if (mode === 'target_size') {
      const multiplier = sizeUnit === 'MB' ? 1024 * 1024 : 1024;
      formData.append('targetValue', (parseFloat(targetSize) * multiplier).toString());
    } else if (mode === 'target_quality') {
      formData.append('targetValue', targetDpi);
    } else {
      formData.append('dpi', targetDpi);
      formData.append('jpegQuality', jpegQuality);
      formData.append('subsetFonts', subsetFonts.toString());
      formData.append('stripMetadata', stripMetadata.toString());
    }

    try {
      const res = await fetch(`${BACKEND_URL}/api/compress`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      
      if (data.success && data.jobId) {
        pollJobStatus(data.jobId);
      } else {
        alert(data.error || 'Failed to start compression');
        setIsCompressing(false);
      }
    } catch (error) {
      console.error(error);
      alert('An error occurred starting compression');
      setIsCompressing(false);
    }
  };

  if (result) {
    return (
      <div className={`glass-panel ${styles.resultPanel}`}>
        {result.metTarget === false ? (
          <div className={styles.warningIcon} style={{ background: 'var(--accent-pink)', borderRadius: '50%', width: '48px', height: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', color: 'white' }}>
            <svg fill="none" stroke="currentColor" width="24" height="24" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
          </div>
        ) : (
          <div className={styles.successIcon}>
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          </div>
        )}
        
        <h2>{result.metTarget === false ? 'Closest Match Reached' : 'Compression Complete!'}</h2>
        
        {result.metTarget === false && result.message && (
          <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '1.5rem', fontSize: '0.9rem', maxWidth: '400px', margin: '0 auto 1.5rem' }}>
            {result.message}
          </p>
        )}
        
        <div className={styles.statsGrid} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{formatBytes(result.originalSize)}</div>
            <div className={styles.statLabel}>Original Size</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{formatBytes(result.achievedSize)}</div>
            <div className={styles.statLabel}>New Size</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{result.iterations}</div>
            <div className={styles.statLabel}>Iterations</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center' }}>
          <a className="btn-primary" href={result.fileBase64} download={`compressed_${file?.name || 'document'}`} style={{ display: 'inline-block', color: 'white', textDecoration: 'none' }}>
            Download File
          </a>
          <button className="btn-secondary" onClick={() => { setFile(null); setResult(null); }}>
            Compress Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-panel">
      {!file ? (
        <div 
          className={`${styles.uploadArea} ${isDragging ? styles.active : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png"
            style={{ display: 'none' }}
          />
          <svg className={styles.uploadIcon} fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
          <div className={styles.uploadText}>Click or drag to upload a document</div>
          <div className={styles.uploadSubtext}>Maximum file size: 50MB</div>
        </div>
      ) : (
        <div className={styles.configPanel}>
          <div className={styles.fileCard}>
            <div className={styles.fileInfo}>
              <svg className={styles.fileIcon} width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
              <div>
                <div className={styles.fileName}>{file.name}</div>
                <div className={styles.fileSize}>{formatBytes(file.size)}</div>
              </div>
            </div>
            <button className={styles.removeBtn} onClick={() => setFile(null)}>
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>

          <div className={styles.tabs}>
            <button className={`${styles.tab} ${mode === 'target_size' ? styles.active : ''}`} onClick={() => setMode('target_size')}>Target Size</button>
            <button className={`${styles.tab} ${mode === 'target_quality' ? styles.active : ''}`} onClick={() => setMode('target_quality')}>Target Quality</button>
            <button className={`${styles.tab} ${mode === 'manual' ? styles.active : ''}`} onClick={() => setMode('manual')}>Manual</button>
          </div>

          {mode === 'target_size' && (
            <div className={styles.configSection}>
              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>Maximum Output Size</label>
                <div className="flex-center" style={{ gap: '1rem' }}>
                  <input type="number" className="input-field" value={targetSize} onChange={e => setTargetSize(e.target.value)} min="0.1" step="0.1" />
                  <select className="input-field" style={{ width: '100px' }} value={sizeUnit} onChange={e => setSizeUnit(e.target.value)}>
                    <option value="MB">MB</option>
                    <option value="KB">KB</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {mode === 'target_quality' && (
            <div className={styles.configSection}>
              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>
                  <span>Minimum Image Quality (DPI)</span>
                  <span className={styles.settingValue}>{targetDpi} DPI</span>
                </label>
                <input type="range" min="72" max="300" value={targetDpi} onChange={e => setTargetDpi(e.target.value)} />
              </div>
            </div>
          )}

          {mode === 'manual' && (
            <div className={styles.configSection}>
              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>
                  <span>Image DPI</span>
                  <span className={styles.settingValue}>{targetDpi} DPI</span>
                </label>
                <input type="range" min="72" max="300" value={targetDpi} onChange={e => setTargetDpi(e.target.value)} />
              </div>
              
              <div className={styles.settingGroup}>
                <label className={styles.settingLabel}>
                  <span>JPEG Quality</span>
                  <span className={styles.settingValue}>{jpegQuality}%</span>
                </label>
                <input type="range" min="10" max="100" value={jpegQuality} onChange={e => setJpegQuality(e.target.value)} />
              </div>

              <div className={styles.settingGroup} style={{ flexDirection: 'row', gap: '2rem', marginTop: '1rem' }}>
                {file?.type === 'application/pdf' && (
                  <label className={styles.toggle}>
                    <input type="checkbox" className={styles.toggleInput} checked={subsetFonts} onChange={e => setSubsetFonts(e.target.checked)} />
                    Subset Fonts
                  </label>
                )}
                <label className={styles.toggle}>
                  <input type="checkbox" className={styles.toggleInput} checked={stripMetadata} onChange={e => setStripMetadata(e.target.checked)} />
                  Strip Metadata
                </label>
              </div>
            </div>
          )}

          <div className={styles.actionArea}>
            {isCompressing ? (
              <div style={{ width: '100%', textAlign: 'center' }}>
                <div style={{ marginBottom: '0.5rem', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  {jobStatusText}
                </div>
                <div style={{ 
                  width: '100%', 
                  height: '8px', 
                  backgroundColor: 'rgba(255,255,255,0.1)', 
                  borderRadius: '4px',
                  overflow: 'hidden'
                }}>
                  <div style={{ 
                    width: `${jobProgress}%`, 
                    height: '100%', 
                    background: 'linear-gradient(to right, #06b6d4, #ec4899)',
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>
            ) : (
              <button className="btn-primary" onClick={handleCompress} style={{ width: '100%' }}>
                Compress Document
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
