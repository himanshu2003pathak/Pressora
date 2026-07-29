import { imageCompress } from './images';
import { structuralCompress } from './structural';

interface OrchestratorOptions {
  targetSizeBytes: number;
  maxIterations?: number;
  mimeType: string;
}

interface OrchestratorResult {
  buffer: Uint8Array;
  iterations: number;
  finalQuality?: number;
  metTarget: boolean;
  message?: string;
}

/**
 * Uses a binary search algorithm to find the optimal compression settings 
 * to hit a target file size.
 */
export async function orchestrateTargetSize(
  inputBuffer: ArrayBuffer,
  options: OrchestratorOptions
): Promise<OrchestratorResult> {
  const { targetSizeBytes, mimeType, maxIterations = 5 } = options;

  if (mimeType === 'application/pdf') {
    const { pdfCompress } = await import('./pdf');
    let minQ = 72; // Minimum readable DPI (Screen standard)
    let maxQ = 600; // Max printing DPI
    let bestBuffer: Uint8Array | null = null;
    let bestQ = 72;
    let iterations = 0;
    let lastResult: Uint8Array | null = null;

    // PDF image downsampling is highly sensitive to DPI. 
    // 10 iterations gives us ~1 DPI precision over a 528 DPI range.
    const maxPdfIterations = Math.max(maxIterations, 10);

    while (minQ <= maxQ && iterations < maxPdfIterations) {
      iterations++;
      const midQ = Math.floor((minQ + maxQ) / 2);
      
      const compressed = await pdfCompress(inputBuffer, { 
        imageQuality: midQ,
        resolution: 'prepress'
      });

      const size = compressed.byteLength;
      lastResult = compressed;

      if (size <= targetSizeBytes) {
        bestBuffer = compressed;
        bestQ = midQ;
        if (size >= targetSizeBytes * 0.95) break;
        minQ = midQ + 1;
      } else {
        maxQ = midQ - 1;
      }
    }

    let finalBuffer = bestBuffer;
    if (!finalBuffer && lastResult) {
      finalBuffer = lastResult;
    }

    let metTarget = (finalBuffer ? finalBuffer.byteLength : inputBuffer.byteLength) <= targetSizeBytes;

    // PHASE 2: Lower resolution preset and extremely low DPI if Phase 1 wasn't enough
    if (!metTarget) {
      let minQ2 = 10; // Extreme low DPI
      let maxQ2 = 71; 
      
      while (minQ2 <= maxQ2 && iterations < maxPdfIterations + 5) {
        iterations++;
        const midQ = Math.floor((minQ2 + maxQ2) / 2);
        
        const compressed = await pdfCompress(inputBuffer, {
          imageQuality: midQ,
          resolution: 'screen'
        });
        
        const size = compressed.byteLength;
        lastResult = compressed;

        if (size <= targetSizeBytes) {
          finalBuffer = compressed;
          metTarget = true;
          if (size >= targetSizeBytes * 0.95) break;
          minQ2 = midQ + 1;
        } else {
          maxQ2 = midQ - 1;
        }
      }
      
      if (!metTarget && lastResult) {
        finalBuffer = lastResult; // At least use the smallest we could
      }
    }

    return {
      buffer: finalBuffer || new Uint8Array(inputBuffer),
      iterations,
      finalQuality: bestQ,
      metTarget,
      message: metTarget 
        ? undefined 
        : "Reached maximum compression (lowest DPI and screen resolution). The file cannot be compressed further without corrupting the document."
    };
  }

  // 2. Image Handling (Two-Phase Binary Search: Quality, then Scale)
  if (mimeType === 'image/jpeg' || mimeType === 'image/png') {
    let minQ = 10;
    let maxQ = 100;
    let bestBuffer: Uint8Array | null = null;
    let bestQ = 10;
    let iterations = 0;
    const format = mimeType === 'image/png' ? 'png' : 'jpeg';
    let lastResult: Uint8Array | null = null;

    // PHASE 1: Binary Search on Quality
    while (minQ <= maxQ && iterations < maxIterations) {
      iterations++;
      const midQ = Math.floor((minQ + maxQ) / 2);
      
      const compressed = await imageCompress(inputBuffer, {
        jpegQuality: midQ,
        format: format,
      });

      const size = compressed.byteLength;
      lastResult = compressed;

      if (size <= targetSizeBytes) {
        bestBuffer = compressed;
        bestQ = midQ;
        if (size >= targetSizeBytes * 0.95) break;
        minQ = midQ + 1;
      } else {
        maxQ = midQ - 1;
      }
    }

    let finalBuffer = bestBuffer;
    if (!finalBuffer && lastResult) {
       finalBuffer = lastResult;
    }
    
    let metTarget = (finalBuffer ? finalBuffer.byteLength : inputBuffer.byteLength) <= targetSizeBytes;

    // PHASE 2: Binary Search on Scale (if quality 10 wasn't enough)
    if (!metTarget) {
      let minScale = 0.1;
      let maxScale = 0.9;
      let bestScale = 1.0;
      
      while (minScale <= maxScale && iterations < maxIterations + 4) {
        iterations++;
        const midScale = (minScale + maxScale) / 2;
        
        const compressed = await imageCompress(inputBuffer, {
          jpegQuality: 10,
          format: format,
          scale: midScale
        });

        const size = compressed.byteLength;
        lastResult = compressed;

        if (size <= targetSizeBytes) {
          finalBuffer = compressed;
          bestScale = midScale;
          metTarget = true;
          if (size >= targetSizeBytes * 0.95) break;
          minScale = midScale + 0.05; // try slightly larger scale
        } else {
          maxScale = midScale - 0.05; // need smaller scale
        }
      }
      
      if (!metTarget && lastResult) finalBuffer = lastResult;
    }

    return {
      buffer: finalBuffer || new Uint8Array(inputBuffer),
      iterations,
      finalQuality: bestQ,
      metTarget,
      message: metTarget 
        ? undefined 
        : "Reached maximum compression (lowest quality & smallest dimensions). The file cannot be compressed further without disappearing completely."
    };
  }

  // 3. Office Document Handling (Binary Search)
  if (
    mimeType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
    mimeType === 'application/vnd.ms-excel' ||
    mimeType === 'application/msword' ||
    mimeType === 'application/vnd.ms-powerpoint'
  ) {
    const { officeCompress } = await import('./office');
    
    let minQ = 10;
    let maxQ = 100;
    let bestBuffer: Uint8Array | null = null;
    let bestQ = 10;
    let iterations = 0;
    let lastResult: Uint8Array | null = null;

    while (minQ <= maxQ && iterations < maxIterations) {
      iterations++;
      const midQ = Math.floor((minQ + maxQ) / 2);
      
      const compressed = await officeCompress(inputBuffer, { jpegQuality: midQ });

      const size = compressed.byteLength;
      lastResult = compressed;

      if (size <= targetSizeBytes) {
        // Fits within target size!
        bestBuffer = compressed;
        bestQ = midQ;
        
        if (size >= targetSizeBytes * 0.95) {
          break;
        }
        
        minQ = midQ + 1;
      } else {
        maxQ = midQ - 1;
      }
    }

    let finalBuffer = bestBuffer;
    if (!finalBuffer && lastResult) {
       finalBuffer = lastResult;
    }

    let metTarget = (finalBuffer ? finalBuffer.byteLength : inputBuffer.byteLength) <= targetSizeBytes;

    // PHASE 2: Binary Search on Scale
    if (!metTarget) {
      let minScale = 0.1;
      let maxScale = 0.9;
      
      while (minScale <= maxScale && iterations < maxIterations + 4) {
        iterations++;
        const midScale = (minScale + maxScale) / 2;
        
        const compressed = await officeCompress(inputBuffer, { 
          jpegQuality: 10,
          scale: midScale 
        });

        const size = compressed.byteLength;
        lastResult = compressed;

        if (size <= targetSizeBytes) {
          finalBuffer = compressed;
          metTarget = true;
          if (size >= targetSizeBytes * 0.95) break;
          minScale = midScale + 0.05;
        } else {
          maxScale = midScale - 0.05;
        }
      }
      
      if (!metTarget && lastResult) finalBuffer = lastResult;
    }

    return {
      buffer: finalBuffer || new Uint8Array(inputBuffer),
      iterations,
      finalQuality: bestQ,
      metTarget,
      message: metTarget
        ? undefined
        : "Reached maximum compression (lowest image quality and dimensions). The target size could not be reached because the file's text structure is larger than the target."
    };
  }

  // 4. Fallback for unsupported types
  return {
    buffer: new Uint8Array(inputBuffer),
    iterations: 0,
    metTarget: false,
    message: "Unsupported file type for Target Size compression."
  };
}
