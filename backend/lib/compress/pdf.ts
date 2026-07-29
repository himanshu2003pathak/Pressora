import { structuralCompress } from './structural';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { execFile } from 'child_process';
import util from 'util';
import crypto from 'crypto';

const execFileAsync = util.promisify(execFile);

interface PdfCompressOptions {
  imageQuality?: number; // 1 to 600
  resolution?: string;
  stripMetadata?: boolean;
}

export async function pdfCompress(
  fileBuffer: ArrayBuffer,
  options: PdfCompressOptions = {}
): Promise<Uint8Array> {
  const quality = options.imageQuality || 100;
  const resolution = options.resolution || 'default';
  
  // First, run structural compression to flatten and remove metadata if requested
  const structurallyCompressed = await structuralCompress(fileBuffer, { 
    stripMetadata: options.stripMetadata 
  });

  const isWindows = process.platform === 'win32';
  // Find the compress-pdf package dynamically regardless of hoisting
  const compressPdfPath = path.dirname(require.resolve('compress-pdf/package.json'));
  
  const gsModule = path.join(
    compressPdfPath,
    'bin',
    'gs',
    isWindows ? 'bin' : '',
    isWindows ? 'gswin64c.exe' : 'gs'
  );

  const tempInput = path.join(os.tmpdir(), `compress-in-${crypto.randomUUID()}.pdf`);
  const tempOutput = path.join(os.tmpdir(), `compress-out-${crypto.randomUUID()}.pdf`);

  try {
    // Write structurally compressed to disk
    await fs.promises.writeFile(tempInput, Buffer.from(structurallyCompressed));

    const args = [
      "-q",
      "-dNOPAUSE",
      "-dBATCH",
      "-dSAFER",
      "-sDEVICE=pdfwrite",
      "-dCompatibilityLevel=1.4",
      // Use prepress to keep JPEG quality very high. This ensures file size drops 
      // ONLY because of our DPI downsampling, not because of JPEG artifact crushing.
      `-dPDFSETTINGS=/${resolution}`,
      "-dEmbedAllFonts=true",
      "-dSubsetFonts=true",
      "-dAutoRotatePages=/None",
      
      // Explicitly enable downsampling (required if not using /ebook)
      "-dDownsampleColorImages=true",
      "-dColorImageDownsampleType=/Bicubic",
      `-dColorImageResolution=${quality}`,
      
      "-dDownsampleGrayImages=true",
      "-dGrayImageDownsampleType=/Bicubic",
      `-dGrayImageResolution=${quality}`,
      
      "-dDownsampleMonoImages=true",
      "-dMonoImageDownsampleType=/Bicubic",
      `-dMonoImageResolution=${quality}`,
      
      `-sOutputFile=${tempOutput}`,
      tempInput
    ];

    await execFileAsync(gsModule, args, { windowsHide: true });

    // Read the output
    const outputBuffer = await fs.promises.readFile(tempOutput);
    return new Uint8Array(outputBuffer);
  } catch (error: any) {
    console.error("Ghostscript compression failed! Error:", error.message);
    return structurallyCompressed;
  } finally {
    try { await fs.promises.unlink(tempInput); } catch (e) {}
    try { await fs.promises.unlink(tempOutput); } catch (e) {}
  }
}
