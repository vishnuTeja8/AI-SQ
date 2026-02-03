"use client";

import { useState } from 'react';

interface Question {
    question: string;
    options: string[];
    answer: string;
    explanation?: string;
}

export default function Quiz({ questions }: { questions: Question[] }) {
    const [currentInfo, setCurrentInfo] = useState<{ [key: number]: string | null }>({});
    const [showResults, setShowResults] = useState(false);
    const [score, setScore] = useState(0);

    const handleSelect = (qIndex: number, option: string) => {
        if (showResults) return;
        setCurrentInfo({ ...currentInfo, [qIndex]: option });
    };

    const handleSubmit = () => {
        let newScore = 0;
        questions.forEach((q, idx) => {
            const selectedOption = currentInfo[idx];
            // Handle both "A" style answers and full option text answers
            if (selectedOption === q.answer ||
                (q.answer.length === 1 && q.options[q.answer.charCodeAt(0) - 65] === selectedOption)) {
                newScore++;
            }
        });
        setScore(newScore);
        setShowResults(true);
    };

    const handleRetry = () => {
        setCurrentInfo({});
        setShowResults(false);
        setScore(0);
    };

    const isCorrectOption = (q: Question, option: string, optIdx: number) => {
        // Handle both "A" style answers and full option text answers
        if (q.answer === option) return true;
        if (q.answer.length === 1) {
            const answerIdx = q.answer.charCodeAt(0) - 65; // A=0, B=1, etc.
            return optIdx === answerIdx;
        }
        return false;
    };

    if (!questions || questions.length === 0) {
        return (
            <div className="text-center py-12 bg-slate-800/30 rounded-xl border border-slate-700">
                <p className="text-slate-400">No quiz available for this video.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            {/* Progress indicator */}
            {!showResults && (
                <div className="flex items-center justify-between text-sm text-slate-400 mb-4">
                    <span>{Object.keys(currentInfo).length} of {questions.length} answered</span>
                    <span className="text-blue-400">{questions.length} questions</span>
                </div>
            )}

            {questions.map((q, idx) => (
                <div key={idx} className="bg-slate-800/50 p-6 rounded-xl border border-slate-700">
                    <h3 className="text-lg font-medium text-white mb-4">
                        <span className="text-blue-400 mr-2">Q{idx + 1}.</span>
                        {q.question}
                    </h3>
                    <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                            const isSelected = currentInfo[idx] === opt;
                            const isCorrect = isCorrectOption(q, opt, optIdx);
                            const optionLetter = String.fromCharCode(65 + optIdx); // A, B, C, D

                            let btnClass = "w-full text-left p-4 rounded-lg transition-all flex items-center gap-3 ";

                            if (showResults) {
                                if (isCorrect) {
                                    btnClass += "bg-green-600/20 border-2 border-green-500 text-green-100";
                                } else if (isSelected && !isCorrect) {
                                    btnClass += "bg-red-600/20 border-2 border-red-500 text-red-100";
                                } else {
                                    btnClass += "bg-slate-700/30 text-slate-500 border border-slate-600";
                                }
                            } else {
                                if (isSelected) {
                                    btnClass += "bg-blue-600 text-white border-2 border-blue-500";
                                } else {
                                    btnClass += "bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 border border-slate-600 hover:border-slate-500";
                                }
                            }

                            return (
                                <button
                                    key={optIdx}
                                    onClick={() => handleSelect(idx, opt)}
                                    className={btnClass}
                                    disabled={showResults}
                                >
                                    <span className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold ${isSelected && !showResults ? 'bg-white text-blue-600' :
                                            showResults && isCorrect ? 'bg-green-500 text-white' :
                                                showResults && isSelected ? 'bg-red-500 text-white' :
                                                    'bg-slate-600 text-slate-300'
                                        }`}>
                                        {optionLetter}
                                    </span>
                                    <span>{opt}</span>
                                    {showResults && isCorrect && (
                                        <span className="ml-auto text-green-400">✓</span>
                                    )}
                                    {showResults && isSelected && !isCorrect && (
                                        <span className="ml-auto text-red-400">✗</span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Show explanation after results */}
                    {showResults && q.explanation && (
                        <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/30 rounded-lg">
                            <p className="text-sm text-blue-300">
                                <span className="font-semibold">Explanation:</span> {q.explanation}
                            </p>
                        </div>
                    )}
                </div>
            ))}

            {/* Submit / Results */}
            {!showResults ? (
                <button
                    onClick={handleSubmit}
                    disabled={Object.keys(currentInfo).length < questions.length}
                    className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-600 disabled:to-slate-600 text-white font-bold py-4 px-6 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    Submit Answers
                </button>
            ) : (
                <div className="space-y-4">
                    <div className="p-6 bg-gradient-to-r from-blue-600/20 to-purple-600/20 rounded-xl border border-blue-500/30 text-center">
                        <h4 className="text-2xl font-bold text-white mb-2">
                            Score: {score} / {questions.length}
                        </h4>
                        <p className="text-slate-300">
                            {score === questions.length ? "🎉 Perfect score!" :
                                score >= questions.length * 0.7 ? "👍 Great job!" :
                                    score >= questions.length * 0.5 ? "📚 Keep learning!" :
                                        "💪 Keep practicing!"}
                        </p>
                    </div>
                    <button
                        onClick={handleRetry}
                        className="w-full bg-slate-700 hover:bg-slate-600 text-white font-medium py-3 px-6 rounded-xl transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            )}
        </div>
    );
}
