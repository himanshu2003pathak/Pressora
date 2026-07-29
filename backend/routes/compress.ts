import { structuralCompress } from '../lib/compress/structural';
import { imageCompress } from '../lib/compress/images';
import { orchestrateTargetSize } from '../lib/compress/orchestrator';
import { createJob, updateJob } from '../lib/jobs/queue';
import { v4 as uuidv4 } from 'uuid';
import { prisma } from 'database';
import { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';

export async function processCompressionEndpoint(req: Request, res: Response) {
  try {
    const file = req.file;
    const mode = req.body.mode as string;
    const targetValueStr = req.body.targetValue as string;
    const stripMetadata = req.body.stripMetadata === 'true';
    const jpegQualityStr = req.body.jpegQuality as string;
    const jpegQuality = jpegQualityStr ? parseInt(jpegQualityStr, 10) : 75;
    const userEmail = req.body.userEmail as string; // Passed from frontend NextAuth
    
    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const jobId = uuidv4();
    createJob(jobId, file.size);

    const tempFilePath = file.path;
    const fileName = file.originalname;
    const fileType = file.mimetype;
    const fileSize = file.size;

    // Process asynchronously in the background
    processCompression(
      jobId, 
      tempFilePath, 
      fileName, 
      fileType, 
      fileSize, 
      mode, 
      targetValueStr, 
      stripMetadata, 
      jpegQuality,
      userEmail
    );

    // Return the jobId immediately
    return res.json({
      success: true,
      jobId,
      message: 'Job started'
    });
    
  } catch (error) {
    console.error('Compression API error:', error);
    return res.status(500).json({ error: 'Failed to start compression job' });
  }
}

// Background processing function
async function processCompression(
  jobId: string, 
  tempFilePath: string, 
  fileName: string, 
  fileType: string, 
  fileSize: number, 
  mode: string, 
  targetValueStr: string, 
  stripMetadata: boolean, 
  jpegQuality: number,
  userEmail?: string | null
) {
  try {
    updateJob(jobId, { status: 'PROCESSING', progress: 10 });
    
    const fileBuffer = await fs.promises.readFile(tempFilePath);
    const arrayBuffer = fileBuffer.buffer.slice(fileBuffer.byteOffset, fileBuffer.byteOffset + fileBuffer.byteLength) as ArrayBuffer;

    let achievedSize = fileSize;
    let fileBase64 = '';
    let outputType = fileType;
    let iterations = 1;
    let metTarget = true;
    let message = undefined;
    let finalBuffer: Uint8Array | ArrayBuffer = arrayBuffer;

    if (mode === 'target_size') {
      const targetSizeBytes = targetValueStr ? parseInt(targetValueStr, 10) : fileSize;
      updateJob(jobId, { progress: 50 });
      const result = await orchestrateTargetSize(arrayBuffer, {
        targetSizeBytes,
        mimeType: fileType,
        maxIterations: 8
      });
      
      achievedSize = result.buffer.byteLength;
      iterations = result.iterations;
      metTarget = result.metTarget;
      message = result.message;
      finalBuffer = result.buffer;
      updateJob(jobId, { progress: 90 });

    } else if (fileType === 'application/pdf') {
      updateJob(jobId, { progress: 50 });
      const { pdfCompress } = await import('../lib/compress/pdf');
      const compressedBytes = await pdfCompress(arrayBuffer, { 
        imageQuality: jpegQuality,
        stripMetadata 
      });
      
      achievedSize = compressedBytes.byteLength;
      finalBuffer = compressedBytes;

    } else if (fileType === 'image/jpeg' || fileType === 'image/png') {
      updateJob(jobId, { progress: 50 });
      const format = fileType === 'image/png' ? 'png' : 'jpeg';
      
      const compressedBytes = await imageCompress(arrayBuffer, {
        jpegQuality: jpegQuality,
        format: format,
      });

      achievedSize = compressedBytes.byteLength;
      finalBuffer = compressedBytes;

    } else if (
      fileType === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
      fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      fileType === 'application/vnd.openxmlformats-officedocument.presentationml.presentation' ||
      fileType === 'application/vnd.ms-excel' ||
      fileType === 'application/msword' ||
      fileType === 'application/vnd.ms-powerpoint'
    ) {
      updateJob(jobId, { progress: 50 });
      const { officeCompress } = await import('../lib/compress/office');
      
      const compressedBytes = await officeCompress(arrayBuffer, {
        jpegQuality: jpegQuality,
      });

      achievedSize = compressedBytes.byteLength;
      finalBuffer = compressedBytes;
    } else {
      finalBuffer = arrayBuffer;
    }

    const finalBufferData = Buffer.from(finalBuffer as any);
    fileBase64 = finalBufferData.toString('base64');
    
    // Save to disk
    const storageDir = path.join(process.cwd(), 'storage');
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }
    const uniqueFileName = `${jobId}-${fileName}`;
    const filePath = path.join(storageDir, uniqueFileName);
    
    await fs.promises.writeFile(filePath, finalBufferData);

    // Save to Database if user is authenticated
    if (userEmail) {
      try {
        const user = await prisma.user.findUnique({
          where: { email: userEmail }
        });
        if (user) {
          await prisma.document.create({
            data: {
              filename: fileName,
              originalSize: fileSize,
              achievedSize: achievedSize,
              mimeType: fileType,
              userId: user.id,
              filePath: filePath,
            }
          });
        }
      } catch (dbError) {
        console.error('Failed to save document history:', dbError);
      }
    }

    // Mark Job Complete
    updateJob(jobId, {
      status: 'COMPLETED',
      progress: 100,
      achievedSize,
      iterations,
      fileBase64: `data:${outputType};base64,${fileBase64}`,
      outputType,
      metTarget,
      message,
    });

  } catch (error: any) {
    console.error('Job Failed:', error);
    updateJob(jobId, { status: 'FAILED', error: error.message || 'Unknown error' });
  } finally {
    try {
      if (fs.existsSync(tempFilePath)) {
        await fs.promises.unlink(tempFilePath);
      }
    } catch (cleanupErr) {
      console.error('Failed to clean up temporary file:', cleanupErr);
    }
  }
}
