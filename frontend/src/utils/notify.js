import { toast } from "react-toastify";

/**
 * Broadcasts an app event to the floating AI assistant so it can pulse /
 * show a notification badge (certificate earned, badge unlocked, support
 * reply, assessment approved, …). Pure observer pattern — nothing listens
 * yet, nothing breaks.
 */
function emit(kind, message) {
  try {
    window.dispatchEvent(
      new CustomEvent("ca:ai:notify", { detail: { kind, message } }),
    );
  } catch {
    /* ignore */
  }
}

export const notify = {
  success: (message) => {
    toast.success(message);
    emit("success", message);
  },
  error: (message) => {
    toast.error(message);
    emit("error", message);
  },
  info: (message) => {
    toast.info(message);
    emit("info", message);
  },
  warning: (message) => {
    toast.warning(message);
    emit("warning", message);
  },
};
