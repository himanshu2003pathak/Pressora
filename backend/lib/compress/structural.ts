import { PDFDocument } from 'pdf-lib';

/**
 * Performs structural compression on a PDF buffer using pdf-lib.
 * This does not modify images, but strips metadata and saves with
 * compressed object streams to reduce file size.
 */
export async function structuralCompress(
  fileBuffer: ArrayBuffer,
  options: { stripMetadata?: boolean } = {}
): Promise<Uint8Array> {
  // Load the PDF document
  const pdfDoc = await PDFDocument.load(fileBuffer);
  
  if (options.stripMetadata) {
    // Strip common metadata fields
    pdfDoc.setTitle('');
    pdfDoc.setAuthor('');
    pdfDoc.setSubject('');
    pdfDoc.setKeywords([]);
    pdfDoc.setProducer('');
    pdfDoc.setCreator('');
  }

  // Save the PDF.
  // useObjectStreams: true compresses the structural objects of the PDF.
  const compressedBytes = await pdfDoc.save({
    useObjectStreams: true,
  });

  return compressedBytes;
}
