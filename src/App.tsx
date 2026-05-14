/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, RefreshCw, Sparkles, Download, Clock, Zap, ChevronRight, Share2, History, Maximize2, RotateCcw, Sliders, Palette } from 'lucide-react';
import { ERAS } from './constants';
import { Era, Scene } from './types';
import { generateTimeTravelPortrait } from './services/geminiService';

export default function App() {
  const [scene, setScene] = useState<Scene>('camera');
  const [selectedEra, setSelectedEra] = useState<Era | null>(null);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [adjustedImage, setAdjustedImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string>('');

  // Adjustment State
  const [scale, setScale] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [filter, setFilter] = useState({ brightness: 1, contrast: 1, sepia: 0, warmth: 0 });

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const adjustCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (scene === 'camera') {
      startCamera();
    }
  }, [scene]);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 1280 },
          height: { ideal: 720 }
        } 
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      setError('Could not access camera. Please ensure permissions are granted.');
      console.error(err);
    }
  };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context && videoRef.current.videoWidth > 0) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        // Using jpeg with lower quality to reduce payload size and potential INVALID_ARGUMENT errors
        const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.8);
        setCapturedImage(dataUrl);
        setScene('review');
        
        // Stop stream safely
        if (videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject;
          if (stream instanceof MediaStream) {
            stream.getTracks().forEach(track => {
              track.stop();
              // Remove listener if any (good practice)
              track.enabled = false;
            });
          }
          videoRef.current.srcObject = null;
        }
      }
    }
  };

  const finalizeAdjustment = () => {
    if (!capturedImage || !adjustCanvasRef.current) return;
    
    const canvas = adjustCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      // Apply CSS-like filters manually to the canvas context
      ctx.filter = `brightness(${filter.brightness}) contrast(${filter.contrast}) sepia(${filter.sepia})`;
      
      ctx.save();
      ctx.translate(canvas.width / 2 + position.x, canvas.height / 2 + position.y);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();
      
      const finalImage = canvas.toDataURL('image/jpeg', 0.8);
      setAdjustedImage(finalImage);
      
      // We don't call handleTravel here directly because we want the UI transition first
      setScene('processing');
      handleTravel(finalImage);
    };
    img.src = capturedImage;
  };

  const handleTravel = async (finalBase64?: string) => {
    const imgToSend = finalBase64 || adjustedImage || capturedImage;
    if (!imgToSend || (!selectedEra && !isCustom)) return;
    
    if (isCustom && !customPrompt.trim()) {
      setError('Please describe your temporal destination.');
      return;
    }

    if (scene !== 'processing') setScene('processing');
    setResultImage(null);
    setError(null);
    
    const statuses = [
      'Calibrating temporal displacement...',
      'Analyzing facial topology...',
      'Mapping historical context...',
      'Synthesizing period-accurate textures...',
      'Finalizing temporal insertion...'
    ];

    let statusIndex = 0;
    const statusInterval = setInterval(() => {
      setStatus(statuses[statusIndex]);
      statusIndex = (statusIndex + 1) % statuses.length;
    }, 2000);

    try {
      const finalPrompt = isCustom ? customPrompt : selectedEra!.prompt;
      // Inject blending instructions into the prompt for better AI merging
      const blendingPrompt = `${finalPrompt}. The lighting on the person's face should perfectly match the historical scene's atmosphere. Skin tones should blend naturally with the environment.`;
      
      const result = await generateTimeTravelPortrait(imgToSend, blendingPrompt);
      setResultImage(result);
      setScene('result');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Transformation failed. The Chronos engine encountered an anomaly.');
      setScene('review');
    } finally {
      clearInterval(statusInterval);
    }
  };

  const reset = () => {
    setCapturedImage(null);
    setAdjustedImage(null);
    setResultImage(null);
    setSelectedEra(null);
    setIsCustom(false);
    setCustomPrompt('');
    setScale(1);
    setRotation(0);
    setPosition({ x: 0, y: 0 });
    setFilter({ brightness: 1, contrast: 1, sepia: 0, warmth: 0 });
    setScene('camera');
  };

  const downloadImage = () => {
    if (!resultImage) return;
    const link = document.createElement('a');
    link.href = resultImage;
    link.download = `chronos_travel_${isCustom ? 'custom' : selectedEra?.id || 'result'}.png`;
    link.click();
  };

  const shareCreation = async () => {
    if (!resultImage) return;

    const message = `Check out my photo from the ${isCustom ? 'Paradox' : selectedEra?.name} era! Generated by Chronos Booth. #ChronosBooth #TimeTravel #AI`;
    
    if (navigator.share) {
      try {
        const res = await fetch(resultImage);
        const blob = await res.blob();
        const file = new File([blob], 'chronos_travel.png', { type: 'image/png' });
        
        await navigator.share({
          files: [file],
          title: 'Chronos Booth Creation',
          text: message,
        });
      } catch (err) {
        console.error('Error sharing:', err);
      }
    } else {
      const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}`;
      window.open(twitterUrl, '_blank');
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] text-[#E4E3E0] font-sans selection:bg-[#FFD700] selection:text-black">
      {/* Background Grid */}
      <div className="fixed inset-0 pointer-events-none opacity-10" 
           style={{ backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)', backgroundSize: '32px 32px' }} />
      
      {/* Header */}
      <header className="relative z-10 border-b border-[#333] p-6 flex justify-between items-center bg-[#111]/80 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FFD700] flex items-center justify-center rounded-sm">
            <History className="text-black w-6 h-6" />
          </div>
          <div>
            <h1 className="font-mono text-xl font-bold tracking-tighter uppercase">Chronos Booth</h1>
            <p className="text-[10px] text-[#888] font-mono tracking-widest uppercase">System v2.4.0-Stable</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-[10px] font-mono text-[#888]">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            CORE ONLINE
          </span>
          <span className="hidden sm:block">TEMPORAL SYNC: OCTA-12</span>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto p-6 md:p-12">
        <AnimatePresence mode="wait">
          {scene === 'camera' && (
            <motion.div 
              key="camera"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-12"
            >
              <div className="relative aspect-[4/3] bg-black rounded-sm overflow-hidden border border-[#333] shadow-2xl group">
                <video 
                  ref={videoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover grayscale brightness-110 contrast-125 transition-all group-hover:grayscale-0"
                />
                <div className="absolute inset-0 border-[20px] border-transparent group-hover:border-white/5 transition-all" />
                <div className="absolute top-4 left-4 font-mono text-[10px] text-white/50 bg-black/40 px-2 py-1 backdrop-blur-sm">
                  LIVE_FEED // VIEWPORT_B
                </div>
                
                <canvas ref={canvasRef} className="hidden" />

                <div className="absolute inset-x-0 bottom-8 flex justify-center">
                  <button 
                    onClick={capturePhoto}
                    className="group relative w-20 h-20 bg-white rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-[0_0_30px_rgba(255,255,255,0.3)]"
                  >
                    <div className="w-[calc(100%-8px)] h-[calc(100%-8px)] border-2 border-black rounded-full" />
                    <Camera className="absolute text-black w-8 h-8" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col justify-center gap-8">
                <div className="space-y-4">
                  <h2 className="text-5xl font-bold tracking-tight leading-[0.9]">STEP INTO<br/><span className="text-[#FFD700]">HISTORY.</span></h2>
                  <p className="text-[#888] max-w-md italic font-serif text-lg leading-relaxed">
                    Our neural temporal engine analyzes your biological markers to synthesize a period-accurate displacement image.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: 'Latency', value: '42ms' },
                    { label: 'Flux', value: '1.21GW' },
                    { label: 'Resolution', value: '4K-GEN' },
                    { label: 'Stability', value: '99.8%' }
                  ].map(stat => (
                    <div key={stat.label} className="border border-[#333] p-4 font-mono">
                      <div className="text-[10px] text-[#888] uppercase mb-1">{stat.label}</div>
                      <div className="text-xl font-bold">{stat.value}</div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {scene === 'review' && (
            <motion.div 
              key="review"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="space-y-12"
            >
              <div className="flex flex-col md:flex-row gap-12 items-start">
                <div className="w-full md:w-1/3 shrink-0">
                  <div className="relative aspect-[3/4] bg-black rounded-sm overflow-hidden border border-[#333]">
                    <img src={capturedImage!} alt="Captured" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <button 
                      onClick={() => setScene('camera')}
                      className="absolute top-4 right-4 p-2 bg-black/60 backdrop-blur-md rounded-full hover:bg-white hover:text-black transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                    </button>
                    <div className="absolute top-4 left-4 bg-[#FFD700] text-black px-2 py-1 text-[10px] font-bold font-mono">
                      SUBJECT 01A
                    </div>
                  </div>
                </div>

                <div className="flex-1 space-y-8">
                  <header>
                    <div className="text-[10px] font-mono text-[#888] uppercase tracking-[0.2em] mb-2 font-bold">Select Destination</div>
                    <h2 className="text-4xl font-bold tracking-tight">WHERE SHALL WE GO?</h2>
                  </header>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 h-[400px] overflow-y-auto pr-4 scrollbar-thin scrollbar-thumb-[#333]">
                    {ERAS.map((era) => (
                      <button
                        key={era.id}
                        onClick={() => { setSelectedEra(era); setIsCustom(false); }}
                        className={`group relative p-6 border text-left transition-all hover:bg-[#1a1a1a] ${
                          selectedEra?.id === era.id && !isCustom
                            ? 'border-[#FFD700] bg-[#1a1a1a]' 
                            : 'border-[#333] grayscale hover:grayscale-0'
                        }`}
                      >
                        <div className="flex justify-between items-start mb-4">
                          <div className="text-[10px] font-mono bg-[#333] px-2 py-0.5 rounded-sm">{era.year}</div>
                          {selectedEra?.id === era.id && !isCustom && <Zap className="w-4 h-4 text-[#FFD700] fill-[#FFD700]" />}
                        </div>
                        <h3 className="text-xl font-bold mb-2 group-hover:text-[#FFD700] transition-colors">{era.name}</h3>
                        <p className="text-[11px] text-[#888] leading-tight">{era.description}</p>
                      </button>
                    ))}
                    
                    <button
                      onClick={() => { setIsCustom(true); setSelectedEra(null); }}
                      className={`group relative p-6 border text-left transition-all hover:bg-[#1a1a1a] ${
                        isCustom 
                          ? 'border-[#FFD700] bg-[#1a1a1a]' 
                          : 'border-[#333] grayscale hover:grayscale-0'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-4">
                        <div className="text-[10px] font-mono bg-[#333] px-2 py-0.5 rounded-sm">????</div>
                        {isCustom && <Sparkles className="w-4 h-4 text-[#FFD700] fill-[#FFD700]" />}
                      </div>
                      <h3 className="text-xl font-bold mb-2 group-hover:text-[#FFD700] transition-colors">PARADOX</h3>
                      <p className="text-[11px] text-[#888] leading-tight">Describe your own historical anomaly or future vision.</p>
                    </button>
                  </div>

                  {isCustom && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="space-y-4"
                    >
                      <label className="block text-[10px] font-mono text-[#888] uppercase font-bold">Temporal Specification</label>
                      <textarea 
                        value={customPrompt}
                        onChange={(e) => setCustomPrompt(e.target.value)}
                        placeholder="I want to be a cyberpunk hacker in Neo-Tokyo 2150, wearing chrome armor and goggles..."
                        className="w-full bg-black border border-[#333] p-4 font-mono text-sm focus:border-[#FFD700] outline-none min-h-[100px] resize-none"
                      />
                    </motion.div>
                  )}

                  {error && (
                    <div className="p-4 bg-red-900/20 border border-red-900 text-red-500 text-sm font-mono">
                      {error}
                    </div>
                  )}

                  <button
                    disabled={!selectedEra && !isCustom}
                    onClick={() => setScene('adjust')}
                    className="w-full py-5 bg-[#FFD700] text-black font-mono font-bold text-lg uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#ffe033] transition-colors flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(255,215,0,0.2)]"
                  >
                    Adjust Alignment <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {scene === 'adjust' && (
            <motion.div 
              key="adjust"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="flex flex-col lg:flex-row gap-8">
                <div className="w-full lg:w-2/3">
                  <div className="relative aspect-[4/3] bg-black rounded-sm overflow-hidden border border-[#333] flex items-center justify-center">
                    <motion.img 
                      src={capturedImage!}
                      style={{ 
                        scale, 
                        rotate: rotation,
                        x: position.x,
                        y: position.y,
                        filter: `brightness(${filter.brightness}) contrast(${filter.contrast}) sepia(${filter.sepia})`
                      }}
                      className="w-full h-full object-contain pointer-events-none"
                    />
                    <div className="absolute inset-0 pointer-events-none border border-white/20">
                      {/* Alignment Grid Overlay */}
                      <div className="absolute inset-x-0 top-1/3 h-[1px] bg-white/10" />
                      <div className="absolute inset-x-0 top-2/3 h-[1px] bg-white/10" />
                      <div className="absolute inset-y-0 left-1/3 w-[1px] bg-white/10" />
                      <div className="absolute inset-y-0 left-2/3 w-[1px] bg-white/10" />
                      {/* Face Target */}
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-44 border-2 border-[#FFD700]/40 rounded-[60px]" />
                    </div>
                    <canvas ref={adjustCanvasRef} className="hidden" />
                  </div>
                </div>

                <div className="flex-1 space-y-6">
                  <div>
                    <h3 className="font-mono text-[10px] text-[#888] uppercase tracking-widest mb-4 font-bold flex items-center gap-2">
                      <Maximize2 className="w-3 h-3" /> Spatial Calibration
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-[10px] font-mono mb-1">
                          <span>SCALE</span>
                          <span>{scale.toFixed(2)}x</span>
                        </div>
                        <input type="range" min="0.5" max="3" step="0.01" value={scale} onChange={(e) => setScale(parseFloat(e.target.value))} className="w-full h-1 bg-[#222] appearance-none cursor-pointer accent-[#FFD700]" />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-mono mb-1">
                          <span>ROTATION</span>
                          <span>{rotation}°</span>
                        </div>
                        <input type="range" min="-180" max="180" step="1" value={rotation} onChange={(e) => setRotation(parseInt(e.target.value))} className="w-full h-1 bg-[#222] appearance-none cursor-pointer accent-[#FFD700]" />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-mono mb-1">
                          <span>OFFSET X</span>
                          <span>{position.x}px</span>
                        </div>
                        <input type="range" min="-500" max="500" step="1" value={position.x} onChange={(e) => setPosition({...position, x: parseInt(e.target.value)})} className="w-full h-1 bg-[#222] appearance-none cursor-pointer accent-[#FFD700]" />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-mono mb-1">
                          <span>OFFSET Y</span>
                          <span>{position.y}px</span>
                        </div>
                        <input type="range" min="-500" max="500" step="1" value={position.y} onChange={(e) => setPosition({...position, y: parseInt(e.target.value)})} className="w-full h-1 bg-[#222] appearance-none cursor-pointer accent-[#FFD700]" />
                      </div>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#333]">
                    <h3 className="font-mono text-[10px] text-[#888] uppercase tracking-widest mb-4 font-bold flex items-center gap-2">
                      <Palette className="w-3 h-3" /> Neural Blending (Filters)
                    </h3>
                    <div className="space-y-4">
                      <div>
                        <div className="flex justify-between text-[10px] font-mono mb-1">
                          <span>BRIGHTNESS</span>
                          <span>{filter.brightness}x</span>
                        </div>
                        <input type="range" min="0.5" max="2" step="0.1" value={filter.brightness} onChange={(e) => setFilter({...filter, brightness: parseFloat(e.target.value)})} className="w-full h-1 bg-[#222] appearance-none cursor-pointer accent-[#FFD700]" />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-mono mb-1">
                          <span>COHERENCE (CONTRAST)</span>
                          <span>{filter.contrast}x</span>
                        </div>
                        <input type="range" min="0.5" max="2" step="0.1" value={filter.contrast} onChange={(e) => setFilter({...filter, contrast: parseFloat(e.target.value)})} className="w-full h-1 bg-[#222] appearance-none cursor-pointer accent-[#FFD700]" />
                      </div>
                      <div>
                        <div className="flex justify-between text-[10px] font-mono mb-1">
                          <span>TONAL BLEND (SEPIA)</span>
                          <span>{Math.round(filter.sepia * 100)}%</span>
                        </div>
                        <input type="range" min="0" max="1" step="0.1" value={filter.sepia} onChange={(e) => setFilter({...filter, sepia: parseFloat(e.target.value)})} className="w-full h-1 bg-[#222] appearance-none cursor-pointer accent-[#FFD700]" />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-4 pt-4">
                    <button 
                      onClick={() => { setScale(1); setRotation(0); setPosition({x:0, y:0}); setFilter({brightness:1, contrast:1, sepia:0, warmth:0}); }}
                      className="flex-1 py-3 border border-[#333] font-mono text-[10px] uppercase tracking-widest hover:bg-[#222]"
                    >
                      Reset
                    </button>
                    <button 
                      onClick={finalizeAdjustment}
                      className="flex-[2] py-3 bg-[#FFD700] text-black font-mono font-bold text-sm uppercase tracking-widest hover:bg-[#ffe033]"
                    >
                      Commence Travel
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {scene === 'processing' && (
            <motion.div 
              key="processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center min-h-[60vh] py-20"
            >
              <div className="relative w-48 h-48 mb-12">
                <motion.div 
                  className="absolute inset-0 border-2 border-[#FFD700] rounded-full"
                  animate={{ scale: [1, 1.2, 1], opacity: [1, 0, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
                <motion.div 
                  className="absolute inset-4 border border-[#FFD700]/50 rounded-full"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Clock className="w-12 h-12 text-[#FFD700] animate-pulse" />
                </div>
              </div>
              
              <div className="text-center space-y-4">
                <div className="font-mono text-xs text-[#888] tracking-[0.3em] uppercase">Processing Temporal Stream</div>
                <div className="text-2xl font-bold font-mono h-8">{status}</div>
                
                <div className="w-64 h-1 bg-[#222] mx-auto rounded-full overflow-hidden">
                  <motion.div 
                    className="h-full bg-[#FFD700]"
                    animate={{ x: [-256, 256] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                  />
                </div>
              </div>
            </motion.div>
          )}

          {scene === 'result' && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30 }}
              className="flex flex-col lg:flex-row gap-12 items-center"
            >
              <div className="relative group w-full lg:w-2/3 max-w-2xl">
                <div className="absolute -inset-1 bg-gradient-to-r from-[#FFD700] via-white to-[#FFD700] rounded-sm blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative aspect-[3/4] bg-black rounded-sm overflow-hidden border border-[#333] shadow-2xl">
                  <img src={resultImage!} alt="Result" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  
                  <div className="absolute top-6 left-6 flex flex-col gap-2">
                    <div className="bg-black/60 backdrop-blur-md px-3 py-1 flex items-center gap-2 border border-white/10">
                      <History className="w-4 h-4 text-[#FFD700]" />
                      <span className="font-mono text-[10px] font-bold tracking-tight">
                        {isCustom ? "PARADOX" : selectedEra?.name} // {isCustom ? "UNKNOWN" : selectedEra?.year}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex-1 w-full space-y-8">
                <div className="space-y-4">
                  <div className="font-mono text-[10px] text-[#FFD700] border border-[#FFD700] w-fit px-2 py-0.5 uppercase font-bold">Extraction Successful</div>
                  <h2 className="text-5xl font-bold tracking-tight leading-[0.9]">
                    YOU IN {isCustom ? "A" : "THE"} <span className="text-[#FFD700]">{isCustom ? "NEW" : selectedEra?.name.split(' ')[0]}</span> AGE
                  </h2>
                  <p className="text-[#888] font-serif text-lg leading-relaxed italic">
                    The neural reconfiguration is complete. Your biological essence has been synthesized into the {isCustom ? "requested anomaly" : selectedEra?.name + " era"}.
                  </p>
                </div>

                <div className="space-y-3">
                  <button 
                    onClick={downloadImage}
                    className="w-full py-4 bg-white text-black font-mono font-bold uppercase tracking-widest hover:bg-[#e0e0e0] transition-colors flex items-center justify-center gap-3"
                  >
                    <Download className="w-5 h-5" /> Archive Transmission
                  </button>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={shareCreation}
                      className="py-4 border border-[#FFD700]/30 text-[#FFD700] hover:bg-[#FFD700]/10 font-mono text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                      title="Share to social media"
                    >
                      <Share2 className="w-4 h-4" /> Share Creation
                    </button>
                    <button 
                      onClick={handleTravel}
                      className="py-4 border border-[#333] hover:bg-[#222] font-mono text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-2"
                      title="Re-generate using the same settings"
                    >
                      <RefreshCw className="w-4 h-4" /> Re-generate
                    </button>
                  </div>
                  <button 
                    onClick={reset}
                    className="w-full py-4 border border-[#333] font-mono text-xs uppercase tracking-widest hover:bg-[#222] transition-colors flex items-center justify-center gap-2"
                  >
                    <History className="w-4 h-4" /> New Jump
                  </button>
                </div>

                <div className="border-t border-[#333] pt-6 flex gap-6 grayscale opacity-50">
                  <div className="w-12 h-12 border border-white/20 flex items-center justify-center rounded-full">1.21</div>
                  <div className="w-12 h-12 border border-white/20 flex items-center justify-center rounded-full">GW</div>
                  <div className="w-12 h-12 border border-white/20 flex items-center justify-center rounded-full">SYNC</div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Info */}
      <footer className="fixed bottom-0 inset-x-0 p-4 font-mono text-[8px] text-[#444] flex justify-between pointer-events-none">
        <div>COORDINATES: 51.5074° N, 0.1278° W</div>
        <div>STABILITY: NOMINAL // CORE AT 2800K</div>
      </footer>
    </div>
  );
}

