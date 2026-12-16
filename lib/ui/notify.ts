import { toast, ToastOptions } from 'react-toastify';

const BASE_OPTS: ToastOptions = {
  position: 'bottom-right',
  autoClose: 3800,
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
  draggable: true,
};

export const notify = {
  success: (message: string, opts?: ToastOptions) =>
    toast.success(message, { ...BASE_OPTS, ...opts }),
  error: (message: string, opts?: ToastOptions) =>
    toast.error(message, { ...BASE_OPTS, autoClose: 5500, ...opts }),
  warn: (message: string, opts?: ToastOptions) =>
    toast.warn(message, { ...BASE_OPTS, autoClose: 5000, ...opts }),
  info: (message: string, opts?: ToastOptions) =>
    toast.info(message, { ...BASE_OPTS, ...opts }),
};
