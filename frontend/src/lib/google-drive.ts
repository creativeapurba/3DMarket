import { google } from 'googleapis';

const GOOGLE_SERVICE_ACCOUNT_KEY = process.env.GOOGLE_SERVICE_ACCOUNT_KEY || '{}';

export async function getDriveService() {
  try {
    const credentials = JSON.parse(GOOGLE_SERVICE_ACCOUNT_KEY);
    
    if (!credentials.client_email) {
      return null;
    }

    const auth = new google.auth.GoogleAuth({
      credentials,
      scopes: ['https://www.googleapis.com/auth/drive'],
    });

    return google.drive({ version: 'v3', auth });
  } catch (error) {
    console.error('Failed to initialize Drive service:', error);
    return null;
  }
}

export async function uploadFileToDrive(fileBuffer: Buffer, filename: string, mimeType: string) {
  const drive = await getDriveService();
  
  if (!drive) {
    throw new Error('Google Drive service not configured');
  }

  const fileMetadata = {
    name: filename,
  };

  const media = {
    mimeType,
    body: require('stream').Readable.from(fileBuffer),
  };

  const file = await drive.files.create({
    requestBody: fileMetadata,
    media: media,
    fields: 'id,webContentLink,webViewLink',
  });

  // Make file publicly accessible
  await drive.permissions.create({
    fileId: file.data.id!,
    requestBody: {
      type: 'anyone',
      role: 'reader',
    },
  });

  const fileInfo = await drive.files.get({
    fileId: file.data.id!,
    fields: 'webContentLink,webViewLink',
  });

  return {
    fileId: file.data.id,
    downloadUrl: fileInfo.data.webContentLink || fileInfo.data.webViewLink,
  };
}