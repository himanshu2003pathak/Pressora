import sharp from 'sharp';

interface ImageCompressOptions {
  jpegQuality?: number;
  format?: 'jpeg' | 'png' | 'webp';
  scale?: number; // 0.0 to 1.0
}

/**
 * Compresses an image (JPEG, PNG) using sharp.
 */
export async function imageCompress(
  fileBuffer: ArrayBuffer,
  options: ImageCompressOptions = {}
): Promise<Uint8Array> {
  const quality = options.jpegQuality || 75;
  const inputBuffer = Buffer.from(fileBuffer);

  // Load the image with sharp
  let pipeline = sharp(inputBuffer);

  if (options.scale && options.scale < 1.0) {
    const metadata = await pipeline.metadata();
    if (metadata.width) {
      const newWidth = Math.max(1, Math.floor(metadata.width * options.scale));
      pipeline = pipeline.resize({ width: newWidth });
    }
  }

  // We determine output format based on options, defaulting to jpeg if not specified
  // but if the input was PNG, we could maintain it, though JPEG is usually better for compression.
  // For universal support, let's allow preserving PNG or forcing JPEG.
  if (options.format === 'png') {
    pipeline = pipeline.png({
      quality: quality,
      compressionLevel: 9, // max compression for png
    });
  } else {
    // Default to JPEG for size
    pipeline = pipeline.jpeg({
      quality: quality,
      progressive: true,
      mozjpeg: true,
    });
  }

  const outputBuffer = await pipeline.toBuffer();
  return new Uint8Array(outputBuffer);
}
