import React, { useRef, useState } from 'react';
import { UploadCloud, Camera, FileText, Trash2, RefreshCw, AlertCircle } from 'lucide-react';
import { formatFileSize } from '../utils/formatters';

interface UploadDropzoneProps {
  selectedFile: File | null;
  uploadProgress: number;
  errorMessage: string | null;
  onFileSelected: (file: File) => void;
  onRemoveFile: () => void;
  onError: (msg: string) => void;
}

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB
const ALLOWED_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);
const ALLOWED_EXTENSIONS = /\.(pdf|jpg|jpeg|png)$/i;

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({
  selectedFile,
  uploadProgress,
  errorMessage,
  onFileSelected,
  onRemoveFile,
  onError,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const validateAndAccept = (file: File) => {
    const validType = ALLOWED_MIME_TYPES.has(file.type) || ALLOWED_EXTENSIONS.test(file.name);
    if (!validType) {
      onError('Unsupported file format. Please upload a PDF, JPG, JPEG, or PNG hospital bill.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      onError(
        `File exceeds the 15 MB prototype limit (${formatFileSize(file.size)} selected). Please upload a smaller scan or PDF.`
      );
      return;
    }
    if (file.size === 0) {
      onError('The selected file appears to be empty. Please choose another document.');
      return;
    }
    onFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndAccept(file);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndAccept(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors sm:p-12 ${
          isDragging
            ? 'border-sky-600 bg-sky-50/70 dark:border-sky-400 dark:bg-sky-950/30'
            : 'border-slate-300 bg-white hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          onChange={handleInputChange}
          className="hidden"
          aria-label="Upload hospital bill file"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleInputChange}
          className="hidden"
          aria-label="Capture hospital bill with camera"
        />

        {!selectedFile ? (
          <div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-400">
              <UploadCloud className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold text-slate-900 dark:text-white">
              Drag and drop your hospital bill here
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Supports PDF, JPG, JPEG, and PNG files up to 15 MB
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Choose File</span>
              </button>
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Use Camera (Mobile)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-lg text-left">
            <div className="flex items-start justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex items-start gap-3 min-w-0">
                <FileText className="mt-0.5 h-5 w-5 shrink-0 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {selectedFile.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatFileSize(selectedFile.size)} · Ready for bill extraction
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Replace file"
                  className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Replace</span>
                </button>
                <button
                  type="button"
                  onClick={onRemoveFile}
                  title="Remove file"
                  className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 dark:border-red-900 dark:bg-slate-800 dark:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>
            </div>

            {uploadProgress > 0 && (
              <div className="mt-4">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                  <span>Local file verification</span>
                  <span className="font-mono tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full bg-teal-600 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
