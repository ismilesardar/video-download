import express from 'express';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- API Routes ---

  // Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  // Extraction Engine
  app.post('/api/extract', async (req, res) => {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    // sanitize url to prevent command injection
    if (!/^https?:\/\/[^\s$.?#].[^\s]*$/i.test(url)) {
        return res.status(400).json({ error: 'Invalid URL' });
    }

    const command = path.join(process.cwd(), 'yt-dlp');
    // Use cookies if exists
    const cookiesPath = path.join(process.cwd(), 'cookies.txt');
    const args = [
      '--dump-json',
      '--no-playlist',
      '--flat-playlist',
      '--js-runtimes', 'node'
    ];

    if (fs.existsSync(cookiesPath)) {
        const cookiesContent = fs.readFileSync(cookiesPath, 'utf8');
        // Only use if it has more than just comments and the header
        if (cookiesContent.split('\n').some(line => line.trim() && !line.startsWith('#'))) {
            args.push('--cookies', cookiesPath);
        }
    }
    
    // We attempt to check if cookies exists. If not, proceed without it.
    // yt-dlp might not be in path, so we handle that failure.
    
    let output = '';
    let errorOutput = '';

    const ytdl = spawn(command, [...args, url]);

    ytdl.on('error', (err) => {
      console.error(`Failed to start yt-dlp: ${err.message}`);
      if (!res.headersSent) {
          res.status(500).json({ 
              error: 'yt-dlp binary not found or failed to start.',
              details: err.message
          });
      }
    });

    ytdl.stdout.on('data', (data) => {
      output += data.toString();
    });

    ytdl.stderr.on('data', (data) => {
      errorOutput += data.toString();
    });

    ytdl.on('close', (code) => {
      if (code !== 0) {
        console.error(`yt-dlp error: ${errorOutput}`);
        return res.status(500).json({ 
            error: 'Extraction failed. Make sure the URL is supported and yt-dlp is installed.',
            details: errorOutput.substring(0, 200)
        });
      }

      try {
        const metadata = JSON.parse(output);
        
        // Map formats for UI
        const formats = (metadata.formats || []).filter((f: any) => f.url).map((f: any) => ({
            id: f.format_id,
            ext: f.ext,
            resolution: f.resolution || (f.height ? `${f.height}p` : 'Unknown'),
            quality: f.format_note || f.quality || '',
            url: f.url,
            filesize: f.filesize || f.filesize_approx || null,
            vcodec: f.vcodec,
            acodec: f.acodec,
            type: f.vcodec === 'none' ? 'audio' : (f.acodec === 'none' ? 'video' : 'combined')
        })).sort((a: any, b: any) => {
            // Sort by resolution/quality
            const resA = parseInt(a.resolution) || 0;
            const resB = parseInt(b.resolution) || 0;
            return resB - resA;
        });

        res.json({
          title: metadata.title,
          thumbnail: metadata.thumbnail,
          duration: metadata.duration,
          duration_string: metadata.duration_string,
          uploader: metadata.uploader,
          formats
        });
      } catch (e) {
        res.status(500).json({ error: 'Failed to parse video metadata' });
      }
    });
  });

  // Download/Proxy Stream Engine
  app.get('/api/download', async (req, res) => {
    const { url, filename } = req.query;

    if (!url) {
      return res.status(400).send('URL is required');
    }

    try {
      const response = await axios({
        method: 'get',
        url: url as string,
        responseType: 'stream',
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        }
      });

      const cleanFilename = (filename as string || 'video').replace(/[^a-z0-9.]/gi, '_');
      
      res.setHeader('Content-Disposition', `attachment; filename="${cleanFilename}"`);
      const contentType = response.headers['content-type'];
      res.setHeader('Content-Type', typeof contentType === 'string' ? contentType : 'video/mp4');

      const contentLength = response.headers['content-length'];
      if (typeof contentLength === 'string' || typeof contentLength === 'number') {
          res.setHeader('Content-Length', String(contentLength));
      }

      response.data.pipe(res);
    } catch (error) {
      console.error('Download proxy error:', error);
      res.status(500).send('Failed to stream video');
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
