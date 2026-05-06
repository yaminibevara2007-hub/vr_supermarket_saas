import { NextResponse } from 'next/server';
import { getToken } from "next-auth/jwt";
import { writeFile, mkdir, unlink } from 'fs/promises';
import path from 'path';

export async function POST(request) {
  try {
    // Use getToken (JWT) for reliable auth in App Router
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ success: false, message: "Unauthorized: Admins only" }, { status: 401 });
    }

    const data = await request.formData();
    const file = data.get('file');

    if (!file) {
      return NextResponse.json({ success: false, message: "No file provided" }, { status: 400 });
    }

    // Validate file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ success: false, message: "Only image files are allowed" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Ensure uploads directory exists
    const uploadDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadDir, { recursive: true });

    // Create a safe, unique filename
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safeName = file.name.replace(/[^a-zA-Z0-9.]/g, '').replace(/\.[^.]+$/, '');
    const filename = `${Date.now()}_${safeName || 'product'}.${ext}`;
    const filepath = path.join(uploadDir, filename);

    await writeFile(filepath, buffer);

    const url = `/uploads/${filename}`;
    console.log(`[UPLOAD] Saved file: ${url}`);

    return NextResponse.json({ success: true, url });
  } catch (err) {
    console.error('[UPLOAD_ERROR]', err);
    return NextResponse.json({ success: false, message: "Upload failed: " + err.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
    if (!token || token.role !== "admin") {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
    }

    const { url } = await request.json();
    if (!url || !url.startsWith('/uploads/')) {
      return NextResponse.json({ success: false, message: "Invalid file URL" }, { status: 400 });
    }

    const filename = url.replace('/uploads/', '');
    const filepath = path.join(process.cwd(), 'public', 'uploads', filename);

    try {
      await unlink(filepath);
    } catch (err) {
      console.warn('[UPLOAD_DELETE] File not found on disk:', filepath);
    }

    return NextResponse.json({ success: true, message: "File deleted" });
  } catch (err) {
    console.error('[UPLOAD_DELETE_ERROR]', err);
    return NextResponse.json({ success: false, message: "Delete failed" }, { status: 500 });
  }
}
