import { Download, FileText, Image as ImageIcon, Paperclip, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import type { ToastTone } from "./ToastRegion";
import { Tooltip } from "./Tooltip";
import {
  MAX_ATTACHMENT_SIZE_BYTES,
  formatFileSize,
  type TaskAttachment,
} from "../lib/tasks";

type AttachmentListProps = {
  attachments: TaskAttachment[];
  isUploading: boolean;
  onUpload: (file: File) => void;
  onDownload: (attachment: TaskAttachment) => void;
  onDelete: (attachmentId: string) => void;
  onNotify?: (message: string, tone?: ToastTone) => void;
};

export function AttachmentList({
  attachments,
  isUploading,
  onUpload,
  onDownload,
  onDelete,
  onNotify,
}: AttachmentListProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  function handleFileChange(file: File | undefined) {
    if (!file) return;

    if (file.size <= 0) {
      onNotify?.(`"${file.name}" is empty and can't be attached.`, "error");
      return;
    }

    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      onNotify?.(
        `"${file.name}" exceeds the ${formatFileSize(MAX_ATTACHMENT_SIZE_BYTES)} file limit.`,
        "error",
      );
      return;
    }

    onUpload(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragOver(false);
    if (isUploading) return;
    handleFileChange(event.dataTransfer.files?.[0]);
  }

  return (
    <div className="subtask-checklist">
      {attachments.length > 0 ? (
        <ul className="attachment-list">
          {attachments.map((attachment) => {
            const isImage = attachment.contentType.startsWith("image/");
            const Icon = isImage ? ImageIcon : FileText;

            return (
              <li className="attachment-row" key={attachment.id}>
                <span className="attachment-icon" aria-hidden="true">
                  <Icon size={14} />
                </span>
                <span className="attachment-info">
                  <span className="attachment-name">{attachment.fileName}</span>
                  <span className="attachment-size">{formatFileSize(attachment.fileSize)}</span>
                </span>
                <Tooltip label="Open / download">
                  <button
                    className="icon-btn"
                    type="button"
                    onClick={() => onDownload(attachment)}
                    aria-label={`Download "${attachment.fileName}"`}
                  >
                    <Download size={13} />
                  </button>
                </Tooltip>
                <Tooltip label="Delete file">
                  <button
                    className="icon-btn icon-btn-danger"
                    type="button"
                    onClick={() => onDelete(attachment.id)}
                    aria-label={`Delete "${attachment.fileName}"`}
                  >
                    <Trash2 size={13} />
                  </button>
                </Tooltip>
              </li>
            );
          })}
        </ul>
      ) : null}

      <div
        className={`attachment-dropzone${isDragOver ? " drag-over" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          if (!isUploading) setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
      >
        <UploadCloud size={15} className="attachment-dropzone-icon" aria-hidden="true" />
        <span className="attachment-dropzone-copy">
          {isUploading ? "Uploading attachment..." : "Drop a file here or"}
        </span>
        <button
          className="btn-secondary attachment-browse-btn"
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Paperclip size={13} aria-hidden="true" />
          {isUploading ? "Uploading..." : "Browse"}
        </button>
        <span className="attachment-hint">Max {formatFileSize(MAX_ATTACHMENT_SIZE_BYTES)}</span>
        <input
          ref={fileInputRef}
          type="file"
          hidden
          onChange={(event) => {
            handleFileChange(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
