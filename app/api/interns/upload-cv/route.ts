import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { UTApi } from 'uploadthing/server';

export const runtime = 'nodejs';

const uploadToken = process.env.UPLOADTHING_TOKEN;
const utapi = uploadToken ? new UTApi({ token: uploadToken }) : null;
const UT_TIMEOUT_MS = process.env.VERCEL ? 18000 : 10000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`UploadThing timed out after ${ms}ms`)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Please select a valid CV document.' }, { status: 400 });
    }

    if (file.size > 15 * 1024 * 1024) {
      return NextResponse.json({ error: 'CV file size must be under 15MB.' }, { status: 400 });
    }

    const cleanName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const fileKey = `cv_${Date.now()}_${cleanName}`;

    // 1. Try UploadThing with a strict timeout so slow CDN/Effect calls never hang > 18s
    if (utapi) {
      try {
        const uploadResult = await withTimeout(utapi.uploadFiles(file), UT_TIMEOUT_MS);
        const fileData = uploadResult?.data as { ufsUrl?: string; url?: string; key?: string } | undefined;
        const resolvedUrl = fileData?.ufsUrl || fileData?.url;
        if (resolvedUrl) {
          return NextResponse.json({
            ok: true,
            cvUrl: resolvedUrl,
            cvFileKey: fileData?.key || fileKey,
            cvFileName: file.name,
            cvFileSize: file.size,
          });
        }
      } catch (utErr) {
        console.warn('[upload-cv] UploadThing fallback to local storage:', utErr instanceof Error ? utErr.message : utErr);
      }
    }

    // 2. Fast Local Fallback Storage
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'cvs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const filePath = path.join(uploadDir, fileKey);
    const arrayBuffer = await file.arrayBuffer();
    fs.writeFileSync(filePath, Buffer.from(arrayBuffer) as any);

    const cvUrl = `/uploads/cvs/${fileKey}`;

    return NextResponse.json({
      ok: true,
      cvUrl,
      cvFileKey: fileKey,
      cvFileName: file.name,
      cvFileSize: file.size,
    });
  } catch (error) {
    console.error('[upload-cv] Error processing CV:', error);
    return NextResponse.json(
      { error: 'Failed to process CV document. Please verify the file is a valid PDF.' },
      { status: 500 }
    );
  }
}
