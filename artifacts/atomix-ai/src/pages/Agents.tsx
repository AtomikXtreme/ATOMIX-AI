import { AppLayout } from "@/components/AppLayout";
import { useListAgents } from "@workspace/api-client-react";
import { motion } from "framer-motion";
import { Bot, Code2, BookOpen, GraduationCap, Briefcase, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

const defaultIcons: Record<string, any> = {
  "Research": BookOpen,
  "Coding": Code2,
  "Writing": BookOpen,
  "Study": GraduationCap,
  "Business": Briefcase
};

export default function Agents() {
  const { data: agents, isLoading } = useListAgents();

  return (
    <AppLayout>
      <div className="p-8 h-full flex flex-col">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-white tracking-tight">Agent Network</h2>
            <p className="text-gray-400 mt-2">Specialized AI models configured for specific workflows.</p>
          </div>
          <Button className="bg-primary hover:bg-primary/90 text-white rounded-full px-6">
            <Plus className="w-4 h-4 mr-2" /> Create Agent
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="h-48 bg-white/5 animate-pulse rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {agents?.map((agent, i) => {
                const Icon = defaultIcons[agent.category] || Bot;
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    key={agent.id} 
                    className="p-6 rounded-2xl bg-gradient-to-b from-white/10 to-white/5 border border-white/10 hover:border-primary/50 transition-all cursor-pointer group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-primary/20 transition-all">
                      <Icon className="w-6 h-6 text-white group-hover:text-primary transition-colors" />
                    </div>
                    <h3 className="text-xl font-bold text-white mb-2">{agent.name}</h3>
                    <p className="text-gray-400 text-sm line-clamp-2">{agent.description}</p>
                    <div className="mt-4 flex items-center gap-2">
                      <span className="text-xs font-medium px-2 py-1 rounded bg-white/10 text-gray-300">
                        {agent.category}
                      </span>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
