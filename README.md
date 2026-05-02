# OmniDownload - Social Media Video Downloader

A full-stack application for extracting and downloading videos from YouTube, Instagram, TikTok, Facebook, and X (Twitter).

## Features
- **High Resolution**: Supports 4K, 1080p, and 720p downloads.
- **Audio Extraction**: High-quality MP3 conversion.
- **Proxy Streaming**: Bypasses CORS and forces browser "Save As" behavior.
- **No Watermarks**: Clean downloads for TikTok and Instagram.

## Local Setup

### 1. Prerequisites
You MUST have the following installed on your operating system:
- **Node.js** (v18 or higher)
- **Python 3** (Used by the extraction engine)
- **FFmpeg** (Used for media processing)

### 2. Installation
```bash
# Install dependencies
npm install

# Download the yt-dlp binary
npm run setup
```

### 3. Running the App
```bash
# Start the development server (Vite + Express)
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

## Deployment Notes
This app requires a environment where **Python** and **FFmpeg** can be installed. Standard static hosting like Vercel will **not** work because it lacks these system binaries. Use the provided `Dockerfile` for deployment on Railway, Render, or any VPS.

## Cookies (Optional)
If you encounter bot detection or need to download private content, export your browser cookies in **Netscape** format and paste them into `cookies.txt` in the root directory.
