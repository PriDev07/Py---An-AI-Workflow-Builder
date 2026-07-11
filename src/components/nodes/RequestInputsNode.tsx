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
      <div className="space-y-3">
        {fields.map((field) => (
          <div key={field.id} className="relative rounded-xl border" style={{ border: "1px solid #e5e5e5", background: "#f9f9f9", padding: "10px 12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: "#444" }}>
                {field.type === "image_field" ? (
                  <ImageIcon style={{ width: 12, height: 12, color: "#a855f7" }} />
                ) : (
                  <FileText style={{ width: 12, height: 12, color: "#06b6d4" }} />
                )}
                <input
                  type="text"
                  value={field.name}
                  onChange={(e) => handleUpdateField(field.id, { name: e.target.value })}
                  style={{ background: "transparent", border: "none", outline: "none", fontWeight: 600, fontSize: 12, color: "#333", width: 120 }}
                  className="nowheel nodrag"
                />
              </div>
              <button
                onClick={() => handleRemoveField(field.id)}
                style={{ background: "transparent", border: "none", cursor: "pointer", padding: 2, color: "#bbb" }}
                onMouseOver={e => (e.currentTarget.style.color = "#f43f5e")}
                onMouseOut={e  => (e.currentTarget.style.color = "#bbb")}
                title="Remove field"
              >
                <X style={{ width: 12, height: 12 }} />
              </button>
            </div>

            {/* Field Input Control */}
            {field.type === "text_field" ? (
              <textarea
                value={field.value}
                onChange={(e) => handleUpdateField(field.id, { value: e.target.value })}
                placeholder="Enter text..."
                className="nowheel nodrag lm-input"
                style={{ minHeight: 64, resize: "vertical" }}
              />
            ) : (
              <div>
                {field.value ? (
                  <div style={{ position: "relative", borderRadius: 8, overflow: "hidden", border: "1px solid #e5e5e5", aspectRatio: "16/9" }} className="group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={field.value} alt="Uploaded input" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    <button
                      onClick={() => handleUpdateField(field.id, { value: "" })}
                      style={{ position: "absolute", top: 6, right: 6, borderRadius: "50%", background: "rgba(0,0,0,0.55)", border: "none", padding: 4, color: "#fff", cursor: "pointer" }}
                      className="opacity-0 group-hover:opacity-100"
                    >
                      <X style={{ width: 13, height: 13 }} />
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
                      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", padding: "10px", border: "1.5px dashed #d0d0d0", borderRadius: 8, background: "#fafafa", cursor: "pointer", fontSize: 11.5, color: "#777", fontWeight: 500 }}
                    >
                      {uploadingFieldId === field.id ? (
                        <><Loader2 style={{ width: 13, height: 13, color: "#a855f7" }} className="animate-spin" /><span>Uploading...</span></>
                      ) : (
                        <><Upload style={{ width: 13, height: 13 }} /><span>Upload Image</span></>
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
                width: 12,
                height: 12,
                background: field.type === "image_field" ? "#3b82f6" : "#f97316",
                border: "3px solid #ffffff",
                boxShadow: "0 0 0 1.5px rgba(0,0,0,0.15)",
              }}
              title={`Output: ${field.name}`}
            />
          </div>
        ))}

        {/* Add Field Buttons */}
        <div style={{ display: "flex", gap: 8, paddingTop: 8 }}>
          <button
            type="button"
            onClick={() => handleAddField("text_field")}
            style={{ flex: 1, padding: "7px", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, border: "1px solid #e5e5e5", borderRadius: 8, background: "#fafafa", cursor: "pointer", fontSize: 11, color: "#555", fontWeight: 600, whiteSpace: "nowrap" }}
          >
            <Plus style={{ width: 12, height: 12, color: "#06b6d4" }} />
            Text Field
          </button>
          <button
            type="button"
            onClick={() => handleAddField("image_field")}
            style={{ flex: 1, padding: "7px", display: "flex", alignItems: "center", justifyContent: "center", gap: 5, border: "1px solid #e5e5e5", borderRadius: 8, background: "#fafafa", cursor: "pointer", fontSize: 11, color: "#555", fontWeight: 600, whiteSpace: "nowrap" }}
          >
            <Plus style={{ width: 12, height: 12, color: "#a855f7" }} />
            Image Field
          </button>
        </div>
      </div>
    </NodeWrapper>
  );
}
