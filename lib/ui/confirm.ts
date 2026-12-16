export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warn' | 'default';
}

interface PendingConfirm {
  options: ConfirmOptions;
  resolve: (accepted: boolean) => void;
}

type ConfirmListener = (pending: PendingConfirm | null) => void;

let listener: ConfirmListener | null = null;
let activeResolve: ((accepted: boolean) => void) | null = null;

export function registerConfirmListener(fn: ConfirmListener | null) {
  listener = fn;
}

/**
 * Drop-in async replacement for window.confirm() styled in Dovetail Architecture's
 * editorial paper/monospace modal UI instead of the browser's native alert dialog.
 */
export function confirmAction(input: ConfirmOptions | string): Promise<boolean> {
  const options: ConfirmOptions = typeof input === 'string' ? { message: input } : input;

  if (!listener) {
    if (typeof window !== 'undefined') {
      return Promise.resolve(window.confirm(options.message));
    }
    return Promise.resolve(false);
  }

  if (activeResolve) {
    activeResolve(false);
    activeResolve = null;
  }

  return new Promise<boolean>((resolve) => {
    activeResolve = resolve;
    listener?.({
      options,
      resolve: (accepted: boolean) => {
        activeResolve = null;
        listener?.(null);
        resolve(accepted);
      },
    });
  });
}
