"use client";

import { useState } from "react";
import * as Tabs from "@radix-ui/react-tabs";
import { Search, Play, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const MOCK_PROJECTS = [
  {
    id: 1,
    title: "5 AI Productivity Hacks",
    duration: 45,
    thumbnail: "/api/placeholder/400/711",
    createdAt: "2 hours ago",
  },
  {
    id: 2,
    title: "Quick Marketing Tips",
    duration: 30,
    thumbnail: "/api/placeholder/400/711",
    createdAt: "1 day ago",
  },
  {
    id: 3,
    title: "Social Media Strategy",
    duration: 60,
    thumbnail: "/api/placeholder/400/711",
    createdAt: "3 days ago",
  },
];

const TUTORIAL_VIDEO = {
  id: "tutorial",
  title: "How to use VidSpark AI",
  duration: 90,
  thumbnail: "/api/placeholder/400/711",
  createdAt: "Tutorial",
};

const EXAMPLE_VIDEOS = [
  {
    id: "ex1",
    title: "Product Launch Teaser",
    duration: 30,
    thumbnail: "/api/placeholder/400/711",
    createdAt: "Example",
  },
  {
    id: "ex2",
    title: "Educational Content",
    duration: 45,
    thumbnail: "/api/placeholder/400/711",
    createdAt: "Example",
  },
  {
    id: "ex3",
    title: "Brand Story",
    duration: 60,
    thumbnail: "/api/placeholder/400/711",
    createdAt: "Example",
  },
];

export function Gallery() {
  const [activeTab, setActiveTab] = useState("projects");
  const [searchQuery, setSearchQuery] = useState("");

  const VideoCard = ({ video }: { video: any }) => (
    <div className="group relative bg-white rounded-xl overflow-hidden shadow-md hover:shadow-xl transition cursor-pointer border border-gray-200">
      <div className="aspect-[9/16] bg-gradient-to-br from-purple-100 to-blue-100 relative overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center group-hover:scale-110 transition">
            <Play className="w-6 h-6 text-purple-600 ml-1" />
          </div>
        </div>
        <div className="absolute top-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {video.duration}s
        </div>
      </div>
      <div className="p-4">
        <h3 className="font-medium text-gray-900 mb-1 line-clamp-2">
          {video.title}
        </h3>
        <p className="text-sm text-gray-500">{video.createdAt}</p>
      </div>
    </div>
  );

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Gallery</h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search videos..."
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none w-64"
          />
        </div>
      </div>

      <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
        <Tabs.List className="flex gap-2 mb-6 border-b border-gray-200">
          <Tabs.Trigger
            value="projects"
            className={cn(
              "px-4 py-2 font-medium transition border-b-2 -mb-px",
              activeTab === "projects"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            )}
          >
            My projects
          </Tabs.Trigger>
          <Tabs.Trigger
            value="tutorial"
            className={cn(
              "px-4 py-2 font-medium transition border-b-2 -mb-px",
              activeTab === "tutorial"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            )}
          >
            Tutorial
          </Tabs.Trigger>
          <Tabs.Trigger
            value="examples"
            className={cn(
              "px-4 py-2 font-medium transition border-b-2 -mb-px",
              activeTab === "examples"
                ? "border-purple-600 text-purple-600"
                : "border-transparent text-gray-600 hover:text-gray-900"
            )}
          >
            Example videos
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="projects">
          {MOCK_PROJECTS.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {MOCK_PROJECTS.map((video) => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="text-gray-500 mb-2">No videos yet</p>
              <p className="text-sm text-gray-400">
                Create your first video above to get started
              </p>
            </div>
          )}
        </Tabs.Content>

        <Tabs.Content value="tutorial">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <VideoCard video={TUTORIAL_VIDEO} />
          </div>
        </Tabs.Content>

        <Tabs.Content value="examples">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {EXAMPLE_VIDEOS.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
