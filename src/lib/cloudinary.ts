export interface CloudinaryUploadResponse {
  public_id: string;
  version: number;
  signature: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  created_at: string;
  tags: any[];
  bytes: number;
  type: string;
  etag: string;
  placeholder: boolean;
  url: string;
  secure_url: string;
  folder: string;
  original_filename: string;
  path: string;
  thumbnail_url: string;
}

export async function uploadToCloudinary(file: File): Promise<CloudinaryUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to upload image');
  }

  return response.json();
}

export function getCloudinaryUrl(publicId: string, options?: {
  width?: number;
  height?: number;
  crop?: string;
  quality?: string;
  version?: number | string;
  watermark?: boolean | {
    publicId?: string;
    width?: number;
    opacity?: number;
    gravity?: string;
    x?: number;
    y?: number;
  };
}): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dxnj8mv51';
  const baseUrl = `https://res.cloudinary.com/${cloudName}/image/upload`;
  
  const transformations = [];
  
  if (options?.width) transformations.push(`w_${options.width}`);
  if (options?.height) transformations.push(`h_${options.height}`);
  if (options?.crop) transformations.push(`c_${options.crop}`);
  if (options?.quality) transformations.push(`q_${options.quality}`);
  
  if (options?.watermark) {
    const wm = typeof options.watermark === 'object' ? options.watermark : {};
    const wmId = (wm.publicId || 'siripku/brand/logo').replace(/\//g, ':');
    const wWidth = wm.width || 130;
    const wOpacity = wm.opacity || 60;
    const wGravity = wm.gravity || 'south_east';
    const wX = wm.x ?? 24;
    const wY = wm.y ?? 24;
    transformations.push(`l_${wmId},w_${wWidth},o_${wOpacity},g_${wGravity},x_${wX},y_${wY}`);
  }
  
  const transform = transformations.length > 0 ? `/${transformations.join(',')}` : '';
  const versionSegment = options?.version ? `/v${options.version}` : '';
  
  return `${baseUrl}${transform}${versionSegment}/${publicId}`;
}
