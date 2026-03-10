"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { apiClient } from "@/lib/api-client";
import type { FileAsset } from "@/lib/types";

export function SettingsWorkspace() {
  const [driveConnected, setDriveConnected] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [uploadedFile, setUploadedFile] = useState<FileAsset | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function refreshDriveStatus() {
    try {
      const status = await apiClient.getGoogleDriveStatus();
      setDriveConnected(status.connected);
    } catch {
      setDriveConnected(false);
    }
  }

  useEffect(() => {
    void refreshDriveStatus();
  }, []);

  async function connectGoogleDrive() {
    setDriveError(null);
    try {
      const payload = await apiClient.getGoogleDriveConnectUrl();
      window.open(payload.authorization_url, "_blank", "noopener,noreferrer");
    } catch (requestError) {
      setDriveError(requestError instanceof Error ? requestError.message : "Failed to get connect URL");
    }
  }

  async function uploadLocalFile(file: File) {
    setUploadError(null);
    try {
      const asset = await apiClient.uploadFile(file);
      setUploadedFile(asset);
    } catch (requestError) {
      setUploadError(requestError instanceof Error ? requestError.message : "Upload failed");
    }
  }

  async function pushFileToDrive() {
    if (!uploadedFile) return;
    setUploadError(null);
    try {
      const result = await apiClient.uploadFileToGoogleDrive(uploadedFile.id);
      setUploadedFile({
        ...uploadedFile,
        provider: result.provider,
        external_id: result.external_id,
        status: result.status
      });
    } catch (requestError) {
      setUploadError(
        requestError instanceof Error ? requestError.message : "Google Drive upload failed"
      );
    }
  }

  return (
    <section>
      <PageHeader
        title="Settings & Integrations"
        description="Configure governance, connect Google Drive, and test file upload flow."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">Google Drive</h3>
          <p className="mt-2 text-sm muted">
            Connect Drive to allow execution outputs and uploaded files to be synced.
          </p>
          <p className="mt-2 text-xs">
            Status:{" "}
            <strong className={driveConnected ? "text-[#15803d]" : "text-[#b91c1c]"}>
              {driveConnected ? "Connected" : "Not connected"}
            </strong>
          </p>
          <button
            onClick={() => void connectGoogleDrive()}
            className="mt-3 rounded-lg bg-[#0f766e] px-3 py-2 text-sm font-semibold text-white"
          >
            Connect Google Drive
          </button>
          {driveError && <p className="mt-2 text-xs text-[#b91c1c]">{driveError}</p>}
        </article>

        <article className="panel p-4">
          <h3 className="font-heading text-lg font-bold">File Upload</h3>
          <p className="mt-2 text-sm muted">
            Upload a file, then push to Google Drive once integration is connected.
          </p>
          <input
            className="mt-3 block w-full text-sm"
            type="file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void uploadLocalFile(file);
              }
            }}
          />
          {uploadedFile && (
            <div className="mt-3 rounded-xl border border-[#e6decf] bg-white p-3 text-xs">
              <p>File: {uploadedFile.filename}</p>
              <p>Status: {uploadedFile.status}</p>
              <p>Provider: {uploadedFile.provider}</p>
              <button
                disabled={!driveConnected}
                onClick={() => void pushFileToDrive()}
                className="mt-2 rounded-lg bg-[#f97316] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40"
              >
                Upload to Google Drive
              </button>
            </div>
          )}
          {uploadError && <p className="mt-2 text-xs text-[#b91c1c]">{uploadError}</p>}
        </article>
      </div>
    </section>
  );
}
