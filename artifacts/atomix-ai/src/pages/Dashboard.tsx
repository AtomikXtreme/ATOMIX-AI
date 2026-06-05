import { AppLayout } from "@/components/AppLayout";
import { useGetAnalyticsSummary } from "@workspace/api-client-react";
import { MessageSquare, Zap, FileText, BrainCircuit, Activity } from "lucide-react";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: summary, isLoading } = useGetAnalyticsSummary();

  const stats = [
    { label: "Total Chats", value: summary?.totalChats || 0, icon: <MessageSquare className="text-blue-400" /> },
    { label: "Messages", value: summary?.totalMessages || 0, icon: <Activity className="text-green-400" /> },
    { label: "Tokens Used", value: (summary?.tokensUsed || 0).toLocaleString(), icon: <Zap className="text-yellow-400" /> },
    { label: "Files Uploaded", value: summary?.filesUploaded || 0, icon: <FileText className="text-pink-400" /> },
    { label: "Memories", value: summary?.memoriesCount || 0, icon: <BrainCircuit className="text-violet-400" /> },
  ];

  return (
    <AppLayout>
      <div className="p-8 h-full overflow-y-auto">
        <h2 className="text-3xl font-bold mb-8 text-white tracking-tight">Command Dashboard</h2>
        
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map(i => <div key={i} className="h-32 bg-white/5 animate-pulse rounded-2xl" />)}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {stats.map((stat, i) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1 }}
                  key={stat.label} 
                  className="p-6 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center">
                    {stat.icon}
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm font-medium">{stat.label}</p>
                    <p className="text-2xl font-bold text-white">{stat.value}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {summary?.recentActivity && summary.recentActivity.length > 0 && (
              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <h3 className="text-xl font-bold text-white mb-6">Recent Activity</h3>
                <div className="space-y-4">
                  {summary.recentActivity.map((activity, i) => (
                    <div key={i} className="flex items-center gap-4 text-sm">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span className="text-gray-300">{activity.label}</span>
                      <span className="text-gray-500 ml-auto">{new Date(activity.timestamp).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
