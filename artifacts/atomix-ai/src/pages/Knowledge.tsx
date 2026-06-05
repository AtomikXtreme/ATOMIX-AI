import { AppLayout } from "@/components/AppLayout";
import { useListFiles, useDeleteFile, getListFilesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { FileText, Upload, Trash2, Database, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

export default function Knowledge() {
  const { data: files, isLoading } = useListFiles();
  const deleteFile = useDeleteFile();
  const queryClient = useQueryClient();
  const [isUploading, setIsUploading] = useState(false);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    setIsUploading(true);
    // In a real app, we would upload to the server using FormData.
    // For now, we simulate an upload delay.
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsUploading(false);
    // queryClient.invalidateQueries({ queryKey: getListFilesQueryKey() });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ onDrop });

  const handleDelete = (id: number) => {
    deleteFile.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListFilesQueryKey() });
      }
    });
  };

  return (
    <AppLayout>
      <div className="p-8 h-full flex flex-col max-w-5xl mx-auto w-full">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Database className="w-8 h-8 text-cyan-400" /> Knowledge Base
          </h2>
          <p className="text-gray-400 mt-2">Upload documents for ATOMIX to analyze and reference during chats.</p>
        </div>

        <div 
          {...getRootProps()} 
          className={`border-2 border-dashed rounded-2xl p-12 text-center transition-colors cursor-pointer mb-8
            ${isDragActive ? 'border-primary bg-primary/5' : 'border-white/10 hover:border-white/20 bg-white/5'}
            ${isUploading ? 'opacity-50 pointer-events-none' : ''}`}
        >
          <input {...getInputProps()} />
          <div className="w-16 h-16 rounded-full bg-black/50 border border-white/10 flex items-center justify-center mx-auto mb-4">
            <Upload className={`w-8 h-8 ${isDragActive ? 'text-primary' : 'text-gray-400'}`} />
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">
            {isUploading ? "Uploading..." : isDragActive ? "Drop files here" : "Drag & drop files"}
          </h3>
          <p className="text-gray-400">PDF, DOCX, TXT, MD up to 50MB</p>
        </div>

        <div className="flex-1 overflow-y-auto">
          <h3 className="text-xl font-semibold text-white mb-4">Stored Documents</h3>
          
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => <div key={i} className="h-16 bg-white/5 animate-pulse rounded-xl" />)}
            </div>
          ) : files?.length === 0 ? (
            <div className="text-center py-12 text-gray-500 border border-white/5 rounded-2xl bg-black/20">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-20" />
              <p>No documents uploaded yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {files?.map((file, i) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={file.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-black/50 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-cyan-400" />
                    </div>
                    <div>
                      <h4 className="text-white font-medium">{file.filename}</h4>
                      <p className="text-xs text-gray-500">{(file.sizeBytes / 1024 / 1024).toFixed(2)} MB • {new Date(file.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 border border-white/5">
                      {file.status === "ready" ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />
                      ) : (
                        <AlertCircle className="w-3.5 h-3.5 text-yellow-400" />
                      )}
                      <span className="text-xs text-gray-300 capitalize">{file.status}</span>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-gray-400 hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDelete(file.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
