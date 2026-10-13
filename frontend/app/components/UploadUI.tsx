'use client';

import React, { useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import styles from '../page.module.css';
import { 
  UploadCloud, 
  FileText, 
  X, 
  Download, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Eye,
  EyeOff,
  Zap
} from 'lucide-react';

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
  const [showPreview, setShowPreview] = useState(false);
  
  const [result, setResult] = useState<{ 
    achievedSize: number; 
    originalSize: number; 
    fileBase64: string; 
    downloadUrl?: string;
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
          downloadUrl: data.downloadUrl,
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

  const handleCompress = async (options?: { forceAggressive?: boolean }) => {
    if (!file) return;

    setIsCompressing(true);
    setJobProgress(0);
    setJobStatusText(options?.forceAggressive ? 'Re-optimizing with aggressive compression...' : 'Starting compression job...');
    setShowPreview(false);
    setResult(null);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('mode', mode);
    
    if (options?.forceAggressive) {
      formData.append('forceAggressive', 'true');
    }
    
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

  // Results State
  if (result) {
    const savedBytes = Math.max(0, result.originalSize - result.achievedSize);
    const savedPercentage = result.originalSize > 0 
      ? Math.round((savedBytes / result.originalSize) * 100) 
      : 0;
    const downloadHref = result.downloadUrl 
      ? `${BACKEND_URL}${result.downloadUrl}` 
      : result.fileBase64;
    const previewHref = result.downloadUrl 
      ? `${BACKEND_URL}${result.downloadUrl}?preview=true` 
      : result.fileBase64;

    return (
      <div className={`${styles.cardPanel} ${styles.resultPanel}`} id="results">
        <div className={styles.resultHeader}>
          {result.metTarget === false ? (
            <div className={styles.warningBadge}>
              <AlertCircle size={20} />
              <span>Closest Feasible Match</span>
            </div>
          ) : (
            <div className={styles.successBadge}>
              <CheckCircle2 size={20} />
              <span>Compression Complete</span>
            </div>
          )}

          <h2 className={styles.resultTitle}>
            {result.metTarget === false 
              ? 'Target Boundary Reached' 
              : 'Your PDF is Ready to Download'}
          </h2>

          <p className={styles.resultSubtitle}>
            {result.metTarget === false && result.message ? (
              result.message
            ) : (
              `Optimized in ${result.iterations} ${result.iterations === 1 ? 'pass' : 'passes'} without sacrificing readability.`
            )}
          </p>
        </div>

        {/* Target not met fallback banner with aggressive override */}
        {result.metTarget === false && (
          <div className={styles.relaxBanner}>
            <div className={styles.relaxBannerText}>
              <strong>Need to force the file under your limit?</strong>
              <p>Allow aggressive downsampling beyond standard readable DPI floors to squeeze the file down to your target.</p>
            </div>
            <button 
              type="button"
              className="btn-primary" 
              onClick={() => handleCompress({ forceAggressive: true })}
              style={{ padding: '8px 16px', fontSize: '0.875rem', backgroundColor: '#92400E' }}
            >
              <Zap size={15} />
              <span>Compress Further Anyway</span>
            </button>
          </div>
        )}

        {/* Compression Statistics */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <span className={styles.statLabel}>Original Size</span>
            <div className={styles.statValue}>{formatBytes(result.originalSize)}</div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statLabel}>Compressed Size</span>
            <div className={`${styles.statValue} ${styles.statValueHighlight}`}>
              {formatBytes(result.achievedSize)}
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statLabel}>Space Saved</span>
            <div className={styles.statValue}>
              {formatBytes(savedBytes)}
              <span className={styles.savedPill}>-{savedPercentage}%</span>
            </div>
          </div>

          <div className={styles.statCard}>
            <span className={styles.statLabel}>Iterations</span>
            <div className={styles.statValue}>{result.iterations}</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className={styles.resultActions}>
          <a 
            className="btn-primary" 
            href={downloadHref} 
            download={`compressed_${file?.name || 'document.pdf'}`}
            style={{ textDecoration: 'none' }}
          >
            <Download size={18} />
            <span>Download Compressed PDF</span>
          </a>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowPreview(!showPreview)}
            aria-expanded={showPreview}
          >
            {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
            <span>{showPreview ? 'Hide Preview' : 'Preview Document'}</span>
          </button>

          <button 
            className="btn-secondary" 
            onClick={() => { setFile(null); setResult(null); setShowPreview(false); }}
            type="button"
          >
            <RefreshCw size={17} />
            <span>Compress Another File</span>
          </button>
        </div>

        {/* Document Quality Preview Frame */}
        {showPreview && (
          <div className={styles.previewContainer}>
            <div className={styles.previewHeader}>
              <span className={styles.previewTitle}>Visual Quality Check</span>
              <span className={styles.previewHint}>Inspect document pages and resolution directly before saving</span>
            </div>
            <div className={styles.previewFrameWrapper}>
              <iframe
                src={previewHref}
                className={styles.previewFrame}
                title="Compressed Document Preview"
              />
            </div>
          </div>
        )}
      </div>
    );
  }

  // Upload & Configuration State
  return (
    <div className={styles.cardPanel}>
      {!file ? (
        <div 
          className={`${styles.uploadArea} ${isDragging ? styles.uploadAreaActive : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              fileInputRef.current?.click();
            }
          }}
          aria-label="Upload PDF by clicking or dropping file here"
        >
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileSelect} 
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.jpg,.jpeg,.png"
            style={{ display: 'none' }}
            id="file-upload-input"
          />

          <div className={styles.uploadIconContainer}>
            <UploadCloud size={32} className={styles.uploadIcon} />
          </div>

          <div className={styles.uploadTextContainer}>
            <h3 className={styles.uploadTitle}>Choose a PDF or drag and drop</h3>
            <p className={styles.uploadDescription}>
              Standard PDFs up to 50 MB supported. Optimization runs in seconds.
            </p>
          </div>

          <div className={styles.uploadButtonGroup}>
            <button 
              type="button" 
              className="btn-secondary"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              Choose PDF
            </button>
          </div>
        </div>
      ) : (
        <div className={styles.configContainer}>
          {/* Selected File Card */}
          <div className={styles.selectedFileCard}>
            <div className={styles.selectedFileInfo}>
              <div className={styles.fileIconBadge}>
                <FileText size={20} />
              </div>
              <div className={styles.fileDetails}>
                <span className={styles.selectedFileName} title={file.name}>{file.name}</span>
                <span className={styles.selectedFileSize}>{formatBytes(file.size)}</span>
              </div>
            </div>

            <button 
              className={styles.removeFileBtn} 
              onClick={() => setFile(null)}
              aria-label="Remove selected file"
              type="button"
              title="Remove file"
            >
              <X size={18} />
            </button>
          </div>

          {/* Mode Tabs */}
          <div className={styles.modeTabs} role="tablist" aria-label="Compression Modes">
            <button 
              className={`${styles.modeTab} ${mode === 'target_size' ? styles.modeTabActive : ''}`} 
              onClick={() => setMode('target_size')}
              type="button"
              role="tab"
              aria-selected={mode === 'target_size'}
            >
              Target Size
            </button>
            <button 
              className={`${styles.modeTab} ${mode === 'target_quality' ? styles.modeTabActive : ''}`} 
              onClick={() => setMode('target_quality')}
              type="button"
              role="tab"
              aria-selected={mode === 'target_quality'}
            >
              Target Quality
            </button>
            <button 
              className={`${styles.modeTab} ${mode === 'manual' ? styles.modeTabActive : ''}`} 
              onClick={() => setMode('manual')}
              type="button"
              role="tab"
              aria-selected={mode === 'manual'}
            >
              Manual Settings
            </button>
          </div>

          {/* Target Size Settings */}
          {mode === 'target_size' && (
            <div className={styles.settingsSection}>
              <div className={styles.settingField}>
                <div className={styles.settingLabelRow}>
                  <label htmlFor="target-size-input" className={styles.fieldLabel}>
                    Maximum Desired File Size
                  </label>
                  <span className={styles.fieldHint}>
                    Target output floor
                  </span>
                </div>

                <div className={styles.sizeInputGroup}>
                  <input 
                    id="target-size-input"
                    type="number" 
                    className="input-field" 
                    value={targetSize} 
                    onChange={e => setTargetSize(e.target.value)} 
                    min="0.1" 
                    step="0.1"
                    placeholder="2.0"
                    style={{ flex: 1 }}
                  />
                  <select 
                    className="input-field" 
                    style={{ width: '100px' }} 
                    value={sizeUnit} 
                    onChange={e => setSizeUnit(e.target.value)}
                    aria-label="File size unit"
                  >
                    <option value="MB">MB</option>
                    <option value="KB">KB</option>
                  </select>
                </div>

                <p className={styles.fieldExplanation}>
                  Pressora will run iterative binary-search passes on the server to converge to the smallest compression necessary to hit your target.
                </p>
              </div>
            </div>
          )}

          {/* Target Quality Settings */}
          {mode === 'target_quality' && (
            <div className={styles.settingsSection}>
              <div className={styles.settingField}>
                <div className={styles.settingLabelRow}>
                  <label htmlFor="dpi-slider" className={styles.fieldLabel}>
                    Minimum Image Quality (DPI)
                  </label>
                  <span className={styles.fieldValueBadge}>{targetDpi} DPI</span>
                </div>

                <input 
                  id="dpi-slider"
                  type="range" 
                  min="72" 
                  max="300" 
                  value={targetDpi} 
                  onChange={e => setTargetDpi(e.target.value)} 
                  className={styles.rangeSlider}
                />

                <div className={styles.sliderLabels}>
                  <span>72 DPI (Web)</span>
                  <span>150 DPI (Balanced)</span>
                  <span>300 DPI (Print)</span>
                </div>
              </div>
            </div>
          )}

          {/* Manual Settings */}
          {mode === 'manual' && (
            <div className={styles.settingsSection}>
              <div className={styles.settingField}>
                <div className={styles.settingLabelRow}>
                  <label htmlFor="manual-dpi-slider" className={styles.fieldLabel}>
                    Image DPI
                  </label>
                  <span className={styles.fieldValueBadge}>{targetDpi} DPI</span>
                </div>
                <input 
                  id="manual-dpi-slider"
                  type="range" 
                  min="72" 
                  max="300" 
                  value={targetDpi} 
                  onChange={e => setTargetDpi(e.target.value)} 
                  className={styles.rangeSlider}
                />
              </div>
              
              <div className={styles.settingField}>
                <div className={styles.settingLabelRow}>
                  <label htmlFor="jpeg-quality-slider" className={styles.fieldLabel}>
                    JPEG Re-encode Quality
                  </label>
                  <span className={styles.fieldValueBadge}>{jpegQuality}%</span>
                </div>
                <input 
                  id="jpeg-quality-slider"
                  type="range" 
                  min="10" 
                  max="100" 
                  value={jpegQuality} 
                  onChange={e => setJpegQuality(e.target.value)} 
                  className={styles.rangeSlider}
                />
              </div>

              <div className={styles.checkboxRow}>
                {file?.type === 'application/pdf' && (
                  <label className={styles.customCheckboxLabel}>
                    <input 
                      type="checkbox" 
                      className={styles.checkboxInput} 
                      checked={subsetFonts} 
                      onChange={e => setSubsetFonts(e.target.checked)} 
                    />
                    <span>Subset Embedded Fonts</span>
                  </label>
                )}

                <label className={styles.customCheckboxLabel}>
                  <input 
                    type="checkbox" 
                    className={styles.checkboxInput} 
                    checked={stripMetadata} 
                    onChange={e => setStripMetadata(e.target.checked)} 
                  />
                  <span>Strip Redundant Metadata</span>
                </label>
              </div>
            </div>
          )}

          {/* Action / Progress Area */}
          <div className={styles.actionContainer}>
            {isCompressing ? (
              <div className={styles.progressBox}>
                <div className={styles.progressHeader}>
                  <span className={styles.progressStatusText}>
                    {jobStatusText || 'Compressing document...'}
                  </span>
                  <span className={styles.progressPercentage}>
                    {Math.round(jobProgress)}%
                  </span>
                </div>

                <div className={styles.progressBarTrack} role="progressbar" aria-valuenow={jobProgress} aria-valuemin={0} aria-valuemax={100}>
                  <div 
                    className={styles.progressBarFill} 
                    style={{ width: `${Math.max(5, jobProgress)}%` }} 
                  />
                </div>
                
                <p className={styles.progressSubtext}>
                  Optimizing streams and recompressing images. Please wait a moment.
                </p>
              </div>
            ) : (
              <button 
                className="btn-primary" 
                onClick={() => handleCompress()} 
                style={{ width: '100%', padding: '12px 24px', fontSize: '1rem' }}
                type="button"
              >
                <span>Compress PDF</span>
                <ArrowRight size={17} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
