import { AlertCircle, CheckCircle2, Info, Undo2, X } from "lucide-react";

export type ToastTone = "error" | "success" | "info";

export type ToastItem = {
  id: string;
  message: string;
  tone: ToastTone;
};

type ToastRegionProps = {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
  undoTaskName: string | null;
  onUndo: () => void;
};

export function ToastRegion({ toasts, onDismiss, undoTaskName, onUndo }: ToastRegionProps) {
  if (toasts.length === 0 && !undoTaskName) return null;

  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const Icon =
          toast.tone === "error"
            ? AlertCircle
            : toast.tone === "success"
              ? CheckCircle2
              : Info;

        return (
          <div
            key={toast.id}
            className={`toast-card toast-${toast.tone}`}
            role={toast.tone === "error" ? "alert" : "status"}
          >
            <Icon size={15} className="toast-icon" aria-hidden="true" />
            <span className="toast-message">{toast.message}</span>
            <button
              type="button"
              className="toast-dismiss"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}

      {undoTaskName ? (
        <div className="undo-toast" role="status">
          <span className="undo-toast-message">
            Deleted <strong>&ldquo;{undoTaskName}&rdquo;</strong>
          </span>
          <button className="btn-undo" type="button" onClick={onUndo}>
            <Undo2 size={13} aria-hidden="true" />
            Undo
          </button>
          <span className="undo-toast-progress" aria-hidden="true" />
        </div>
      ) : null}
    </div>
  );
}
