"use client";

import { useState, useEffect } from "react";
import Upload from "@/components/Upload";
import VideoResults from "@/components/VideoResults";

export default function Home() {
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoData, setVideoData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleUploadSuccess = (id: string) => {
    setVideoId(id);
    setLoading(true);
  };

  // Poll for status
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (videoId && !videoData) {
      interval = setInterval(async () => {
        try {
          const res = await fetch(`http://localhost:8000/videos/${videoId}`);
          if (res.ok) {
            const data = await res.json();
            if (data.status === "completed") {
              setVideoData(data);
              setLoading(false);
              clearInterval(interval);
            } else if (data.status === "failed") {
              alert("Processing failed");
              setVideoId(null);
              setLoading(false);
              clearInterval(interval);
            }
          }
        } catch (e) {
          console.error(e);
        }
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [videoId, videoData]);

  return (
    <main className="min-h-screen bg-[#0f172a] text-white p-4 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="mb-12 text-center space-y-4">
          <div className="inline-block p-3 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-500/20 border border-blue-500/30 mb-4">
            <h1 className="text-4xl md:text-6xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-400">
              AI Video Intel
            </h1>
          </div>
          <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto">
            Turn hour-long videos into summaries and interactive quizzes in seconds.
          </p>
        </header>

        {/* content */}
        {!videoId ? (
          <Upload onUploadSuccess={handleUploadSuccess} />
        ) : (
          <div>
            {loading || !videoData ? (
              <div className="text-center py-20">
                <div className="animate-spin w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-6"></div>
                <h3 className="text-xl font-semibold text-white">Analyzing Video...</h3>
                <p className="text-slate-400 mt-2">This may take a minute based on video length.</p>
              </div>
            ) : (
              <>
                <button
                  onClick={() => { setVideoId(null); setVideoData(null); }}
                  className="mb-6 flex items-center text-sm text-slate-400 hover:text-white transition-colors"
                >
                  ← Process another video
                </button>
                <VideoResults data={videoData} />
              </>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
