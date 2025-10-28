"use client";

import { useState } from "react";
import { TopNav } from "@/components/top-nav";
import { VideoGenerator } from "@/components/video-generator";
import { GeneratingState } from "@/components/generating-state";
import { ResultPanel } from "@/components/result-panel";
import { Gallery } from "@/components/gallery";
import { createJob } from "@/lib/api";

export default function DashboardPage() {
  const [isGenerating, setIsGenerating] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [currentJobData, setCurrentJobData] = useState<any>(null);

  const handleGenerate = async (data: any) => {
    try {
      setCurrentJobData(data);
      setIsGenerating(true);

      const response = await createJob(data);
      setCurrentJobId(response.jobId);
    } catch (error) {
      console.error("Failed to create job:", error);
      alert("Failed to start video generation. Please try again.");
      setIsGenerating(false);
    }
  };

  const handleJobComplete = () => {
    setIsGenerating(false);
    setShowResult(true);
  };

  const handleCloseResult = () => {
    setShowResult(false);
    setCurrentJobId(null);
    setCurrentJobData(null);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <TopNav />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!isGenerating && !showResult && (
          <>
            <VideoGenerator onGenerate={handleGenerate} />
            <Gallery />
          </>
        )}

        {isGenerating && currentJobId && (
          <GeneratingState
            jobId={currentJobId}
            onComplete={handleJobComplete}
          />
        )}

        {showResult && currentJobId && (
          <ResultPanel
            jobId={currentJobId}
            onClose={handleCloseResult}
            onGenerateNew={handleGenerate}
          />
        )}
      </main>
    </div>
  );
}
