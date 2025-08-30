import { NextResponse } from 'next/server';
import sharp from 'sharp';
import JSZip from 'jszip';

export async function POST(request) {
  try {
    const data = await request.formData();
    const files = data.getAll('files');
    const operation = data.get('operation'); // 'convert', 'compress', 'resize'
    const scale = parseFloat(data.get('scale')) || 2; // For 'resize'
    const packInZip = data.get('packInZip') === 'true';

    if (!files || files.length === 0) {
      return NextResponse.json({ error: 'No files uploaded.' }, { status: 400 });
    }
    
    // Helper function to apply high-quality saving options
    const saveWithHighQuality = (image, format) => {
        if (format === 'jpg' || format === 'jpeg') {
            return image.jpeg({ quality: 100, chromaSubsampling: '4:4:4' });
        }
        if (format === 'png') {
            return image.png({ compressionLevel: 9, palette: false });
        }
        if (format === 'webp') {
            return image.webp({ lossless: true });
        }
        return image; // For other formats, use default saving options
    };

    if (packInZip) {
        const zip = new JSZip();
        
        for (const file of files) {
          if (!file.name || !file.size) continue;
    
          const bytes = await file.arrayBuffer();
          const buffer = Buffer.from(bytes);
    
          let processedImageBuffer;
          let outputFormat;
    
          const image = sharp(buffer);
          const metadata = await image.metadata();
          const originalFormat = metadata.format === 'jpeg' ? 'jpg' : metadata.format;
    
          switch (operation) {
            case 'convert-to-png':
              processedImageBuffer = await image.png({ compressionLevel: 9, palette: false }).toBuffer();
              outputFormat = 'png';
              break;
    
            case 'compress':
              processedImageBuffer = await saveWithHighQuality(image, originalFormat).toBuffer();
              outputFormat = originalFormat;
              break;
    
            case 'resize':
              const resizedImage = image.resize({
                  width: Math.round(metadata.width * scale),
                  height: Math.round(metadata.height * scale),
              });
              processedImageBuffer = await saveWithHighQuality(resizedImage, originalFormat).toBuffer();
              outputFormat = originalFormat;
              break;
            
            default:
              return NextResponse.json({ error: 'Invalid operation.' }, { status: 400 });
          }
    
          if (processedImageBuffer) {
            const fileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
            zip.file(`${fileName}_processed.${outputFormat}`, processedImageBuffer);
          }
        }
    
        const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
    
        return new NextResponse(zipBuffer, {
          status: 200,
          headers: {
            'Content-Type': 'application/zip',
            'Content-Disposition': 'attachment; filename="processed_images.zip"',
          },
        });
    } else {
        const processedFiles = [];
        for (const file of files) {
            if (!file.name || !file.size) continue;

            const bytes = await file.arrayBuffer();
            const buffer = Buffer.from(bytes);
      
            let processedImageBuffer;
            let outputFormat;
      
            const image = sharp(buffer);
            const metadata = await image.metadata();
            const originalFormat = metadata.format === 'jpeg' ? 'jpg' : metadata.format;
      
            switch (operation) {
              case 'convert-to-png':
                processedImageBuffer = await image.png({ compressionLevel: 9, palette: false }).toBuffer();
                outputFormat = 'png';
                break;
      
              case 'compress':
                processedImageBuffer = await saveWithHighQuality(image, originalFormat).toBuffer();
                outputFormat = originalFormat;
                break;
      
              case 'resize':
                const resizedImage = image.resize({
                    width: Math.round(metadata.width * scale),
                    height: Math.round(metadata.height * scale),
                });
                processedImageBuffer = await saveWithHighQuality(resizedImage, originalFormat).toBuffer();
                outputFormat = originalFormat;
                break;
              
              default:
                // This case should ideally not be reached if validation is done before loop
                continue; 
            }
      
            if (processedImageBuffer) {
              const fileName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
              processedFiles.push({
                fileName: `${fileName}_processed.${outputFormat}`,
                data: processedImageBuffer.toString('base64'),
                format: outputFormat,
              });
            }
        }
        return NextResponse.json(processedFiles);
    }

  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: 'Error processing images.' }, { status: 500 });
  }
}
