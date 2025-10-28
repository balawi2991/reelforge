"use client";

import { useEffect, useState } from "react";
import * as Progress from "@radix-ui/react-progress";
import { Loader2, Check } from "lucide-react";
import { getJobStatus } from "@/lib/api";

interface GeneratingStateProps {
  jobId: string;
  onComplete: () => void;
}

const STEPS = [
  { id: "voice_generation", label: "Voice generation" },
  { id: "images_generation", label: "Images generation" },
  { id: "subtitle_integration", label: "Subtitle integration" },
  { id: "finalizing_video_edits", label: "Finalizing video edits" },
];

export function GeneratingState({ jobId, onComplete }: GeneratingStateProps) {
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState("");
  const [status, setStatus] = useState("running");

  useEffect(() => {
    const pollInterval = setInterval(async () => {
      try {
        const jobStatus = await getJobStatus(jobId);
        
        setProgress(jobStatus.progress || 0);
        setCurrentStep(jobStatus.currentStep || "");
        setStatus(jobStatus.status);

        if (jobStatus.status === "done") {
          clearInterval(pollInterval);
          setTimeout(() => onComplete(), 1000);
        } else if (jobStatus.status === "failed") {
          clearInterval(pollInterval);
          alert(jobStatus.errorMessage || "Video generation failed");
        }
      } catch (error) {
        console.error("Failed to poll job status:", error);
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [jobId, onComplete]);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-2xl mb-4">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Creating your video
          </h2>
          <p className="text-gray-600">
            This usually takes 2-3 minutes. Feel free to stay on this page.
          </p>
        </div>

        {/* Progress Bar */}
        <div className="mb-8">
          <Progress.Root
            value={progress}
            className="relative h-3 w-full overflow-hidden rounded-full bg-gray-200"
          >
            <Progress.Indicator
              className="h-full bg-gradient-to-r from-purple-600 to-blue-600 transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }}
            />
          </Progress.Root>
          <div className="text-center mt-2 text-sm font-medium text-gray-700">
            {progress}% complete
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-4">
          {STEPS.map((step, index) => {
            const isCompleted = currentStep && STEPS.findIndex(s => s.id === currentStep) > index;
            const isCurrent = currentStep === step.id;
            const isPending = !isCompleted && !isCurrent;

            return (
              <div
                key={step.id}
                className="flex items-center gap-4 p-4 rounded-lg transition"
                style={{
                  backgroundColor: isCompleted
                    ? "#f0fdf4"
                    : isCurrent
                    ? "#faf5ff"
                    : "#f9fafb",
                }}
              >
                <div
                  className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition ${
                    isCompleted
                      ? "bg-green-500"
                      : isCurrent
                      ? "bg-purple-600"
                      : "bg-gray-300"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-5 h-5 text-white" />
                  ) : isCurrent ? (
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                  ) : (
                    <span className="text-white text-sm font-medium">
                      {index + 1}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <p
                    className={`font-medium ${
                      isCompleted
                        ? "text-green-700"
                        : isCurrent
                        ? "text-purple-700"
                        : "text-gray-500"
                    }`}
                  >
                    {step.label}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800">
            💡 <strong>Tip:</strong> You can safely leave this page. We'll save
            your video in the gallery when it's ready.
          </p>
        </div>
      </div>
    </div>
  );
}
