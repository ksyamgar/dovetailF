'use client';

import React from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import ConfirmDialog from './ConfirmDialog';

export const ToastProvider: React.FC = () => {
  return (
    <>
      <ToastContainer
        position="bottom-right"
        autoClose={3800}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      <ConfirmDialog />
    </>
  );
};
