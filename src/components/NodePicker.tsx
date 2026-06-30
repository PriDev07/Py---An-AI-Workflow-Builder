"use client";

import React, { useState } from "react";
import { Plus, Search, Sparkles, Crop, Brain, Image as ImageIcon, Video, Music, MoreHorizontal, X } from "lucide-react";
import { useWorkflowStore } from "@/store/workflowStore";

interface NodePickerProps {
  onClose?: () => void;
}

type Category = "recent" | "image" | "video" | "audio" | "others";

export function NodePicker({ onClose }: NodePickerProps) {
  const addNode = useWorkflowStore((state) => state.addNode);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>("image");

  const categories: { id: Category; label: string; icon: React.ReactNode }[] = [
    { id: "image", label: "Image", icon: <ImageIcon className="h-3.5 w-3.5" /> },
    { id: "video", label: "Video", icon: <Video className="h-3.5 w-3.5" /> },
    { id: "audio", label: "Audio", icon: <Music className="h-3.5 w-3.5" /> },
    { id: "others", label: "Others", icon: <MoreHorizontal className="h-3.5 w-3.5" /> },
  ];

  const allItems = [
    {
      id: "cropImage",
      name: "Crop Image",
      category: "image",
      description: "Crop image to specific coordinates using FFmpeg",
      icon: <Crop className="h-5 w-5 text-purple-400" />,
      badge: "FFmpeg",
    },
    {
      id: "gemini",
      name: "Gemini 3.1 Pro",
      category: "image", // can also fit in others or multimodal, put in image for functional
      description: "Call Google Gemini multimodal models with prompts",
      icon: <Brain className="h-5 w-5 text-cyan-400" />,
      badge: "LLM",
    },
    {
      id: "gemini-text",
      name: "Gemini 3.1 Pro (Text)",
      category: "others",
      description: "Standard text generation via Gemini",
      icon: <Brain className="h-5 w-5 text-zinc-400" />,
      badge: "Disabled",
      disabled: true,
    },
    {
      id: "video-crop",
      name: "Crop Video",
      category: "video",
      description: "Extract clips or resize video streams",
      icon: <Video className="h-5 w-5 text-zinc-400" />,
      badge: "Disabled",
      disabled: true,
    },
    {
      id: "audio-transcribe",
      name: "Transcribe Audio",
      category: "audio",
      description: "Convert speech to text with Whisper",
      icon: <Music className="h-5 w-5 text-zinc-400" />,
      badge: "Disabled",
      disabled: true,
    },
  ];

  const filteredItems = allItems.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.description.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = item.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const handleSelect = (id: string, disabled?: boolean) => {
    if (disabled) return;
    if (id === "cropImage" || id === "gemini") {
      addNode(id);
      if (onClose) onClose();
    }
  };

  return (
    <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[420px] rounded-2xl bg-zinc-900/95 border border-zinc-800 p-4 shadow-2xl backdrop-blur-xl z-50 transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-zinc-850">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-purple-400" />
          <span className="font-semibold text-sm tracking-wide text-zinc-200">Add Workflow Node</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="rounded p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Search Input */}
      <div className="relative mt-3">
        <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
        <input
          type="text"
          placeholder="Search crop, gemini, etc..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-1.5 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-zinc-700 placeholder:text-zinc-600"
          autoFocus
        />
      </div>

      {/* Category Tabs */}
      <div className="flex gap-1.5 mt-3 border-b border-zinc-850/50 pb-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all
              ${
                activeCategory === cat.id
                  ? "bg-purple-600/25 text-purple-400 border border-purple-500/20"
                  : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-850 border border-transparent"
              }
            `}
          >
            {cat.icon}
            <span>{cat.label}</span>
          </button>
        ))}
      </div>

      {/* Node List */}
      <div className="max-h-[220px] overflow-y-auto mt-3 pr-1 space-y-1">
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => (
            <button
              key={item.id}
              disabled={item.disabled}
              onClick={() => handleSelect(item.id, item.disabled)}
              className={`flex items-start gap-3 w-full p-2.5 rounded-lg border text-left transition-all
                ${
                  item.disabled
                    ? "opacity-40 border-transparent cursor-not-allowed"
                    : "border-transparent hover:border-zinc-800 hover:bg-zinc-850 bg-zinc-950/20 active:bg-zinc-950/40"
                }
              `}
            >
              <div className="p-2 rounded-lg bg-zinc-900 border border-zinc-800">
                {item.icon}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-zinc-200">{item.name}</span>
                  {item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-medium
                        ${
                          item.disabled
                            ? "bg-zinc-800 text-zinc-500"
                            : "bg-purple-500/10 text-purple-400 border border-purple-500/10"
                        }
                      `}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-zinc-500 mt-0.5 truncate">{item.description}</p>
              </div>
            </button>
          ))
        ) : (
          <div className="text-center py-8 text-[11px] text-zinc-600 italic">
            No nodes found in this category.
          </div>
        )}
      </div>
    </div>
  );
}
