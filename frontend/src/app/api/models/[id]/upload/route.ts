import { NextRequest, NextResponse } from 'next/server';
import dbConnect from '@/lib/mongodb';
import { Model3D } from '@/lib/models';
import { getCurrentUser } from '@/lib/auth';
import { uploadFileToDrive } from '@/lib/google-drive';

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await getCurrentUser();
    
    if (!currentUser || currentUser.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      );
    }

    await dbConnect();
    const model = await Model3D.findById(params.id);

    if (!model) {
      return NextResponse.json(
        { error: 'Model not found' },
        { status: 404 }
      );
    }

    const formData = await request.formData();
    const objFile = formData.get('objFile') as File | null;
    const fbxFile = formData.get('fbxFile') as File | null;

    const updateData: any = {};

    if (objFile) {
      const buffer = Buffer.from(await objFile.arrayBuffer());
      const result = await uploadFileToDrive(
        buffer,
        `${model.name}.obj`,
        'application/octet-stream'
      );
      updateData.objFileId = result.fileId;
      updateData.objDownloadUrl = result.downloadUrl;
    }

    if (fbxFile) {
      const buffer = Buffer.from(await fbxFile.arrayBuffer());
      const result = await uploadFileToDrive(
        buffer,
        `${model.name}.fbx`,
        'application/octet-stream'
      );
      updateData.fbxFileId = result.fileId;
      updateData.fbxDownloadUrl = result.downloadUrl;
    }

    const updatedModel = await Model3D.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true }
    );

    return NextResponse.json({
      message: 'Files uploaded successfully',
      data: updateData,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Upload failed' },
      { status: 500 }
    );
  }
}