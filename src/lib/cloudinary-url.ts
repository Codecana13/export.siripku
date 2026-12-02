export function optimizeCloudinaryUrl(
  url: string | null | undefined,
  width = 800
): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);
    if (parsed.hostname !== 'res.cloudinary.com') {
      return url;
    }

    const marker = '/image/upload/';
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) {
      return url;
    }

    const afterUpload = parsed.pathname.slice(idx + marker.length);
    if (
      afterUpload.startsWith('f_auto') ||
      afterUpload.startsWith('q_auto') ||
      afterUpload.startsWith('w_')
    ) {
      return url;
    }

    const prefix = parsed.pathname.slice(0, idx + marker.length);
    parsed.pathname = `${prefix}f_auto,q_auto,w_${width},c_limit/${afterUpload}`;
    return parsed.toString();
  } catch {
    return url;
  }
}
