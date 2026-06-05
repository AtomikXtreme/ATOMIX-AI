import { AppLayout } from "@/components/AppLayout";
import { useState } from "react";
import { Search as SearchIcon, Globe, ArrowRight, ExternalLink } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";

export default function Search() {
  const [query, setQuery] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!query.trim()) return;
    
    setIsSearching(true);
    setHasSearched(true);
    
    // Simulate search delay
    setTimeout(() => {
      setIsSearching(false);
    }, 2000);
  };

  return (
    <AppLayout>
      <div className="p-8 h-full flex flex-col items-center">
        
        <AnimatePresence>
          {!hasSearched ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex-1 w-full max-w-3xl flex flex-col justify-center items-center -mt-20"
            >
              <div className="mb-8 text-center">
                <Globe className="w-16 h-16 text-cyan-500 mx-auto mb-6 opacity-80" />
                <h2 className="text-4xl font-bold text-white tracking-tight">Deep Search</h2>
                <p className="text-gray-400 mt-2 text-lg">Synthesize information from across the web with exact citations.</p>
              </div>

              <form onSubmit={handleSearch} className="w-full relative group">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-cyan-500/20 rounded-2xl blur-xl group-hover:opacity-100 opacity-50 transition-opacity" />
                <div className="relative flex items-center bg-black/80 border border-white/10 rounded-2xl focus-within:border-cyan-500/50 transition-colors shadow-2xl p-2">
                  <SearchIcon className="w-6 h-6 text-gray-500 ml-4 shrink-0" />
                  <Input 
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Ask anything..." 
                    className="bg-transparent border-none text-lg text-white h-14 focus-visible:ring-0 placeholder:text-gray-600"
                  />
                  <Button type="submit" size="icon" className="w-12 h-12 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white shrink-0 mr-1" disabled={!query.trim()}>
                    <ArrowRight className="w-5 h-5" />
                  </Button>
                </div>
              </form>
              
              <div className="mt-8 flex gap-3 flex-wrap justify-center text-sm">
                <span className="text-gray-600 font-medium px-2 py-1">Try:</span>
                {["Latest breakthroughs in solid state batteries", "Explain quantum computing", "Nvidia earnings summary"].map(q => (
                  <button key={q} onClick={() => { setQuery(q); handleSearch(); }} className="px-3 py-1 rounded-full bg-white/5 text-gray-400 hover:text-white hover:bg-white/10 transition-colors border border-white/5">
                    {q}
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="w-full max-w-4xl flex flex-col h-full"
            >
              <form onSubmit={handleSearch} className="relative mb-8 shrink-0">
                <SearchIcon className="w-5 h-5 text-gray-500 absolute left-4 top-3.5" />
                <Input 
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="bg-white/5 border-white/10 text-white pl-12 h-12 rounded-xl focus-visible:ring-cyan-500"
                />
              </form>

              <div className="flex-1 overflow-y-auto pr-4 space-y-8 pb-12">
                <h3 className="text-2xl font-bold text-white">{query}</h3>
                
                {isSearching ? (
                  <div className="space-y-6">
                    <div className="flex gap-2 mb-4">
                      {[1,2,3].map(i => <div key={i} className="w-32 h-12 bg-white/5 animate-pulse rounded-lg" />)}
                    </div>
                    <div className="space-y-3">
                      <div className="h-4 bg-white/5 animate-pulse rounded w-full" />
                      <div className="h-4 bg-white/5 animate-pulse rounded w-11/12" />
                      <div className="h-4 bg-white/5 animate-pulse rounded w-4/5" />
                      <div className="h-4 bg-white/5 animate-pulse rounded w-full" />
                      <div className="h-4 bg-white/5 animate-pulse rounded w-3/4" />
                    </div>
                  </div>
                ) : (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                    <div className="flex gap-3 mb-6 overflow-x-auto pb-2 scrollbar-hide">
                      {[1,2,3,4].map(i => (
                        <a key={i} href="#" className="flex-shrink-0 w-48 p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors block">
                          <div className="text-xs font-bold text-gray-400 mb-1 flex items-center gap-1"><ExternalLink className="w-3 h-3" /> Source {i}</div>
                          <div className="text-sm text-gray-200 line-clamp-2">Article title goes here summarizing the content.</div>
                        </a>
                      ))}
                    </div>
                    
                    <div className="prose prose-invert max-w-none prose-p:text-gray-300 prose-p:leading-relaxed text-lg">
                      <p>
                        This is a simulated search result. In a fully implemented system, this would contain a synthesized answer gathered from multiple web sources, complete with inline citations<sup>[1]</sup>.
                      </p>
                      <p>
                        The search capability leverages Perplexity-style workflows to fetch real-time data, parse relevant documents, and generate a cohesive, accurate response formatted in markdown. It provides immediate value by cutting through SEO noise and delivering straight facts<sup>[2]</sup>.
                      </p>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
