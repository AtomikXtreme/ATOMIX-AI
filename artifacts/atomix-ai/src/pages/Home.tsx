import { Link } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Brain, Image as ImageIcon, Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden relative selection:bg-primary selection:text-primary-foreground">
      {/* Background gradients */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none">
        <div className="absolute -top-[40%] -left-[20%] w-[70%] h-[70%] rounded-full bg-primary/20 blur-[120px] mix-blend-screen" />
        <div className="absolute top-[20%] -right-[20%] w-[60%] h-[60%] rounded-full bg-cyan-500/10 blur-[120px] mix-blend-screen" />
        <div className="absolute -bottom-[40%] left-[10%] w-[80%] h-[80%] rounded-full bg-violet-600/15 blur-[150px] mix-blend-screen" />
      </div>

      <main className="container mx-auto px-6 pt-32 pb-24 relative z-10 flex flex-col items-center justify-center min-h-[100dvh]">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-4xl mx-auto space-y-8"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 backdrop-blur-md mb-4 shadow-[0_0_15px_rgba(255,255,255,0.05)]">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="text-sm font-medium tracking-wide text-gray-300">ATOMIX AI COMMAND CENTER</span>
          </div>
          
          <h1 className="text-6xl md:text-8xl font-bold tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white via-gray-200 to-gray-500">
            The ultimate <br /> cognitive engine.
          </h1>
          
          <p className="text-xl md:text-2xl text-gray-400 max-w-2xl mx-auto leading-relaxed font-light">
            A premium AI workspace uniting ChatGPT, Claude, and Perplexity under one impossibly fast, beautiful interface.
          </p>
          
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/chat">
              <Button size="lg" className="h-14 px-8 text-lg rounded-full bg-primary hover:bg-primary/90 text-white shadow-[0_0_40px_-10px_rgba(139,92,246,0.5)] transition-all hover:scale-105" data-testid="btn-enter-app">
                Initialize System <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
          </div>
          <p className="text-xs text-gray-600 pt-2 tracking-widest uppercase">
            Developed &amp; made by <span className="text-gray-500">Atomic</span> <span className="text-violet-500/60">aka Arnav</span>
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-32 grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl"
        >
          <FeatureCard 
            icon={<Brain className="w-6 h-6 text-violet-400" />}
            title="Multiple Models"
            description="Seamlessly switch between top-tier models mid-conversation."
          />
          <FeatureCard 
            icon={<Search className="w-6 h-6 text-cyan-400" />}
            title="Deep Research"
            description="Perplexity-style web search with exact citations and reasoning."
          />
          <FeatureCard 
            icon={<ImageIcon className="w-6 h-6 text-fuchsia-400" />}
            title="Visual Synthesis"
            description="Studio-grade image generation directly in your workflow."
          />
        </motion.div>
      </main>
    </div>
  );
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) {
  return (
    <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/5 backdrop-blur-xl hover:bg-white/[0.04] transition-colors group">
      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
        {icon}
      </div>
      <h3 className="text-xl font-semibold mb-2 text-gray-200">{title}</h3>
      <p className="text-gray-400 font-light leading-relaxed">{description}</p>
    </div>
  );
}
