'use client';
import { useState } from 'react';
import { UploadCloud, File, AlertCircle, Loader2 } from 'lucide-react';

export function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFields = e.target.files[0];
      if (selectedFields.name.endsWith('.csv')) {
        setFile(selectedFields);
        setError('');
      } else {
         setFile(null);
         setError('Please select a valid CSV file.');
      }
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setUploading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
         const d = await response.json().catch(()=>({error: 'Upload failed'}));
         throw new Error(d.error || 'Upload failed');
      }

      setFile(null);
      
    } catch (err: any) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card-layer flex flex-col items-center justify-center space-y-6 text-center">
      <div className="w-16 h-16 bg-[var(--color-background)] rounded-full flex items-center justify-center text-[var(--color-primary)]">
         <UploadCloud size={32} strokeWidth={2.5} />
      </div>
      
      <div>
        <h2 className="text-xl font-medium text-gray-900 mb-2">Upload Data</h2>
        <p className="text-sm text-gray-600 max-w-xs mx-auto leading-relaxed">
          Choose a CSV file to begin streaming ingestion. The file will be parsed incrementally into the database.
        </p>
      </div>

      <div className="w-full max-w-sm mt-4">
         <label 
           htmlFor="file-upload" 
           className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-[var(--color-primary)]/30 rounded-xl cursor-pointer bg-[var(--color-background)]/60 hover:bg-[var(--color-background)] transition-all"
         >
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
               {file ? (
                 <>
                   <File className="w-8 h-8 text-[var(--color-primary)] mb-3" />
                   <p className="text-sm font-semibold text-gray-800">{file.name}</p>
                   <p className="text-xs text-gray-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                 </>
               ) : (
                 <>
                   <p className="mb-2 text-sm text-gray-700 font-medium tracking-wide">Click to browse file</p>
                   <p className="text-xs text-gray-500 font-mono">(.csv format required)</p>
                 </>
               )}
            </div>
            <input id="file-upload" type="file" accept=".csv" className="hidden" onChange={handleFileChange} />
         </label>
      </div>

      {error && (
        <div className="flex items-center text-red-600 text-sm mt-2 font-medium break-all">
           <AlertCircle className="w-4 h-4 mr-2 shrink-0" />
           {error}
        </div>
      )}

      <button 
        onClick={handleUpload} 
        disabled={!file || uploading}
        className="w-full max-w-sm btn-primary flex items-center justify-center py-3.5 shadow-sm text-sm"
      >
        {uploading ? (
           <>
             <Loader2 className="w-5 h-5 mr-3 animate-spin" />
             Streaming...
           </>
        ) : (
           'Start Ingestion Pipeline'
        )}
      </button>
    </div>
  );
}
