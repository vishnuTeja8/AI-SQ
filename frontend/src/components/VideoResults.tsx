"use client";

import { useState } from 'react';
import Quiz from './Quiz';

export default function VideoResults({ data }: { data: any }) {
    const [activeTab, setActiveTab] = useState<'summary' | 'points' | 'quiz'>('summary');

    if (!data) return null;

    // Handle key_points - could be array or JSON string
    const keyPoints = Array.isArray(data.key_points)
        ? data.key_points
        : (typeof data.key_points === 'string' ? JSON.parse(data.key_points) : []);

    // Handle quiz_data - could be array or JSON string
    const quizData = Array.isArray(data.quiz_data)
        ? data.quiz_data
        : (typeof data.quiz_data === 'string' ? JSON.parse(data.quiz_data) : []);

    return (
        <div className="mt-8 space-y-8 animate-in">
            {/* Video Header */}
            <div>
                <h2 className="text-2xl font-bold text-white mb-2">{data.filename}</h2>
                <p className="text-slate-400 text-sm">Processed on {new Date(data.upload_time).toLocaleDateString()}</p>
            </div>

            {/* Tabs */}
            <div className="flex space-x-1 bg-slate-800/50 p-1 rounded-lg">
                {['summary', 'points', 'quiz'].map((tab) => (
                    <button
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`flex-1 py-2.5 text-sm font-medium rounded-md transition-all ${activeTab === tab
                            ? 'bg-blue-600 text-white shadow-lg'
                            : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
                            }`}
                    >
                        {tab === 'summary' && '📝 '}
                        {tab === 'points' && '💡 '}
                        {tab === 'quiz' && '🎯 '}
                        {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                ))}
            </div>

            {/* Content */}
            <div className="min-h-[400px]">
                {activeTab === 'summary' && (
                    <div className="bg-slate-800/30 p-6 rounded-xl border border-slate-700">
                        <h3 className="text-lg font-semibold text-blue-400 mb-4">Summary</h3>
                        <p className="text-slate-300 leading-relaxed text-lg">{data.summary}</p>

                        {data.transcript && (
                            <div className="mt-8 pt-8 border-t border-slate-700">
                                <h3 className="text-lg font-semibold text-blue-400 mb-4">Transcript Preview</h3>
                                <p className="text-slate-400 text-sm max-h-60 overflow-y-auto whitespace-pre-wrap bg-slate-900/50 p-4 rounded-lg">
                                    {data.transcript.slice(0, 2000)}{data.transcript.length > 2000 ? '...' : ''}
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'points' && (
                    <div className="space-y-4">
                        {keyPoints.length > 0 ? (
                            keyPoints.map((point: string, idx: number) => (
                                <div key={idx} className="flex gap-4 bg-slate-800/30 p-4 rounded-xl border border-slate-700">
                                    <div className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-full bg-blue-500/10 text-blue-400 font-bold text-sm">
                                        {idx + 1}
                                    </div>
                                    <p className="text-slate-300">{point}</p>
                                </div>
                            ))
                        ) : (
                            <p className="text-slate-400 text-center py-8">No key points available.</p>
                        )}
                    </div>
                )}

                {activeTab === 'quiz' && (
                    <Quiz questions={quizData} />
                )}
            </div>
        </div>
    );
}
