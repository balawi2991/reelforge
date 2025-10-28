"use client";

import { useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import * as Select from "@radix-ui/react-select";
import * as Popover from "@radix-ui/react-popover";
import { ChevronDown, Settings2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoGeneratorProps {
  onGenerate: (data: any) => void;
}

export function VideoGenerator({ onGenerate }: VideoGeneratorProps) {
  const [activeTab, setActiveTab] = useState("prompt");
  const [text, setText] = useState("");
  const [voice, setVoice] = useState("female_neutral");
  const [scriptStyle, setScriptStyle] = useState("default");
  const [targetLength, setTargetLength] = useState(45);
  const [captions, setCaptions] = useState(true);
  const [captionStyle, setCaptionStyle] = useState("karaoke");
  const [watermark, setWatermark] = useState(true);

  const handleGenerate = () => {
    onGenerate({
      inputMode: activeTab,
      text,
      options: {
        voiceId: voice,
        lengthSec: targetLength,
        imageSource: 'ai_generated', // Always use AI Generated (Picsart)
        scriptStyle,
        captions,
        captionStyle,
        watermark,
      },
    });
  };

  const charCount = text.length;
  const isValid = charCount >= 20 && charCount <= 800;

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6 mb-8">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-blue-600 rounded-xl flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-white" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Video Generator</h2>
      </div>

      <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
        <Tabs.List className="flex gap-2 mb-6 border-b border-gray-200">
          <Tabs.Trigger
            value="prompt"
            className={cn(
              "px-4 py-2 font-medium transition border-b-2 -mb-px",
              activeTab === "prompt"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            )}
          >
            Prompt to video
          </Tabs.Trigger>
          <Tabs.Trigger
            value="script"
            className={cn(
              "px-4 py-2 font-medium transition border-b-2 -mb-px",
              activeTab === "script"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            )}
          >
            Use my own script
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="prompt" className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              What's your video about?
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Example: 5 AI productivity tips for busy professionals"
              className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
            />
            <div className="flex justify-between items-center mt-2">
              <span className="text-sm text-gray-500">
                Minimum 20 characters (100-800 recommended)
              </span>
              <span
                className={cn(
                  "text-sm font-medium",
                  isValid ? "text-green-600" : "text-gray-400"
                )}
              >
                {charCount} / 800
              </span>
            </div>
          </div>
        </Tabs.Content>

        <Tabs.Content value="script" className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Paste your ready script
            </label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste your complete script here. We'll turn it into a video with matching visuals and voiceover."
              className="w-full h-32 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none resize-none"
            />
            <div className="flex justify-between items-center mt-2">
              <span className="text-sm text-gray-500">
                Max 60 seconds of content
              </span>
              <span
                className={cn(
                  "text-sm font-medium",
                  isValid ? "text-green-600" : "text-gray-400"
                )}
              >
                {charCount} / 800
              </span>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>

      {/* Options Row */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex flex-wrap gap-4 items-center">
          {/* Language (locked) */}
          <div className="flex-shrink-0">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Language
            </label>
            <div className="px-3 py-2 bg-gray-200 rounded-lg text-sm text-gray-500 cursor-not-allowed">
              English
            </div>
          </div>

          {/* Voice */}
          <div className="flex-shrink-0">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Voice
            </label>
            <Select.Root value={voice} onValueChange={setVoice}>
              <Select.Trigger className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm hover:bg-gray-50 outline-none min-w-[140px]">
                <Select.Value />
                <ChevronDown className="w-4 h-4" />
              </Select.Trigger>
              <Select.Portal>
                <Select.Content className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-50">
                  <Select.Viewport>
                    <Select.Item
                      value="female_neutral"
                      className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer outline-none"
                    >
                      <Select.ItemText>Female Neutral</Select.ItemText>
                    </Select.Item>
                    <Select.Item
                      value="female_warm"
                      className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer outline-none"
                    >
                      <Select.ItemText>Female Warm</Select.ItemText>
                    </Select.Item>
                    <Select.Item
                      value="male_neutral"
                      className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer outline-none"
                    >
                      <Select.ItemText>Male Neutral</Select.ItemText>
                    </Select.Item>
                    <Select.Item
                      value="male_energetic"
                      className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer outline-none"
                    >
                      <Select.ItemText>Male Energetic</Select.ItemText>
                    </Select.Item>
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </div>

          {/* Script Style */}
          <div className="flex-shrink-0">
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Script style
            </label>
            <Select.Root value={scriptStyle} onValueChange={setScriptStyle}>
              <Select.Trigger className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm hover:bg-gray-50 outline-none">
                <Select.Value />
                <ChevronDown className="w-4 h-4" />
              </Select.Trigger>
              <Select.Portal>
                <Select.Content className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-50">
                  <Select.Viewport>
                    <Select.Item
                      value="default"
                      className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer outline-none"
                    >
                      <Select.ItemText>Default</Select.ItemText>
                    </Select.Item>
                    <Select.Item
                      value="promo"
                      className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer outline-none"
                    >
                      <Select.ItemText>Promo</Select.ItemText>
                    </Select.Item>
                    <Select.Item
                      value="educational"
                      className="px-3 py-2 text-sm hover:bg-gray-100 cursor-pointer outline-none"
                    >
                      <Select.ItemText>Educational</Select.ItemText>
                    </Select.Item>
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </div>

          {/* Quick Options Popover */}
          <div className="flex-shrink-0 ml-auto">
            <Popover.Root>
              <Popover.Trigger asChild>
                <button className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm hover:bg-gray-50">
                  <Settings2 className="w-4 h-4" />
                  Quick Options
                </button>
              </Popover.Trigger>
              <Popover.Portal>
                <Popover.Content
                  className="bg-white rounded-lg shadow-xl border border-gray-200 p-4 w-64 z-50"
                  sideOffset={5}
                >
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Target length
                      </label>
                      <div className="flex gap-2">
                        {[30, 45, 60].map((len) => (
                          <button
                            key={len}
                            onClick={() => setTargetLength(len)}
                            className={cn(
                              "flex-1 px-3 py-2 rounded-lg text-sm font-medium transition",
                              targetLength === len
                                ? "bg-purple-600 text-white"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                            )}
                          >
                            {len}s
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700">
                        Captions
                      </label>
                      <button
                        onClick={() => setCaptions(!captions)}
                        className={cn(
                          "w-11 h-6 rounded-full transition",
                          captions ? "bg-purple-600" : "bg-gray-300"
                        )}
                      >
                        <div
                          className={cn(
                            "w-5 h-5 bg-white rounded-full shadow transition transform",
                            captions ? "translate-x-5" : "translate-x-0.5"
                          )}
                        />
                      </button>
                    </div>

                    {captions && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Caption Style
                        </label>
                        <select
                          value={captionStyle}
                          onChange={(e) => setCaptionStyle(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none"
                        >
                          <option value="karaoke">🎤 Progressive Karaoke (Best!)</option>
                          <option value="devin">💪 Devin (ALL CAPS Bold)</option>
                          <option value="tiktok">🔥 TikTok (Word Highlight)</option>
                          <option value="minimal">✨ Minimal (Modern)</option>
                        </select>
                        <p className="mt-2 text-xs text-gray-500">
                          {captionStyle === 'karaoke' 
                            ? '🎤 Words appear progressively with perfect sync!' 
                            : captionStyle === 'devin'
                            ? '💪 Bold ALL CAPS style - words build up one by one'
                            : 'Word highlighting: Each word lights up as it is spoken'}
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <label className="text-sm font-medium text-gray-700">
                        Watermark
                      </label>
                      <button
                        onClick={() => setWatermark(!watermark)}
                        className={cn(
                          "w-11 h-6 rounded-full transition",
                          watermark ? "bg-purple-600" : "bg-gray-300"
                        )}
                      >
                        <div
                          className={cn(
                            "w-5 h-5 bg-white rounded-full shadow transition transform",
                            watermark ? "translate-x-5" : "translate-x-0.5"
                          )}
                        />
                      </button>
                    </div>
                  </div>
                  <Popover.Arrow className="fill-white" />
                </Popover.Content>
              </Popover.Portal>
            </Popover.Root>
          </div>
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={!isValid}
        className={cn(
          "w-full mt-6 py-4 rounded-xl font-semibold text-lg transition shadow-lg",
          isValid
            ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:from-purple-700 hover:to-blue-700 hover:shadow-xl"
            : "bg-gray-200 text-gray-400 cursor-not-allowed"
        )}
      >
        Generate video
      </button>
    </div>
  );
}
