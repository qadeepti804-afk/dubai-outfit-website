import { useId } from "react";
import { Dialog } from "./Dialog";
import { btn, Spinner } from "./ui";

type Props = {
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
  danger?: boolean;
};

/** A yes/no question. The safe answer (cancel) gets the focus first. */
export function ConfirmDialog({ title, text, confirmLabel, cancelLabel, onConfirm, onCancel, busy = false, danger }: Props) {
  const id = useId();
  return (
    <Dialog variant="alert" onClose={onCancel} labelledBy={`${id}-title`} describedBy={`${id}-text`} busy={busy}>
      <h2 id={`${id}-title`} className="font-display text-[1.5rem] leading-tight text-ink">
        {title}
      </h2>
      <p id={`${id}-text`} className="mt-2 text-[15px] leading-relaxed text-muted">
        {text}
      </p>
      <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
        <button type="button" data-autofocus onClick={onCancel} disabled={busy} className={btn.secondary}>
          {cancelLabel}
        </button>
        <button type="button" onClick={onConfirm} disabled={busy} className={danger ? btn.danger : btn.primary}>
          {busy && <Spinner />}
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
