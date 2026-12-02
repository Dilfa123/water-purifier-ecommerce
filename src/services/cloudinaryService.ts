import { publicAppEnv } from '../config/env';

export async function uploadImageToCloudinary(localUri: string): Promise<string> {
  const { cloudinaryCloudName, cloudinaryUploadPreset } = publicAppEnv;
  if (!cloudinaryCloudName || !cloudinaryUploadPreset) {
    throw new Error(
      'Cloudinary credentials (EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME and EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET) are not configured.'
    );
  }

  const formData = new FormData();
  formData.append('file', {
    uri: localUri,
    type: 'image/jpeg',
    name: `califnco_${Date.now()}.jpg`,
  } as unknown as Blob);
  formData.append('upload_preset', cloudinaryUploadPreset);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    throw new Error(`Cloudinary upload failed with HTTP ${response.status}`);
  }

  const data = (await response.json()) as { secure_url?: string };
  if (!data.secure_url) {
    throw new Error('Cloudinary upload response did not include secure_url.');
  }
  return data.secure_url;
}
