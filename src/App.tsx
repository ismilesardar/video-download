/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Download, Search, Video, Music, Loader2, AlertCircle, ExternalLink, Play, Clock, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Format {
  id: string;
  ext: string;
  resolution: string;
  quality: string;
  url: string;
  filesize: number | null;
  type: 'video' | 'audio' | 'combined';
}

interface VideoMetadata {
  title: string;
  thumbnail: string;
  duration: number;
  duration_string: string;
  uploader: string;
  formats: Format[];
}

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadProgress, setDownloadProgress] = useState<number>(0);

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setLoading(true);
    setError(null);
    setMetadata(null);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to extract video');
      
      setMetadata(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = async (downloadUrl: string, extension: string, title: string, formatId: string) => {
    const filename = `${title}.${extension}`;
    setDownloadingId(formatId);
    setDownloadProgress(0);

    try {
      const response = await fetch(`/api/download?url=${encodeURIComponent(downloadUrl)}&filename=${encodeURIComponent(filename)}`);
      
      if (!response.ok) throw new Error('Download failed');

      const contentLength = response.headers.get('content-length');
      const total = contentLength ? parseInt(contentLength, 10) : 0;
      let loaded = 0;

      const reader = response.body?.getReader();
      if (!reader) throw new Error('Failed to start download stream');

      const chunks = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        chunks.push(value);
        loaded += value.length;
        
        if (total > 0) {
          setDownloadProgress(Math.round((loaded / total) * 100));
        }
      }

      const blob = new Blob(chunks);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError('Download failed: ' + err.message);
    } finally {
      setDownloadingId(null);
      setDownloadProgress(0);
    }
  };

  // Filter formats for UI
  const videoFormats = metadata?.formats.filter(f => f.type !== 'audio') || [];
  const audioFormats = metadata?.formats.filter(f => f.type === 'audio') || [];

  // Group video formats by resolution to avoid duplicates and allow clean selection
  const uniqueResolutions = Array.from(new Set(videoFormats.map(f => f.resolution))).sort((a: any, b: any) => {
    const resA = parseInt(String(a)) || 0;
    const resB = parseInt(String(b)) || 0;
    return resB - resA;
  });

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-orange-500/30">
      {/* Background ambient glow */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-600/10 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/10 blur-[120px] rounded-full" />
      </div>

      <main className="relative max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <header className="text-center mb-16">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1 bg-white/5 border border-white/10 rounded-full mb-6"
          >
            <span className="w-2 h-2 bg-orange-500 rounded-full animate-pulse" />
            <span className="text-xs font-medium tracking-wider uppercase text-white/60">Multi-Platform Extraction</span>
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-7xl font-black tracking-tighter mb-6 bg-gradient-to-b from-white to-white/60 bg-clip-text text-transparent"
          >
            OMNIDOWNLOAD
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-white/40 text-lg max-w-xl mx-auto"
          >
            Extract high-resolution videos and high-fidelity audio from your favorite social media platforms instantly.
          </motion.p>
        </header>

        {/* Ad Space - Top Banner */}
        <div className="mb-12 flex justify-center">
          <div className="w-full max-w-[728px] h-[90px] bg-white/5 border border-dashed border-white/10 flex items-center justify-center relative group overflow-hidden rounded-xl">
             <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
             <span className="text-[10px] uppercase tracking-widest text-white/20 font-bold">Advertisement - 728x90</span>
             {/* <ins className="adsbygoogle" style={{ display: 'block' }} data-ad-client="ca-pub-xxxx" data-ad-slot="xxxx" /> */}
          </div>
        </div>

        {/* Search Engine */}
        <section className="mb-12">
          <form onSubmit={handleExtract} className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-orange-500 to-blue-500 rounded-2xl blur opacity-20 group-focus-within:opacity-40 transition duration-500" />
            <div className="relative flex bg-[#0d0d0d] rounded-2xl overflow-hidden border border-white/10 shadow-2xl">
                <div className="flex-1 px-6 py-4 flex items-center">
                    <Search className="w-5 h-5 text-white/20 mr-4" />
                    <input
                        type="text"
                        placeholder="Paste video URL from TikTok, Instagram, YouTube..."
                        className="bg-transparent w-full outline-none text-white placeholder:text-white/20 font-medium"
                        value={url}
                        onChange={(e) => setUrl(e.target.value)}
                    />
                </div>
                <button
                    type="submit"
                    disabled={loading || !url}
                    className="bg-white text-black px-8 font-bold hover:bg-orange-500 hover:text-white transition-colors flex items-center gap-2 disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-black"
                >
                    {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                    <span>EXTRACT</span>
                </button>
            </div>
          </form>
          
          <div className="mt-4 flex flex-wrap gap-4 justify-center text-[10px] text-white/30 font-bold tracking-widest uppercase">
            <span className="flex items-center gap-1"><Video className="w-3 h-3" /> 4K SUPPORT</span>
            <span className="flex items-center gap-1"><Music className="w-3 h-3" /> MP3 EXTRACTION</span>
            <span className="flex items-center gap-1"><AlertCircle className="w-3 h-3" /> NO WATERMARK</span>
          </div>
        </section>

        {/* Results Area */}
        <AnimatePresence mode="wait">
            {error && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 flex flex-col gap-2 mb-10"
                >
                    <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 flex-shrink-0" />
                        <p className="text-sm font-bold uppercase tracking-wider">{error}</p>
                    </div>
                    <p className="text-[10px] opacity-60 ml-8 italic">
                        Tip: If you see "Sign in to confirm you're not a bot", YouTube has flagged our server IP. To fix this, export your YouTube cookies in Netscape format and paste them into the <code>cookies.txt</code> file in the project directory.
                    </p>
                </motion.div>
            )}

            {metadata && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 20 }}
                    className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-16"
                >
                    {/* Media Info */}
                    <div className="md:col-span-5">
                        <div className="relative aspect-video rounded-2xl overflow-hidden border border-white/10 group">
                            <img src={metadata.thumbnail} alt={metadata.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                                <div className="flex items-center gap-2 text-xs font-bold drop-shadow-lg">
                                    <Clock className="w-3 h-3 text-orange-500" />
                                    <span>{metadata.duration_string || 'Live'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-xs font-bold drop-shadow-lg">
                                    <User className="w-3 h-3 text-blue-500" />
                                    <span className="truncate max-w-[100px]">{metadata.uploader}</span>
                                </div>
                            </div>
                        </div>
                        <h2 className="mt-6 text-xl font-bold leading-tight line-clamp-2 uppercase tracking-tight italic">
                            {metadata.title}
                        </h2>
                    </div>

                    {/* Download Options */}
                    <div className="md:col-span-7 space-y-6">
                        {/* Video Formats */}
                        <div>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="flex items-center gap-2 text-[10px] font-black tracking-widest text-white/40 uppercase">
                                    <Video className="w-3 h-3" /> Select Video Quality
                                </h3>
                                <span className="text-[9px] text-white/20 font-mono">ALL AVAILABLE FORMATS</span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                {videoFormats.length > 0 ? videoFormats.map((format, idx) => (
                                    <button
                                        key={idx}
                                        disabled={!!downloadingId}
                                        onClick={() => downloadFile(format.url, format.ext, metadata.title, format.id)}
                                        className="group relative overflow-hidden flex items-center justify-between p-4 bg-white/5 border border-white/10 rounded-xl hover:bg-white hover:text-black transition-all duration-300 disabled:opacity-50"
                                    >
                                        {downloadingId === format.id && (
                                            <div 
                                                className="absolute bottom-0 left-0 h-1 bg-orange-500 transition-all duration-300"
                                                style={{ width: `${downloadProgress}%` }}
                                            />
                                        )}
                                        <div className="text-left relative z-10">
                                            <p className="text-xs font-black uppercase tracking-wider">{format.resolution}</p>
                                            <p className="text-[9px] opacity-60 uppercase font-mono">
                                                {format.quality ? `${format.quality} • ` : ''}
                                                {format.ext}
                                                {format.filesize ? ` • ${(format.filesize / (1024 * 1024)).toFixed(1)}MB` : ''}
                                            </p>
                                        </div>
                                        {downloadingId === format.id ? (
                                            <div className="text-[10px] font-bold z-10">{downloadProgress}%</div>
                                        ) : (
                                            <Download className="w-4 h-4 transform group-hover:translate-y-0.5 transition-transform z-10" />
                                        )}
                                    </button>
                                )) : <div className="col-span-2 text-white/20 text-xs italic">No video formats detected.</div>}
                            </div>
                        </div>

                        {/* Audio Formats */}
                        <div>
                           <h3 className="flex items-center gap-2 text-[10px] font-black tracking-widest text-white/40 uppercase mb-4">
                                <Music className="w-3 h-3" /> Audio Only (MP3/M4A)
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {audioFormats.length > 0 ? audioFormats.map((format, idx) => (
                                    <button
                                        key={idx}
                                        disabled={!!downloadingId}
                                        onClick={() => downloadFile(format.url, format.ext, metadata.title, format.id)}
                                        className="group relative overflow-hidden flex items-center justify-between p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl hover:bg-orange-500 hover:text-white transition-all duration-300 disabled:opacity-50"
                                    >
                                        {downloadingId === format.id && (
                                            <div 
                                                className="absolute bottom-0 left-0 h-1 bg-white transition-all duration-300"
                                                style={{ width: `${downloadProgress}%` }}
                                            />
                                        )}
                                        <div className="text-left relative z-10">
                                            <p className="text-xs font-black uppercase tracking-wider">AUDIO ({format.ext.toUpperCase()})</p>
                                            <p className="text-[9px] opacity-60 uppercase font-mono">
                                                {format.quality || 'Standard Quality'}
                                                {format.filesize ? ` • ${(format.filesize / (1024 * 1024)).toFixed(1)}MB` : ''}
                                            </p>
                                        </div>
                                        {downloadingId === format.id ? (
                                            <div className="text-[10px] font-bold z-10">{downloadProgress}%</div>
                                        ) : (
                                            <Music className="w-4 h-4 z-10" />
                                        )}
                                    </button>
                                )) : <div className="col-span-2 text-white/20 text-xs italic">No dedicated audio formats detected.</div>}
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

        {/* SEO Information & FAQ Section */}
        <section className="mt-24 border-t border-white/10 pt-16">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                <div>
                    <h2 className="text-3xl font-black tracking-tighter mb-8 italic">WHY OMNIDOWNLOAD?</h2>
                    <p className="text-white/40 leading-relaxed mb-6">
                        OmniDownload is the ultimate tool for social media enthusiasts and content creators. Our platform provides a seamless experience for downloading videos from major social networks with precision and speed.
                    </p>
                    <ul className="space-y-4 text-sm font-medium">
                        <li className="flex items-center gap-3">
                            <span className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
                            <span>Download videos in 4K, 1080p, 720p, and more.</span>
                        </li>
                        <li className="flex items-center gap-3">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                            <span>Convert high-quality videos to MP3 audio instantly.</span>
                        </li>
                        <li className="flex items-center gap-3">
                            <span className="w-1.5 h-1.5 bg-orange-500 rounded-full" />
                            <span>Supports TikTok, Instagram Reels, YouTube, X (Twitter), and Facebook.</span>
                        </li>
                        <li className="flex items-center gap-3">
                            <span className="w-1.5 h-1.5 bg-blue-500 rounded-full" />
                            <span>No watermark on TikTok and Instagram downloads.</span>
                        </li>
                    </ul>
                </div>

                <div className="space-y-8">
                    <h2 className="text-3xl font-black tracking-tighter mb-8 italic">FAQ</h2>
                    <div className="space-y-6">
                         <div>
                            <h4 className="text-xs font-black tracking-[0.2em] text-orange-500 uppercase mb-2">Is OmniDownload free?</h4>
                            <p className="text-white/40 text-sm leading-relaxed">Yes, OmniDownload is 100% free to use. We don't require any subscriptions or accounts.</p>
                         </div>
                         <div>
                            <h4 className="text-xs font-black tracking-[0.2em] text-blue-500 uppercase mb-2">Can I download private videos?</h4>
                            <p className="text-white/40 text-sm leading-relaxed">Our system can extract some restricted content if you provide the necessary session cookies in our backend configuration, though it primarily supports public links.</p>
                         </div>
                         <div>
                            <h4 className="text-xs font-black tracking-[0.2em] text-orange-500 uppercase mb-2">How do I download 4K videos?</h4>
                            <p className="text-white/40 text-sm leading-relaxed">If the original video is uploaded in 4K, our extractor will automatically list the 4K resolution option in the video quality selector.</p>
                         </div>
                    </div>
                </div>
            </div>

            <div className="mt-16 p-8 bg-white/[0.02] border border-white/5 rounded-2xl">
                 <h3 className="text-sm font-black tracking-widest text-center mb-6 uppercase">Supported Platforms</h3>
                 <div className="flex flex-wrap justify-center gap-8 opacity-40 grayscale group-hover:grayscale-0 transition-all duration-700">
                    <span className="font-black text-xl tracking-tighter italic">YouTube</span>
                    <span className="font-black text-xl tracking-tighter italic">Instagram</span>
                    <span className="font-black text-xl tracking-tighter italic">TikTok</span>
                    <span className="font-black text-xl tracking-tighter italic">Facebook</span>
                    <span className="font-black text-xl tracking-tighter italic">X / Twitter</span>
                 </div>
            </div>
        </section>

        {/* Ad Space - Native Bottom */}
        <AnimatePresence>
            {metadata && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-20 border-t border-white/10 pt-12"
                >
                    <div className="bg-white/[0.02] rounded-2xl p-8 border border-white/5">
                        <div className="flex items-center justify-between mb-8">
                            <span className="text-[10px] font-black tracking-[0.2em] text-white/20 uppercase">Featured Content</span>
                            <span className="text-[9px] text-white/10 italic">Sponsored</span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {[1, 2, 3].map(i => (
                                <div key={i} className="space-y-3 cursor-pointer group">
                                    <div className="aspect-[4/3] bg-white/5 border border-white/10 rounded-xl overflow-hidden relative">
                                        <div className="absolute inset-0 flex items-center justify-center opacity-10">
                                            <Play className="w-12 h-12" />
                                        </div>
                                    </div>
                                    <div className="h-2 w-2/3 bg-white/10 rounded" />
                                    <div className="h-2 w-full bg-white/5 rounded" />
                                </div>
                            ))}
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>

        {/* Footer */}
        <footer className="mt-32 pb-12 border-t border-white/5 pt-12 flex flex-col md:flex-row items-center justify-between gap-6 opacity-30 text-[10px] font-bold tracking-[0.3em] uppercase">
             <div className="flex items-center gap-6">
                <a href="#" className="hover:text-white transition-colors">Privacy</a>
                <a href="#" className="hover:text-white transition-colors">Terms</a>
                <a href="#" className="hover:text-white transition-colors">API</a>
             </div>
             <div className="flex items-center gap-2">
                <span>© 2026 OMNIDOWNLOAD</span>
                <span className="w-1 h-1 bg-white/50 rounded-full" />
                <span className="flex items-center gap-1 font-mono tracking-normal">STABLE <ExternalLink className="w-3 h-3" /></span>
             </div>
        </footer>
      </main>
    </div>
  );
}
