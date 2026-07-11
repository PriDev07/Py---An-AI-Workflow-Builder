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
    { id: "image", label: "Image", icon: <ImageIcon style={{ width: 13, height: 13 }} /> },
    { id: "video", label: "Video", icon: <Video style={{ width: 13, height: 13 }} /> },
    { id: "audio", label: "Audio", icon: <Music style={{ width: 13, height: 13 }} /> },
    { id: "others", label: "Others", icon: <MoreHorizontal style={{ width: 13, height: 13 }} /> },
  ];

  const allItems = [
    {
      id: "cropImage",
      name: "Crop Image",
      category: "image",
      description: "Crop image to specific coordinates using FFmpeg",
      icon: <Crop style={{ width: 18, height: 18, color: "#a855f7" }} />,
      badge: "FFmpeg",
    },
    {
      id: "gemini",
      name: "Gemini 3.1 Pro",
      category: "image",
      description: "Call Google Gemini multimodal models with prompts",
      icon: <Brain style={{ width: 18, height: 18, color: "#06b6d4" }} />,
      badge: "LLM",
    },
    {
      id: "gemini-text",
      name: "Gemini 3.1 Pro (Text)",
      category: "others",
      description: "Standard text generation via Gemini",
      icon: <Brain style={{ width: 18, height: 18, color: "#bbb" }} />,
      badge: "Disabled",
      disabled: true,
    },
    {
      id: "video-crop",
      name: "Crop Video",
      category: "video",
      description: "Extract clips or resize video streams",
      icon: <Video style={{ width: 18, height: 18, color: "#bbb" }} />,
      badge: "Disabled",
      disabled: true,
    },
    {
      id: "audio-transcribe",
      name: "Transcribe Audio",
      category: "audio",
      description: "Convert speech to text with Whisper",
      icon: <Music style={{ width: 18, height: 18, color: "#bbb" }} />,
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
    <div style={{ position: "absolute", bottom: 80, left: "50%", transform: "translateX(-50%)", width: 400, borderRadius: 16, background: "#ffffff", border: "1px solid #e5e5e5", padding: "16px", boxShadow: "0 8px 32px rgba(0,0,0,0.14)", zIndex: 50 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingBottom: 12, borderBottom: "1px solid #ebebeb", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          <Sparkles style={{ width: 14, height: 14, color: "#a855f7" }} />
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#222" }}>Add Workflow Node</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="lm-btn-icon" style={{ padding: 5 }}>
            <X style={{ width: 14, height: 14 }} />
          </button>
        )}
      </div>

      {/* Search Input */}
      <div style={{ position: "relative", marginBottom: 12 }}>
        <Search style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", width: 13, height: 13, color: "#bbb" }} />
        <input
          type="text"
          placeholder="Search nodes..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="lm-input"
          style={{ paddingLeft: 30 }}
          autoFocus
        />
      </div>

      {/* Category Tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 10, borderBottom: "1px solid #f0f0f0", paddingBottom: 8 }}>
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            style={{
              display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 7,
              fontSize: 11, fontWeight: 600, cursor: "pointer",
              background: activeCategory === cat.id ? "rgba(168,85,247,0.08)" : "transparent",
              color: activeCategory === cat.id ? "#7c3aed" : "#999",
              border: `1px solid ${activeCategory === cat.id ? "rgba(168,85,247,0.2)" : "transparent"}`,
            }}
          >
            {cat.icon}
            {cat.label}
          </button>
        ))}
      </div>

      {/* Node List */}
      <div style={{ maxHeight: 220, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
        {filteredItems.length > 0 ? (
          filteredItems.map((item) => (
            <button
              key={item.id}
              disabled={item.disabled}
              onClick={() => handleSelect(item.id, item.disabled)}
              style={{
                display: "flex", alignItems: "flex-start", gap: 10, width: "100%", padding: "10px",
                borderRadius: 10, border: "1px solid #f0f0f0", textAlign: "left",
                cursor: item.disabled ? "not-allowed" : "pointer",
                background: item.disabled ? "transparent" : "#fafafa",
                opacity: item.disabled ? 0.4 : 1,
              }}
            >
              <div style={{ padding: "7px", borderRadius: 8, background: "#f0f0f0", border: "1px solid #e8e8e8", flexShrink: 0 }}>
                {item.icon}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 2 }}>
                  <span style={{ fontWeight: 700, fontSize: 12.5, color: "#222" }}>{item.name}</span>
                  {item.badge && (
                    <span style={{
                      fontSize: 9, padding: "2px 6px", borderRadius: 5, fontFamily: "monospace", fontWeight: 700,
                      background: item.disabled ? "#f0f0f0" : "rgba(168,85,247,0.08)",
                      color: item.disabled ? "#aaa" : "#7c3aed",
                      border: `1px solid ${item.disabled ? "#e5e5e5" : "rgba(168,85,247,0.15)"}`,
                    }}>
                      {item.badge}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 10.5, color: "#aaa", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", margin: 0 }}>{item.description}</p>
              </div>
            </button>
          ))
        ) : (
          <div style={{ textAlign: "center", padding: "20px 0", fontSize: 11.5, color: "#ccc", fontStyle: "italic" }}>
            No nodes found in this category.
          </div>
        )}
      </div>
    </div>
  );
}
