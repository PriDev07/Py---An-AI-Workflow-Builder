"use client";

import React, { useRef, useState } from "react";
import { Handle, Position } from "@xyflow/react";
import { NodeWrapper } from "./NodeWrapper";
import { useWorkflowStore } from "@/store/workflowStore";
import { Sliders, Plus, Image as ImageIcon, FileText, Upload, Loader2, X } from "lucide-react";

interface Field {
  id: string;
  name: string;
  type: "text_field" | "image_field";
  value: string;
}

export function RequestInputsNode({ id, selected }: { id: string; selected?: boolean }) {
  const node = useWorkflowStore((state) => state.nodes.find((n) => n.id === id));
  const updateNodeData = useWorkflowStore((state) => state.updateNodeData);
  const [uploadingFieldId, setUploadingFieldId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  if (!node) return null;
  const fields: Field[] = (node.data["fields"] as Field[]) || [];

  const handleUpdateField = (fieldId: string, updates: Partial<Field>) => {
    const updatedFields = fields.map((field) => {
      if (field.id === fieldId) {
        return { ...field, ...updates };
      }
      return field;
    });
    updateNodeData(id, { fields: updatedFields });
  };

  const handleAddField = (type: "text_field" | "image_field") => {
    const newFieldId = `field-${type}-${Date.now()}`;
    const newFieldName = `${type === "image_field" ? "image_field" : "text_field"}_${fields.length + 1}`;
    const newField: Field = {
      id: newFieldId,
      name: newFieldName,
      type,
      value: "",
    };
    updateNodeData(id, { fields: [...fields, newField] });
  };

  const handleRemoveField = (fieldId: string) => {
    const updatedFields = fields.filter((f) => f.id !== fieldId);
    updateNodeData(id, { fields: updatedFields });
  };

  // Upload to Transloadit
  const handleUploadImage = async (fieldId: string, file: File) => {
    setUploadingFieldId(fieldId);
    try {
      const transloaditKey = process.env.NEXT_PUBLIC_TRANSLOADIT_KEY;
      if (!transloaditKey) {
        throw new Error("NEXT_PUBLIC_TRANSLOADIT_KEY environment variable is not defined.");
      }

      // 1. Prepare parameters with signature expiration
      const expiryDate = new Date();
      expiryDate.setMinutes(expiryDate.getMinutes() + 30);
      const pad = (n: number) => String(n).padStart(2, "0");
      const expires = `${expiryDate.getUTCFullYear()}/${pad(expiryDate.getUTCMonth() + 1)}/${pad(expiryDate.getUTCDate())} ${pad(expiryDate.getUTCHours())}:${pad(expiryDate.getUTCMinutes())}:${pad(expiryDate.getUTCSeconds())}+00:00`;

      const params = {
        auth: {
          key: transloaditKey,
          expires,
        },
        steps: {
          store: {
            robot: "/image/resize",
            use: ":original",
          },
        },
      };

      // 2. Fetch signature from our secure backend API
      const sigRes = await fetch("/api/transloadit/signature", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ params }),
      });

      if (!sigRes.ok) {
        throw new Error("Failed to generate Transloadit signature on server.");
      }

      const { signature } = await sigRes.json();

      // 3. Assemble FormData and upload
      const formData = new FormData();
      formData.append("params", JSON.stringify(params));
      formData.append("signature", signature);
      formData.append("file", file);

      console.log(`Uploading file ${file.name} to Transloadit...`);
      const uploadRes = await fetch("https://api2.transloadit.com/assemblies", {
        method: "POST",
        body: formData,
      });

      if (!uploadRes.ok) {
        const errorText = await uploadRes.text();
        throw new Error(`Upload assembly failed: ${errorText}`);
      }

      const uploadJson = await uploadRes.json() as any;
      const uploadedUrl =
        uploadJson.results?.store?.[0]?.ssl_url ||
        uploadJson.uploads?.[0]?.ssl_url ||
        uploadJson.uploads?.[0]?.url;

      if (!uploadedUrl) {
        throw new Error("Assembly completed but did not return a public CDN URL.");
      }

      console.log("Transloadit upload successful:", uploadedUrl);
      handleUpdateField(fieldId, { value: uploadedUrl });
    } catch (e: any) {
      console.error("Transloadit upload error:", e);
      alert(`Upload error: ${e.message || String(e)}`);
    } finally {
      setUploadingFieldId(null);
    }
  };

  return (
    <NodeWrapper id={id} selected={selected} title="Request Inputs" icon={<Sliders className="h-4 w-4" />} deletable={false}>
      <div className="space-y-4">
        {fields.map((field) => (
          <div key={field.id} className="relative rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 space-y-2">
            {/* Field Header */}
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <div className="flex items-center gap-1.5 font-medium">
                {field.type === "image_field" ? (
                  <ImageIcon className="h-3 w-3 text-purple-400" />
                ) : (
                  <FileText className="h-3 w-3 text-cyan-400" />
                )}
                <input
                  type="text"
                  value={field.name}
                  onChange={(e) => handleUpdateField(field.id, { name: e.target.value })}
                  className="nowheel nodrag bg-transparent font-medium text-zinc-300 outline-none focus:border-b border-zinc-700 w-32"
                />
              </div>
              <button
                onClick={() => handleRemoveField(field.id)}
                className="text-zinc-600 hover:text-rose-400 transition-colors"
                title="Remove field"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            {/* Field Input Control */}
            {field.type === "text_field" ? (
              <textarea
                value={field.value}
                onChange={(e) => handleUpdateField(field.id, { value: e.target.value })}
                placeholder="Enter prompt or details..."
                className="nowheel nodrag w-full min-h-[60px] text-xs bg-zinc-900 border border-zinc-800 rounded px-2 py-1.5 text-zinc-300 focus:outline-none focus:border-zinc-700 resize-y"
              />
            ) : (
              <div className="space-y-2">
                {field.value ? (
                  <div className="relative group overflow-hidden rounded border border-zinc-800 bg-zinc-900 aspect-video">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={field.value}
                      alt="Uploaded input"
                      className="w-full h-full object-cover"
                    />
                    <button
                      onClick={() => handleUpdateField(field.id, { value: "" })}
                      className="absolute top-1.5 right-1.5 rounded-full bg-black/60 p-1 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div>
                    <input
                      type="file"
                      accept="image/*"
                      ref={(el) => { fileInputRefs.current[field.id] = el; }}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadImage(field.id, file);
                      }}
                    />
                    <button
                      type="button"
                      disabled={uploadingFieldId === field.id}
                      onClick={() => fileInputRefs.current[field.id]?.click()}
                      className="flex items-center justify-center gap-2 w-full py-3 border border-dashed border-zinc-800 hover:border-zinc-700 bg-zinc-900/50 hover:bg-zinc-900 rounded-lg text-xs text-zinc-400 font-medium transition-all"
                    >
                      {uploadingFieldId === field.id ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-purple-400" />
                          <span>Uploading to CDN...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5 text-zinc-500" />
                          <span>Upload Image (Transloadit)</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Output Handle for the specific field */}
            <Handle
              type="source"
              position={Position.Right}
              id={field.id}
              style={{
                top: "50%",
                right: "-12px",
                width: "8px",
                height: "8px",
                background: field.type === "image_field" ? "#3b82f6" : "#f97316",
                border: "2px solid #18181b",
              }}
              title={`Output: ${field.name}`}
            />
          </div>
        ))}

        {/* Add Field Button */}
        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={() => handleAddField("text_field")}
            className="flex-1 py-1.5 flex items-center justify-center gap-1 border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900 rounded text-[10px] text-zinc-400 font-medium transition-colors"
          >
            <Plus className="h-3 w-3 text-cyan-400" />
            <span>+ Text Field</span>
          </button>
          <button
            type="button"
            onClick={() => handleAddField("image_field")}
            className="flex-1 py-1.5 flex items-center justify-center gap-1 border border-zinc-800 bg-zinc-900/30 hover:bg-zinc-900 rounded text-[10px] text-zinc-400 font-medium transition-colors"
          >
            <Plus className="h-3 w-3 text-purple-400" />
            <span>+ Image Field</span>
          </button>
        </div>
      </div>
    </NodeWrapper>
  );
}
