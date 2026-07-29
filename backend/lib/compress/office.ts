import JSZip from 'jszip';
import { imageCompress } from './images';

interface OfficeCompressOptions {
  jpegQuality?: number;
  scale?: number;
}

/**
 * Compresses a Microsoft Office Document (.docx, .xlsx, .pptx)
 * by finding embedded media files and running our image compressor on them.
 */
export async function officeCompress(
  fileBuffer: ArrayBuffer,
  options: OfficeCompressOptions = {}
): Promise<Uint8Array> {
  const quality = options.jpegQuality || 60; // Default to a strong 60% quality pass
  
  const zip = new JSZip();
  const loadedZip = await zip.loadAsync(fileBuffer);
  
  const compressionPromises: Promise<void>[] = [];

  // Iterate over every file in the zip archive
  loadedZip.forEach((relativePath, file) => {
    // Office media files are typically in word/media/, xl/media/, or ppt/media/
    if (relativePath.match(/(word|xl|ppt)\/media\/.*\.(jpeg|jpg|png)$/i)) {
      const isPng = relativePath.toLowerCase().endsWith('.png');
      const format = isPng ? 'png' : 'jpeg';
      
      const compressionPromise = async () => {
        try {
          const originalBytes = await file.async('uint8array');
          
          // Compress the image
          const compressedBytes = await imageCompress(originalBytes.buffer as ArrayBuffer, {
            jpegQuality: quality,
            format: format,
            scale: options.scale
          });
          
          // Only replace if it actually saved space
          if (compressedBytes.byteLength < originalBytes.byteLength) {
            loadedZip.file(relativePath, compressedBytes);
          }
        } catch (error) {
          console.error(`Failed to compress embedded image ${relativePath}`, error);
          // If a single image fails, we just leave the original file intact
        }
      };
      
      compressionPromises.push(compressionPromise());
    }
  });

  // Wait for all image compressions to finish
  await Promise.all(compressionPromises);

  // Re-generate the zip file
  const newZipBuffer = await loadedZip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: {
      level: 9 // Max deflate compression for the zip itself
    }
  });

  return newZipBuffer;
}
