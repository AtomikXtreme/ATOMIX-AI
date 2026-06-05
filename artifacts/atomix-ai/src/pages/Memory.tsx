import { AppLayout } from "@/components/AppLayout";
import { useListMemories, useCreateMemory, getListMemoriesQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, BrainCircuit } from "lucide-react";
import { motion } from "framer-motion";

export default function Memory() {
  const { data: memories, isLoading } = useListMemories();
  const createMemory = useCreateMemory();
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");

  const handleAdd = () => {
    if (!content.trim()) return;
    createMemory.mutate({ data: { content, type: "custom" } }, {
      onSuccess: () => {
        setContent("");
        queryClient.invalidateQueries({ queryKey: getListMemoriesQueryKey() });
      }
    });
  };

  return (
    <AppLayout>
      <div className="p-8 h-full flex flex-col">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
              <BrainCircuit className="w-8 h-8 text-primary" /> Memory Core
            </h2>
            <p className="text-gray-400 mt-2">Manage the context and preferences ATOMIX remembers about you.</p>
          </div>
        </div>

        <div className="flex gap-4 mb-8">
          <Input 
            value={content} 
            onChange={(e) => setContent(e.target.value)} 
            placeholder="Add a new memory manually..."
            className="bg-white/5 border-white/10 text-white"
          />
          <Button onClick={handleAdd} className="bg-primary hover:bg-primary/90">
            <Plus className="w-4 h-4 mr-2" /> Add Memory
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-32 bg-white/5 animate-pulse rounded-xl" />
              ))}
            </div>
          ) : memories?.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-500">
              <BrainCircuit className="w-16 h-16 mb-4 opacity-20" />
              <p>No memories stored yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {memories?.map((memory, i) => (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={memory.id} 
                  className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xs font-semibold px-2 py-1 rounded bg-primary/20 text-primary uppercase tracking-wider">
                      {memory.type}
                    </span>
                  </div>
                  <p className="text-gray-200">{memory.content}</p>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
