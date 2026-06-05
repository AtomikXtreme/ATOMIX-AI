import { AppLayout } from "@/components/AppLayout";
import { useGetAdminAnalytics } from "@workspace/api-client-react";
import { Users, Activity, Zap, AlertTriangle, Cpu } from "lucide-react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Admin() {
  const { data: analytics, isLoading } = useGetAdminAnalytics();

  const metrics = [
    { label: "Total Users", value: analytics?.totalUsers || 0, icon: Users, color: "text-blue-400" },
    { label: "Active Users", value: analytics?.activeUsers || 0, icon: Activity, color: "text-green-400" },
    { label: "Total Tokens", value: (analytics?.totalTokens || 0).toLocaleString(), icon: Zap, color: "text-yellow-400" },
    { label: "Total Chats", value: analytics?.totalChats || 0, icon: Cpu, color: "text-purple-400" },
    { label: "Error Count", value: analytics?.errorCount || 0, icon: AlertTriangle, color: "text-red-400" },
  ];

  return (
    <AppLayout>
      <div className="p-8 h-full overflow-y-auto">
        <h2 className="text-3xl font-bold mb-8 text-white tracking-tight flex items-center gap-3">
          <Cpu className="w-8 h-8 text-gray-400" /> System Admin
        </h2>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-32 bg-white/5 animate-pulse rounded-2xl" />)}
          </div>
        ) : (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {metrics.map((metric, i) => {
                const Icon = metric.icon;
                return (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    key={metric.label}
                  >
                    <Card className="bg-white/5 border-white/10">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-400">{metric.label}</CardTitle>
                        <Icon className={`w-4 h-4 ${metric.color}`} />
                      </CardHeader>
                      <CardContent>
                        <div className="text-3xl font-bold text-white">{metric.value}</div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>

            {analytics?.topModels && analytics.topModels.length > 0 && (
              <Card className="bg-white/5 border-white/10 mt-8">
                <CardHeader>
                  <CardTitle className="text-white">Top Models Utilized</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {analytics.topModels.map((model, i) => (
                      <div key={model.model} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded bg-black/50 flex items-center justify-center text-xs font-bold text-gray-400">
                            #{i + 1}
                          </div>
                          <span className="text-gray-200 font-medium">{model.model}</span>
                        </div>
                        <div className="text-right">
                          <div className="text-white">{model.count.toLocaleString()} calls</div>
                          <div className="text-xs text-gray-500">{model.tokens.toLocaleString()} tokens</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
