import { AppLayout } from "@/components/AppLayout";
import { useListChats, useCreateChat, getListChatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Mic, StopCircle, Plus, Search as SearchIcon, Hash, Settings, PanelLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";

export default function Chat() {
  const { data: chats, isLoading: isLoadingChats } = useListChats();
  const createChat = useCreateChat();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  const handleNewChat = () => {
    createChat.mutate({ data: { title: "New Conversation", model: "llama-3.3-70b-versatile" } }, {
      onSuccess: (chat) => {
        setActiveChatId(chat.id);
        setMessages([]);
        queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
      }
    });
  };

  const handleSend = async () => {
    if (!input.trim() || !activeChatId) return;

    const currentInput = input;
    const userMessage = { id: Date.now(), role: "user", content: currentInput, createdAt: new Date().toISOString() };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setIsStreaming(true);

    const botMessageId = Date.now() + 1;
    setMessages(prev => [...prev, { id: botMessageId, role: "assistant", content: "", createdAt: new Date().toISOString() }]);

    const abortController = new AbortController();
    (eventSourceRef as React.MutableRefObject<AbortController | null>).current = abortController;

    try {
      const response = await fetch("/api/stream/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId: activeChatId, message: currentInput, model: "llama-3.3-70b-versatile" }),
        signal: abortController.signal,
      });

      if (!response.ok || !response.body) {
        throw new Error("Stream request failed");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.delta) {
                setMessages(prev => prev.map(m =>
                  m.id === botMessageId ? { ...m, content: m.content + data.delta } : m
                ));
              }
              if (data.done) {
                queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
              }
            } catch {}
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== "AbortError") {
        setMessages(prev => prev.map(m =>
          m.id === botMessageId ? { ...m, content: m.content || "⚠️ Failed to get response. Please check your API key." } : m
        ));
      }
    } finally {
      setIsStreaming(false);
    }
  };

  const handleStop = () => {
    const ctrl = (eventSourceRef as React.MutableRefObject<AbortController | null>).current;
    if (ctrl) {
      ctrl.abort();
      setIsStreaming(false);
    }
  };

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div 
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="flex-shrink-0 bg-background border-r border-white/5 flex flex-col h-full"
          >
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-gradient-to-br from-primary to-cyan-500" />
                <span className="font-bold tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">ATOMIX</span>
              </div>
            </div>
            
            <div className="px-4 mb-4">
              <Button onClick={handleNewChat} className="w-full bg-primary hover:bg-primary/90 text-white rounded-lg">
                <Plus className="w-4 h-4 mr-2" /> New Chat
              </Button>
            </div>

            <div className="px-4 mb-4">
              <div className="relative">
                <SearchIcon className="w-4 h-4 absolute left-3 top-2.5 text-gray-500" />
                <Input placeholder="Search chats..." className="bg-white/5 border-none pl-9 h-9 text-sm text-white" />
              </div>
            </div>

            <ScrollArea className="flex-1 px-2">
              <div className="space-y-1">
                <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Today</div>
                {chats?.map(chat => (
                  <button 
                    key={chat.id}
                    onClick={() => setActiveChatId(chat.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm truncate transition-colors ${activeChatId === chat.id ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}
                  >
                    {chat.title}
                  </button>
                ))}
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-white/5 flex items-center justify-between">
              <Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors">
                <span className="text-sm">Dashboard</span>
              </Link>
              <Link href="/settings" className="text-gray-400 hover:text-white transition-colors">
                <Settings className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="flex-1 flex flex-col relative bg-black/40 shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.5)] z-10 border-l border-white/5 h-full">
        <header className="h-14 border-b border-white/5 flex items-center px-4 justify-between bg-background/50 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-400 hover:text-white transition-colors">
              <PanelLeft className="w-5 h-5" />
            </button>
            <span className="font-semibold text-white">
              {chats?.find(c => c.id === activeChatId)?.title || "Select a chat"}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary border border-primary/30">
              Llama 3.3 70B
            </span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8" ref={scrollRef}>
          <div className="max-w-3xl mx-auto space-y-6 pb-20">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[50vh] text-center opacity-50">
                <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                  <Bot className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">How can I help you today?</h3>
                <p className="text-sm text-gray-400">Initialize a command or start a conversation.</p>
              </div>
            ) : (
              messages.map((msg, i) => (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                >
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${msg.role === "user" ? "bg-white/10 text-white" : "bg-primary/20 text-primary border border-primary/30"}`}>
                    {msg.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                  </div>
                  <div className={`max-w-[80%] rounded-2xl p-4 ${msg.role === "user" ? "bg-white/5 text-white" : "text-gray-200"}`}>
                    {msg.role === "assistant" && msg.content === "" ? (
                      <span className="flex gap-1 items-center">
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse delay-75" />
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse delay-150" />
                      </span>
                    ) : (
                      <div className="prose prose-invert max-w-none">
                        <ReactMarkdown
                          components={{
                            code({node, inline, className, children, ...props}: any) {
                              const match = /language-(\w+)/.exec(className || '')
                              return !inline && match ? (
                                <SyntaxHighlighter
                                  {...props}
                                  children={String(children).replace(/\n$/, '')}
                                  style={atomDark as any}
                                  language={match[1]}
                                  PreTag="div"
                                  className="rounded-xl overflow-hidden border border-white/10 my-4"
                                />
                              ) : (
                                <code {...props} className="bg-white/10 px-1.5 py-0.5 rounded text-sm text-primary-foreground font-mono">
                                  {children}
                                </code>
                              )
                            }
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        <div className="p-4 bg-background/80 backdrop-blur-xl border-t border-white/5 absolute bottom-0 left-0 right-0">
          <div className="max-w-3xl mx-auto relative flex items-end gap-2 bg-black/50 border border-white/10 rounded-2xl p-2 focus-within:border-primary/50 transition-colors">
            <button className="p-2 text-gray-400 hover:text-white rounded-xl transition-colors shrink-0">
              <Mic className="w-5 h-5" />
            </button>
            <TextareaAutosize 
              value={input}
              onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value)}
              onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Message ATOMIX..."
              className="flex-1 bg-transparent border-none text-white resize-none max-h-32 min-h-[24px] py-2 px-2 focus:outline-none"
              minRows={1}
            />
            {isStreaming ? (
              <Button size="icon" onClick={handleStop} className="rounded-xl bg-destructive hover:bg-destructive/90 text-white shrink-0 h-10 w-10">
                <StopCircle className="w-5 h-5" />
              </Button>
            ) : (
              <Button size="icon" onClick={handleSend} disabled={!input.trim() || !activeChatId} className="rounded-xl bg-primary hover:bg-primary/90 text-white shrink-0 h-10 w-10">
                <Send className="w-4 h-4" />
              </Button>
            )}
          </div>
          <div className="text-center mt-2 text-[10px] text-gray-500">
            AI can make mistakes. Consider verifying important information.
          </div>
        </div>
      </main>
    </div>
  );
}

// Simple TextareaAutosize component to replace react-textarea-autosize dependency
function TextareaAutosize(props: any) {
  return (
    <textarea
      {...props}
      onInput={(e) => {
        const target = e.target as HTMLTextAreaElement;
        target.style.height = "auto";
        target.style.height = `${Math.min(target.scrollHeight, 128)}px`;
        if (props.onInput) props.onInput(e);
      }}
    />
  );
}
