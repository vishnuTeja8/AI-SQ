"use client";

import { useState } from 'react';

export default function Upload({ onUploadSuccess }: { onUploadSuccess: (id: string) => void }) {
    const [mode, setMode] = useState<'file' | 'youtube'>('youtube');
    const [dragActive, setDragActive] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [youtubeUrl, setYoutubeUrl] = useState('');

    const handleDrag = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFile(e.dataTransfer.files[0]);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        e.preventDefault();
        if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
        }
    };

    const handleFile = async (file: File) => {
        setUploading(true);
        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await fetch("http://localhost:8000/upload", {
                method: "POST",
                body: formData,
            });
            if (!res.ok) throw new Error("Upload failed");
            const data = await res.json();
            onUploadSuccess(data.id);
        } catch (error) {
            console.error(error);
            alert("Error uploading file");
        } finally {
            setUploading(false);
        }
    };

    const handleYoutubeSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!youtubeUrl.trim()) return;

        setUploading(true);
        try {
            const res = await fetch("http://localhost:8000/youtube", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ url: youtubeUrl }),
            });
            if (!res.ok) {
                const errorData = await res.json();
                throw new Error(errorData.detail || "Processing failed");
            }
            const data = await res.json();
            onUploadSuccess(data.id);
        } catch (error: any) {
            console.error(error);
            alert(error.message || "Error processing YouTube video");
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="w-full max-w-xl mx-auto mt-10">
            {/* Mode Toggle */}
            <div className="flex space-x-1 bg-slate-800/50 p-1 rounded-lg mb-6">
                <button
                    onClick={() => setMode('youtube')}
                    className={`flex-1 py-2.5 text-sm font-medium rounded-md transition-all ${mode === 'youtube'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                        }`}
                >
                    🔗 YouTube URL
                </button>
                <button
                    onClick={() => setMode('file')}
                    className={`flex-1 py-2.5 text-sm font-medium rounded-md transition-all ${mode === 'file'
                        ? 'bg-blue-600 text-white shadow-lg'
                        : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                        }`}
                >
                    📁 Upload File
                </button>
            </div>

            {/* YouTube URL Input */}
            {mode === 'youtube' && (
                <form onSubmit={handleYoutubeSubmit} className="space-y-4">
                    <div className="relative">
                        <input
                            type="text"
                            value={youtubeUrl}
                            onChange={(e) => setYoutubeUrl(e.target.value)}
                            placeholder="Paste YouTube URL here..."
                            className="w-full px-4 py-4 bg-slate-800/50 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            disabled={uploading}
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={uploading || !youtubeUrl.trim()}
                        className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {uploading ? (
                            <span className="flex items-center justify-center gap-2">
                                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                Processing...
                            </span>
                        ) : (
                            'Analyze Video'
                        )}
                    </button>
                    <p className="text-center text-sm text-slate-500">
                        Supports youtube.com/watch, youtu.be, and embed links
                    </p>
                </form>
            )}

            {/* File Upload */}
            {mode === 'file' && (
                <div
                    className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-colors ${dragActive ? "border-blue-500 bg-blue-50/5" : "border-slate-700 bg-slate-900/50"
                        }`}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                >
                    <input
                        type="file"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={handleChange}
                        accept="video/*"
                    />
                    <div className="flex flex-col items-center justify-center space-y-4">
                        <div className="p-4 bg-slate-800 rounded-full">
                            <svg className="w-8 h-8 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                            </svg>
                        </div>
                        <div className="text-slate-300">
                            <span className="font-semibold text-blue-400">Click to upload</span> or drag and drop
                        </div>
                        <p className="text-sm text-slate-500">MP4, MOV, AVI up to 500MB</p>
                    </div>

                    {uploading && (
                        <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center rounded-lg">
                            <div className="text-white flex items-center gap-2">
                                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                                Uploading...
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
