import { AppLayout } from "@/components/AppLayout";
import { useGetSettings, useUpdateSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

export default function Settings() {
  const { data: settings, isLoading } = useGetSettings();
  const updateSettings = useUpdateSettings();
  const queryClient = useQueryClient();

  const handleUpdate = (updates: any) => {
    updateSettings.mutate({ data: updates }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      }
    });
  };

  return (
    <AppLayout>
      <div className="p-8 h-full overflow-y-auto max-w-3xl">
        <h2 className="text-3xl font-bold mb-8 text-white tracking-tight">System Settings</h2>
        
        {isLoading ? (
          <div className="space-y-6">
            {[1, 2, 3].map(i => <div key={i} className="h-20 bg-white/5 animate-pulse rounded-xl" />)}
          </div>
        ) : (
          <div className="space-y-8 bg-white/5 border border-white/10 rounded-2xl p-6">
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-white">Default Model</h3>
              <Select 
                value={settings?.defaultModel || "llama-3.3-70b-versatile"} 
                onValueChange={(val) => handleUpdate({ defaultModel: val })}
              >
                <SelectTrigger className="w-full bg-black/50 border-white/10">
                  <SelectValue placeholder="Select a model" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="llama-3.3-70b-versatile">Llama 3.3 70B</SelectItem>
                  <SelectItem value="deepseek-r1-distill-llama-70b">DeepSeek R1</SelectItem>
                  <SelectItem value="mixtral-8x7b-32768">Mixtral 8x7B</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between">
                <Label className="text-white text-base">Temperature</Label>
                <span className="text-gray-400">{settings?.temperature || 0.7}</span>
              </div>
              <Slider 
                value={[settings?.temperature || 0.7]} 
                min={0} max={2} step={0.1}
                onValueChange={([val]) => handleUpdate({ temperature: val })}
                className="py-4"
              />
              <p className="text-sm text-gray-500">Higher values make output more random, lower values more deterministic.</p>
            </div>

            <div className="space-y-6 pt-4 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base text-white">Voice Mode</Label>
                  <p className="text-sm text-gray-500">Enable speech-to-text and text-to-speech</p>
                </div>
                <Switch 
                  checked={settings?.voiceEnabled ?? false} 
                  onCheckedChange={(checked) => handleUpdate({ voiceEnabled: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-base text-white">Continuous Memory</Label>
                  <p className="text-sm text-gray-500">Allow AI to remember details across chats</p>
                </div>
                <Switch 
                  checked={settings?.memoryEnabled ?? true} 
                  onCheckedChange={(checked) => handleUpdate({ memoryEnabled: checked })}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
