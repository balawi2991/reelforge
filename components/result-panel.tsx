"use client";

import { useState, useEffect } from "react";
import { Download, X, Copy, Sparkles } from "lucide-react";
import { getJobStatus } from "@/lib/api";

interface ResultPanelProps {
  jobId: string;
  onClose: () => void;
  onGenerateNew: (data: any) => void;
}

export function ResultPanel({ jobId, onClose, onGenerateNew }: ResultPanelProps) {
  const [jobData, setJobData] = useState<any>(null);
  const [title, setTitle] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [script, setScript] = useState("");

  useEffect(() => {
    async function loadJob() {
      try {
        const data = await getJobStatus(jobId);
        setJobData(data);
        setTitle(data.title || "Untitled Video");
        setHashtags(data.hashtags?.join(" ") || "");
        setScript(data.finalScript || "");
      } catch (error) {
        console.error("Failed to load job:", error);
      }
    }
    loadJob();
  }, [jobId]);

  const handleDownload = () => {
    if (jobData?.outputUrl) {
      const link = document.createElement("a");
      link.href = `http://localhost:3001${jobData.outputUrl}`;
      link.download = `${title}.mp4`;
      link.click();
    }
  };

  const handleDuplicate = () => {
    onGenerateNew({
      inputMode: "script",
      text: script,
      options: jobData?.options || {},
    });
  };

  if (!jobData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Sparkles className="w-12 h-12 mx-auto mb-4 text-purple-600 animate-pulse" />
          <p className="text-gray-600">Loading video...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Your Video</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: Video Player */}
            <div>
              <div className="bg-gray-900 rounded-xl overflow-hidden aspect-[9/16] max-w-sm mx-auto shadow-2xl">
                {jobData.outputUrl ? (
                  <video
                    controls
                    className="w-full h-full"
                    src={`http://localhost:3001${jobData.outputUrl}`}
                  >
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <div className="text-center text-white p-8">
                      <Sparkles className="w-16 h-16 mx-auto mb-4 opacity-50" />
                      <p className="text-lg mb-2">Video Preview</p>
                      <p className="text-sm text-gray-400">
                        1080×1920 • {jobData.durationSec}s • 30fps
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={handleDownload}
                className="w-full max-w-sm mx-auto mt-4 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-lg font-medium hover:from-purple-700 hover:to-blue-700 transition shadow-lg"
              >
                <Download className="w-5 h-5" />
                Download MP4
              </button>
            </div>

            {/* Right: Metadata */}
            <div className="space-y-6">
              {/* Prompt */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Video Info
                </label>
                <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                  <p className="text-sm text-gray-700">
                    Duration: {jobData.durationSec}s • Resolution: 1080×1920 • FPS: 30
                  </p>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                />
              </div>

              {/* Final Script */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Final Script
                </label>
                <textarea
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                  className="w-full h-48 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="flex-1 px-4 py-3 bg-white border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition"
          >
            Close
          </button>
          <button
            onClick={handleDuplicate}
            className="flex-1 px-4 py-3 bg-white border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition flex items-center justify-center gap-2"
          >
            <Copy className="w-4 h-4" />
            Duplicate
          </button>
          <button
            onClick={handleDuplicate}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-blue-700 transition"
          >
            Generate new video
          </button>
        </div>
      </div>
    </div>
  );
}
