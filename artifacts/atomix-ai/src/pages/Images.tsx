import { AppLayout } from "@/components/AppLayout";
import { useListImages, useGenerateImage, getListImagesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Image as ImageIcon, Sparkles, Download } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";

export default function Images() {
  const { data: images, isLoading } = useListImages();
  const generateImage = useGenerateImage();
  const queryClient = useQueryClient();
  
  const [prompt, setPrompt] = useState("");
  const [style, setStyle] = useState("Photorealistic");

  const handleGenerate = () => {
    if (!prompt.trim()) return;
    generateImage.mutate({ data: { prompt, style } }, {
      onSuccess: () => {
        setPrompt("");
        queryClient.invalidateQueries({ queryKey: getListImagesQueryKey() });
      }
    });
  };

  return (
    <AppLayout>
      <div className="p-8 h-full flex flex-col max-w-6xl mx-auto w-full">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <ImageIcon className="w-8 h-8 text-fuchsia-400" /> Visual Synthesis
          </h2>
          <p className="text-gray-400 mt-2">Generate studio-grade images using state-of-the-art models.</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-6 mb-8 flex flex-col gap-4">
          <Textarea 
            placeholder="Describe the image you want to generate..." 
            className="bg-black/50 border-white/10 text-white min-h-[100px] resize-none text-lg"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
          />
          <div className="flex items-center gap-4 justify-between">
            <div className="w-64">
              <Select value={style} onValueChange={setStyle}>
                <SelectTrigger className="bg-black/50 border-white/10 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Photorealistic">Photorealistic</SelectItem>
                  <SelectItem value="Digital Art">Digital Art</SelectItem>
                  <SelectItem value="Anime">Anime</SelectItem>
                  <SelectItem value="Oil Painting">Oil Painting</SelectItem>
                  <SelectItem value="Watercolor">Watercolor</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button 
              size="lg" 
              className="bg-fuchsia-600 hover:bg-fuchsia-700 text-white px-8 rounded-full"
              onClick={handleGenerate}
              disabled={generateImage.isPending || !prompt.trim()}
            >
              {generateImage.isPending ? (
                <span className="animate-pulse flex items-center gap-2">Generating...</span>
              ) : (
                <span className="flex items-center gap-2"><Sparkles className="w-4 h-4" /> Synthesize Image</span>
              )}
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0">
          <h3 className="text-xl font-semibold text-white mb-6">Recent Syntheses</h3>
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map(i => <div key={i} className="aspect-square bg-white/5 animate-pulse rounded-2xl" />)}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {images?.map((img, i) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  key={img.id} 
                  className="group relative rounded-2xl overflow-hidden bg-black/50 border border-white/10 aspect-square"
                >
                  <img src={img.url} alt={img.prompt} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-4">
                    <p className="text-white text-sm font-medium line-clamp-2 mb-3">{img.prompt}</p>
                    <div className="flex gap-2">
                      <Button size="sm" variant="secondary" className="bg-white/20 hover:bg-white/30 text-white backdrop-blur-md">
                        <Download className="w-4 h-4 mr-2" /> Download
                      </Button>
                    </div>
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
