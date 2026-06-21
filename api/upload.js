import supabase from './db-client.js';
import { verifyAdminToken } from './admin-middleware.js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    if (req.method === 'POST') {
      // Upload requires admin auth
      const admin = verifyAdminToken(req);
      if (!admin) return res.status(401).json({ error: 'Yetkilendirme gerekli' });

      const { fileName, fileBase64, contentType, bucket, generateThumb } = req.body;
      if (!fileName || !fileBase64 || !contentType) {
        return res.status(400).json({ error: 'fileName, fileBase64, and contentType are required' });
      }

      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'video/mp4', 'video/webm'];
      if (!allowedTypes.includes(contentType)) {
        return res.status(400).json({ error: 'Desteklenmeyen dosya türü' });
      }

      // Validate file size (max 10MB base64)
      const maxBase64Size = 10 * 1024 * 1024 * 1.37; // base64 is ~37% larger
      if (fileBase64.length > maxBase64Size) {
        return res.status(400).json({ error: 'Dosya boyutu 10MB\'dan büyük olamaz' });
      }

      let buffer = Buffer.from(fileBase64, 'base64');
      const originalSize = buffer.length;
      const mediaType = contentType.startsWith('image/') ? 'image' : contentType.startsWith('video/') ? 'video' : 'other';
      const bucketName = bucket || 'ecommerce';
      const timestamp = Date.now();
      const safeName = fileName.replace(/[^a-zA-Z0-9.\-]/g, '_');
      const uniqueName = `${timestamp}-${safeName}`;
      let thumbUrl = null;

      // Compress images
      if (mediaType === 'image') {
        try {
          const sharp = (await import('sharp')).default;
          let sharpInstance = sharp(buffer);
          const metadata = await sharpInstance.metadata();
          if (metadata.width > 1200 || metadata.height > 1200) {
            sharpInstance = sharpInstance.resize(1200, 1200, { fit: 'inside', withoutEnlargement: true });
          }
          if (contentType === 'image/png') {
            buffer = await sharpInstance.png({ quality: 80, compressionLevel: 9, palette: true }).toBuffer();
          } else if (contentType === 'image/webp') {
            buffer = await sharpInstance.webp({ quality: 80 }).toBuffer();
          } else {
            buffer = await sharpInstance.jpeg({ quality: 80, mozjpeg: true }).toBuffer();
          }

          if (generateThumb !== false) {
            const thumbBuffer = await sharp(buffer).resize(300, 300, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 70, mozjpeg: true }).toBuffer();
            const thumbName = `thumb_${uniqueName.replace(/\.[^.]+$/, '.jpg')}`;
            const { error: thumbError } = await supabase.storage.from(bucketName).upload(thumbName, thumbBuffer, { contentType: 'image/jpeg', upsert: true });
            if (!thumbError) {
              const { data: thumbData } = supabase.storage.from(bucketName).getPublicUrl(thumbName);
              thumbUrl = thumbData.publicUrl;
            }
          }
        } catch (err) {
          console.error('Image compression error, using original:', err.message);
        }
      }

      const uploadContentType = mediaType === 'image' && contentType !== 'image/png' && contentType !== 'image/webp' ? 'image/jpeg' : contentType;
      const { data, error } = await supabase.storage.from(bucketName).upload(uniqueName, buffer, { contentType: uploadContentType, upsert: true });
      if (error) throw error;

      const { data: urlData } = supabase.storage.from(bucketName).getPublicUrl(uniqueName);
      return res.status(200).json({ url: urlData.publicUrl, thumbUrl, originalSize, compressedSize: buffer.length, mediaType });
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
}