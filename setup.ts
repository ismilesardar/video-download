import axios from 'axios';
import fs from 'fs';
import path from 'path';
import { chmodSync } from 'fs';

async function downloadYtDlp() {
  const url = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp';
  const outputPath = path.join(process.cwd(), 'yt-dlp');

  if (fs.existsSync(outputPath)) {
    console.log('yt-dlp already exists.');
    return;
  }

  console.log('Downloading yt-dlp...');
  try {
    const response = await axios({
      method: 'get',
      url: url,
      responseType: 'stream',
    });

    const writer = fs.createWriteStream(outputPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', () => {
        console.log('Download complete.');
        try {
          chmodSync(outputPath, '755');
          console.log('Permissions set.');
          resolve(true);
        } catch (err) {
          reject(err);
        }
      });
      writer.on('error', reject);
    });
  } catch (error) {
    console.error('Failed to download yt-dlp:', error);
    process.exit(1);
  }
}

downloadYtDlp();
