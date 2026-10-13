import { structuralCompress } from './structural';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { execFile } from 'child_process';
import util from 'util';
import crypto from 'crypto';

const execFileAsync = util.promisify(execFile);

interface PdfCompressOptions {
  imageQuality?: number;
  resolution?: string;
  stripMetadata?: boolean;
  subsetFonts?: boolean;
  jpegQuality?: number;
}

export async function pdfCompress(
  fileBuffer: ArrayBuffer,
  options: PdfCompressOptions = {}
): Promise<Uint8Array> {
  const quality = options.imageQuality || 100;
  const resolution = options.resolution || 'default';
  const subsetFonts = options.subsetFonts !== false;

  // First, run structural compression
  const structurallyCompressed = await structuralCompress(fileBuffer, {
    stripMetadata: options.stripMetadata,
  });

  // ✅ Use bundled Ghostscript on Windows, system Ghostscript on Linux (Render)
  const isWindows = process.platform === 'win32';

  const gsModule = isWindows
    ? path.join(
        path.dirname(require.resolve('compress-pdf/package.json')),
        'bin',
        'gs',
        'bin',
        'gswin64c.exe'
      )
    : 'gs';

  const tempInput = path.join(
    os.tmpdir(),
    `compress-in-${crypto.randomUUID()}.pdf`
  );

  const tempOutput = path.join(
    os.tmpdir(),
    `compress-out-${crypto.randomUUID()}.pdf`
  );

  try {
    await fs.promises.writeFile(
      tempInput,
      Buffer.from(structurallyCompressed)
    );

    const args = [
      '-q',
      '-dNOPAUSE',
      '-dBATCH',
      '-dSAFER',
      '-sDEVICE=pdfwrite',
      '-dCompatibilityLevel=1.4',

      `-dPDFSETTINGS=/${resolution}`,

      '-dEmbedAllFonts=true',
      `-dSubsetFonts=${subsetFonts}`,
      '-dAutoRotatePages=/None',

      '-dDownsampleColorImages=true',
      '-dColorImageDownsampleType=/Bicubic',
      `-dColorImageResolution=${quality}`,

      '-dDownsampleGrayImages=true',
      '-dGrayImageDownsampleType=/Bicubic',
      `-dGrayImageResolution=${quality}`,

      '-dDownsampleMonoImages=true',
      '-dMonoImageDownsampleType=/Bicubic',
      `-dMonoImageResolution=${quality}`,

      `-sOutputFile=${tempOutput}`,
      tempInput,
    ];

    console.log('Using Ghostscript:', gsModule);

    const result = await execFileAsync(gsModule, args, {
      windowsHide: true,
    });

    if (result.stdout) console.log(result.stdout);
    if (result.stderr) console.log(result.stderr);

    const outputBuffer = await fs.promises.readFile(tempOutput);

    return new Uint8Array(outputBuffer);
  } catch (error: any) {
    console.error('Ghostscript compression failed!');
    console.error(error);

    return structurallyCompressed;
  } finally {
    try {
      await fs.promises.unlink(tempInput);
    } catch {}

    try {
      await fs.promises.unlink(tempOutput);
    } catch {}
  }
}