import { AppLayout } from "@/components/AppLayout";
import { useListChats, useCreateChat, useDeleteChat, getListChatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import {
  Send, Bot, User, Mic, StopCircle, Plus, Search as SearchIcon,
  Settings, PanelLeft, Copy, Check, ChevronDown,
  Code2, BookOpen, Telescope, Sparkles, Zap, Trash2, FileDown, Pencil
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import ReactMarkdown from "react-markdown";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/esm/styles/prism";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";

/* ── Models ─────────────────────────────────────────── */
const MODELS = [
  { id: "llama-3.3-70b-versatile",       label: "Llama 3.3 70B",   badge: "Fast" },
  { id: "deepseek-r1-distill-llama-70b", label: "DeepSeek R1",     badge: "Reason" },
  { id: "mixtral-8x7b-32768",            label: "Mixtral 8x7B",    badge: "Long" },
  { id: "gemma2-9b-it",                  label: "Gemma 2 9B",      badge: "Lite" },
];

/* ── Chat modes ──────────────────────────────────────── */
const MODES = [
  {
    id: "general",
    label: "General",
    desc: "Everyday tasks and conversation",
    icon: Sparkles,
    color: "from-violet-500/20 to-violet-500/5 border-violet-500/20",
    iconColor: "text-violet-400",
    prompt: "You are ATOMIX AI, a highly capable and intelligent assistant. Be helpful, accurate, and concise.",
  },
  {
    id: "coding",
    label: "Coding",
    desc: "Write, debug, and optimize code",
    icon: Code2,
    color: "from-cyan-500/20 to-cyan-500/5 border-cyan-500/20",
    iconColor: "text-cyan-400",
    prompt: "You are ATOMIX AI, an expert software engineer. Help the user write clean, efficient, and well-documented code. Prefer code examples. Explain your reasoning step-by-step.",
  },
  {
    id: "studying",
    label: "Studying",
    desc: "Learn new concepts and summarize",
    icon: BookOpen,
    color: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/20",
    iconColor: "text-emerald-400",
    prompt: "You are ATOMIX AI, a patient and thorough tutor. Explain concepts clearly, use analogies, provide examples, and check for understanding. Break complex topics into digestible parts.",
  },
  {
    id: "research",
    label: "Research",
    desc: "Deep dive into complex topics",
    icon: Telescope,
    color: "from-amber-500/20 to-amber-500/5 border-amber-500/20",
    iconColor: "text-amber-400",
    prompt: "You are ATOMIX AI, a research assistant. Provide thorough, well-structured analysis. Cite reasoning, consider multiple perspectives, and synthesize information into clear insights.",
  },
];

/* ── Mode selector ───────────────────────────────────── */
function ModeSelector({ onSelect }: { onSelect: (modeId: string) => void }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-8">
      <motion.h2
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="text-3xl font-bold text-white mb-10 tracking-tight"
      >
        What are we doing today?
      </motion.h2>
      <div className="grid grid-cols-2 gap-4 w-full max-w-xl">
        {MODES.map((mode, i) => {
          const Icon = mode.icon;
          return (
            <motion.button
              key={mode.id}
              data-no-animate
              initial={{ opacity: 0, y: 20, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.45, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => onSelect(mode.id)}
              className={`text-left p-5 rounded-2xl border bg-gradient-to-br ${mode.color} backdrop-blur-sm transition-all hover:shadow-lg hover:shadow-black/30`}
            >
              <Icon className={`w-6 h-6 mb-3 ${mode.iconColor}`} />
              <div className="font-semibold text-white text-sm mb-1">{mode.label}</div>
              <div className="text-xs text-gray-400 leading-relaxed">{mode.desc}</div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Model dropdown ──────────────────────────────────── */
function ModelPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const current = MODELS.find(m => m.id === value) ?? MODELS[0];
  return (
    <div className="relative">
      <button
        data-no-animate
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 transition-colors"
      >
        <Zap className="w-3 h-3" />
        {current.label}
        <ChevronDown className={`w-3 h-3 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-52 bg-[#0f0f13] border border-white/10 rounded-xl shadow-2xl z-50 overflow-hidden"
          >
            {MODELS.map(m => (
              <button
                key={m.id}
                data-no-animate
                onClick={() => { onChange(m.id); setOpen(false); }}
                className={`w-full text-left px-4 py-3 text-sm flex items-center justify-between transition-colors hover:bg-white/5 ${m.id === value ? "text-primary" : "text-gray-300"}`}
              >
                <span>{m.label}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${m.id === value ? "border-primary/40 bg-primary/10 text-primary" : "border-white/10 bg-white/5 text-gray-500"}`}>
                  {m.badge}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ── Copy button ─────────────────────────────────────── */
function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <button
      data-no-animate
      onClick={copy}
      className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-white/5"
      title="Copy"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
    </button>
  );
}

/* ── Main component ──────────────────────────────────── */
export default function Chat() {
  const { data: chats } = useListChats();
  const createChat = useCreateChat();
  const deleteChat = useDeleteChat();
  const queryClient = useQueryClient();

  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [activeMode, setActiveMode] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState(MODELS[0].id);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftTitle, setDraftTitle] = useState("");
  const titleInputRef = useRef<HTMLInputElement>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const typewriterQueue = useRef<string>("");
  const typewriterInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isStreaming]);

  /* Select mode → create chat */
  const handleModeSelect = (modeId: string) => {
    setActiveMode(modeId);
    createChat.mutate(
      { data: { title: "New Conversation", model: selectedModel } },
      {
        onSuccess: (chat) => {
          setActiveChatId(chat.id);
          setMessages([]);
          queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
        },
      }
    );
  };

  const handleNewChat = () => {
    setActiveChatId(null);
    setActiveMode(null);
    setMessages([]);
    setIsEditingTitle(false);
    setDraftTitle("");
  };

  const saveTitle = async (newTitle: string) => {
    const trimmed = newTitle.trim();
    if (!trimmed || !activeChatId) { setIsEditingTitle(false); return; }
    try {
      await fetch(`/api/chats/${activeChatId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: trimmed }),
      });
      queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
    } finally {
      setIsEditingTitle(false);
    }
  };

  const startEditingTitle = () => {
    const current = chats?.find(c => c.id === activeChatId)?.title ?? "New Conversation";
    setDraftTitle(current);
    setIsEditingTitle(true);
    setTimeout(() => titleInputRef.current?.select(), 40);
  };

  const handleDeleteChat = (id: number) => {
    deleteChat.mutate({ id }, {
      onSuccess: () => {
        if (activeChatId === id) {
          setActiveChatId(null);
          setActiveMode(null);
          setMessages([]);
        }
        setConfirmDeleteId(null);
        queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
      },
    });
  };

  const handleExportPDF = async () => {
    if (messages.length === 0) return;
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF({ orientation: "p", unit: "mm", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const margin = 15;
    const maxW = pageW - margin * 2;
    let y = 22;
    const title = chats?.find(c => c.id === activeChatId)?.title ?? "Chat";

    // Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.setTextColor(139, 92, 246);
    doc.text(title, margin, y);
    y += 7;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 150);
    doc.text(`ATOMIX AI  ·  ${new Date().toLocaleDateString("en-US", { year:"numeric", month:"long", day:"numeric" })}`, margin, y);
    y += 8;

    // Divider
    doc.setDrawColor(139, 92, 246);
    doc.setLineWidth(0.3);
    doc.line(margin, y, pageW - margin, y);
    y += 8;

    for (const msg of messages) {
      if (!msg.content) continue;

      // Role badge
      const isUser = msg.role === "user";
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(isUser ? 200 : 100, isUser ? 200 : 140, isUser ? 200 : 246);
      doc.text(isUser ? "YOU" : "ATOMIX AI", margin, y);
      y += 5;

      // Message body
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(30, 30, 40);
      const clean = msg.content
        .replace(/```[\s\S]*?```/g, "[code block]")
        .replace(/[#*`_~]/g, "")
        .trim();
      const lines = doc.splitTextToSize(clean, maxW);
      for (const line of lines) {
        if (y > 275) { doc.addPage(); y = 20; }
        doc.text(line, margin, y);
        y += 5;
      }
      y += 6;
      if (y > 275) { doc.addPage(); y = 20; }
    }

    // Footer
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.setTextColor(160, 160, 180);
    doc.text("Generated by ATOMIX AI — atomix.ai", margin, 290);

    doc.save(`${title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-atomix.pdf`);
  };

  const handleSend = async () => {
    if (!input.trim() || !activeChatId) return;

    const currentInput = input;
    const mode = MODES.find(m => m.id === activeMode);
    const systemPrompt = mode?.prompt ?? MODES[0].prompt;

    setMessages(prev => [...prev, { id: Date.now(), role: "user", content: currentInput, createdAt: new Date().toISOString() }]);
    setInput("");
    setIsStreaming(true);

    const botId = Date.now() + 1;
    setMessages(prev => [...prev, { id: botId, role: "assistant", content: "", createdAt: new Date().toISOString() }]);

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    // Reset typewriter queue and start draining interval
    typewriterQueue.current = "";
    if (typewriterInterval.current) clearInterval(typewriterInterval.current);

    // Drain ~3 chars per tick at 12ms → ~250 chars/sec (fast, premium feel)
    typewriterInterval.current = setInterval(() => {
      const q = typewriterQueue.current;
      if (q.length === 0) return;
      const chunk = q.slice(0, 3);
      typewriterQueue.current = q.slice(3);
      setMessages(prev =>
        prev.map(m => m.id === botId ? { ...m, content: m.content + chunk } : m)
      );
    }, 12);

    try {
      const res = await fetch("/api/stream/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chatId: activeChatId,
          message: currentInput,
          model: selectedModel,
          systemPromptOverride: systemPrompt,
          useMemory: true,
        }),
        signal: ctrl.signal,
      });

      if (!res.ok || !res.body) throw new Error("Stream failed");

      const reader = res.body.getReader();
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
                // Push to typewriter queue instead of directly updating
                typewriterQueue.current += data.delta;
              }
              if (data.done) {
                queryClient.invalidateQueries({ queryKey: getListChatsQueryKey() });
              }
            } catch {}
          }
        }
      }

      // Wait for typewriter queue to fully drain before marking done
      await new Promise<void>(resolve => {
        const check = setInterval(() => {
          if (typewriterQueue.current.length === 0) {
            clearInterval(check);
            resolve();
          }
        }, 16);
      });
    } catch (err: unknown) {
      // On abort or error, flush remaining queue instantly
      if (typewriterQueue.current.length > 0) {
        const remaining = typewriterQueue.current;
        typewriterQueue.current = "";
        setMessages(prev =>
          prev.map(m => m.id === botId ? { ...m, content: m.content + remaining } : m)
        );
      }
      if (err instanceof Error && err.name !== "AbortError") {
        setMessages(prev => prev.map(m =>
          m.id === botId ? { ...m, content: m.content || "⚠️ Failed to get response. Please check your API key." } : m
        ));
      }
    } finally {
      if (typewriterInterval.current) {
        clearInterval(typewriterInterval.current);
        typewriterInterval.current = null;
      }
      typewriterQueue.current = "";
      setIsStreaming(false);
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
  };

  const filteredChats = chats?.filter(c =>
    c.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const showModeSelector = !activeChatId && !activeMode;

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* ── Chat sidebar ── */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 280, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            className="flex-shrink-0 bg-background border-r border-white/5 flex flex-col h-full overflow-hidden"
          >
            <div className="p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded bg-gradient-to-br from-primary to-cyan-500" />
                <span className="font-bold tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">ATOMIX</span>
              </div>
            </div>

            <div className="px-4 mb-3">
              <Button onClick={handleNewChat} className="w-full bg-primary hover:bg-primary/90 text-white rounded-lg">
                <Plus className="w-4 h-4 mr-2" /> New Chat
              </Button>
            </div>

            <div className="px-4 mb-3">
              <div className="relative">
                <SearchIcon className="w-4 h-4 absolute left-3 top-2.5 text-gray-500" />
                <Input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search chats..."
                  className="bg-white/5 border-none pl-9 h-9 text-sm text-white"
                />
              </div>
            </div>

            <ScrollArea className="flex-1 px-2">
              <div className="space-y-1">
                <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider">Conversations</div>
                {filteredChats?.map(chat => (
                  <div key={chat.id} className="group relative">
                    <button
                      data-no-animate
                      onClick={() => { setActiveChatId(chat.id); setMessages([]); setActiveMode("general"); setConfirmDeleteId(null); }}
                      className={`w-full text-left px-3 py-2 pr-8 rounded-lg text-sm truncate transition-colors ${activeChatId === chat.id ? "bg-white/10 text-white" : "text-gray-400 hover:bg-white/5 hover:text-white"}`}
                    >
                      {chat.title}
                    </button>
                    {/* Delete button — appears on hover */}
                    {confirmDeleteId === chat.id ? (
                      <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <button
                          data-no-animate
                          onClick={(e) => { e.stopPropagation(); handleDeleteChat(chat.id); }}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/80 text-white hover:bg-red-500"
                        >
                          Delete
                        </button>
                        <button
                          data-no-animate
                          onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(null); }}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-gray-300 hover:bg-white/20"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        data-no-animate
                        onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(chat.id); }}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-1 rounded text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-white/5 flex items-center justify-between">
              <Link href="/dashboard" className="text-gray-400 hover:text-white transition-colors text-sm">Dashboard</Link>
              <Link href="/settings" className="text-gray-400 hover:text-white transition-colors">
                <Settings className="w-4 h-4" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Main area ── */}
      <main className="flex-1 flex flex-col relative bg-black/40 shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.5)] z-10 border-l border-white/5 h-full overflow-hidden">
        {/* Header */}
        <header className="h-14 border-b border-white/5 flex items-center px-4 justify-between bg-background/50 backdrop-blur-md sticky top-0 z-20 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button data-no-animate onClick={() => setSidebarOpen(!sidebarOpen)} className="text-gray-400 hover:text-white transition-colors flex-shrink-0">
              <PanelLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              {isEditingTitle ? (
                <input
                  ref={titleInputRef}
                  value={draftTitle}
                  onChange={e => setDraftTitle(e.target.value)}
                  onBlur={() => saveTitle(draftTitle)}
                  onKeyDown={e => {
                    if (e.key === "Enter") saveTitle(draftTitle);
                    if (e.key === "Escape") setIsEditingTitle(false);
                  }}
                  className="bg-white/10 border border-primary/40 rounded-lg px-2 py-1 text-sm text-white font-semibold focus:outline-none focus:border-primary w-56"
                  maxLength={60}
                  autoFocus
                />
              ) : (
                <button
                  data-no-animate
                  onClick={activeChatId ? startEditingTitle : undefined}
                  className={`font-semibold text-white text-sm truncate max-w-[200px] ${activeChatId ? "hover:text-primary transition-colors cursor-text" : "cursor-default"}`}
                  title={activeChatId ? "Click to rename" : undefined}
                >
                  {activeChatId ? (chats?.find(c => c.id === activeChatId)?.title || "Chat") : "New Chat"}
                </button>
              )}
              {activeChatId && !isEditingTitle && (
                <button data-no-animate onClick={startEditingTitle} className="text-gray-600 hover:text-gray-300 transition-colors flex-shrink-0">
                  <Pencil className="w-3 h-3" />
                </button>
              )}
              {activeMode && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full border flex-shrink-0 ${
                  MODES.find(m => m.id === activeMode)?.color ?? ""
                } ${MODES.find(m => m.id === activeMode)?.iconColor ?? ""}`}>
                  {MODES.find(m => m.id === activeMode)?.label}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeChatId && messages.length > 0 && (
              <button
                data-no-animate
                onClick={handleExportPDF}
                title="Export as PDF"
                className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 border border-white/5 hover:border-white/10 transition-all"
              >
                <FileDown className="w-3.5 h-3.5" />
                PDF
              </button>
            )}
            <ModelPicker value={selectedModel} onChange={setSelectedModel} />
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8" ref={scrollRef}>
          <AnimatePresence mode="wait">
            {showModeSelector ? (
              <motion.div
                key="mode-selector"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full"
              >
                <ModeSelector onSelect={handleModeSelect} />
              </motion.div>
            ) : (
              <motion.div
                key="messages"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="max-w-3xl mx-auto space-y-6 pb-32"
              >
                {messages.length === 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col items-center justify-center h-[44vh] text-center gap-5"
                  >
                    {/* Editable title at top of chat */}
                    <div className="w-full max-w-md">
                      <p className="text-xs text-gray-600 uppercase tracking-widest mb-2">Name this conversation</p>
                      <input
                        value={(() => {
                          const t = chats?.find(c => c.id === activeChatId)?.title;
                          return (t === "New Conversation" || t === "New Chat") ? "" : (t ?? "");
                        })()}
                        onChange={async e => {
                          const val = e.target.value;
                          if (!activeChatId) return;
                          // Optimistic: save on change (debounced via blur)
                          setDraftTitle(val);
                        }}
                        onBlur={e => {
                          const val = e.target.value.trim();
                          if (val && activeChatId) saveTitle(val);
                        }}
                        onKeyDown={e => {
                          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                        }}
                        placeholder="Give it a name, or let AI title it after your first message…"
                        className="w-full bg-transparent border-b border-white/10 focus:border-primary/60 text-white text-lg font-semibold text-center pb-2 focus:outline-none placeholder:text-gray-700 placeholder:text-sm placeholder:font-normal transition-colors"
                        maxLength={60}
                      />
                    </div>
                    <div className="opacity-30 mt-2">
                      <Bot className="w-8 h-8 text-white mx-auto mb-2" />
                      <p className="text-xs text-gray-500">
                        Type your first message below to begin
                      </p>
                    </div>
                  </motion.div>
                )}
                {messages.map((msg) => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex gap-4 group ${msg.role === "user" ? "flex-row-reverse" : ""}`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${msg.role === "user" ? "bg-white/10 text-white" : "bg-primary/20 text-primary border border-primary/30"}`}>
                      {msg.role === "user" ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                    </div>
                    <div className={`max-w-[80%] rounded-2xl p-4 relative ${msg.role === "user" ? "bg-white/5 text-white" : "text-gray-200"}`}>
                      {/* Copy button */}
                      {msg.content && (
                        <div className={`absolute -top-2 ${msg.role === "user" ? "left-2" : "right-2"} flex gap-1`}>
                          <CopyButton text={msg.content} />
                        </div>
                      )}
                      {msg.role === "assistant" && msg.content === "" ? (
                        <span className="flex gap-1.5 items-center h-5 px-1">
                          <span className="typing-dot w-2 h-2 rounded-full bg-primary" />
                          <span className="typing-dot w-2 h-2 rounded-full bg-violet-400" />
                          <span className="typing-dot w-2 h-2 rounded-full bg-cyan-400" />
                        </span>
                      ) : (
                        <div className="prose prose-invert max-w-none">
                          <ReactMarkdown
                            components={{
                              code({ node, inline, className, children, ...props }: any) {
                                const match = /language-(\w+)/.exec(className || "");
                                return !inline && match ? (
                                  <SyntaxHighlighter
                                    {...props}
                                    style={atomDark as any}
                                    language={match[1]}
                                    PreTag="div"
                                    className="rounded-xl overflow-hidden border border-white/10 my-4"
                                  >
                                    {String(children).replace(/\n$/, "")}
                                  </SyntaxHighlighter>
                                ) : (
                                  <code {...props} className="bg-white/10 px-1.5 py-0.5 rounded text-sm text-primary-foreground font-mono">
                                    {children}
                                  </code>
                                );
                              },
                            }}
                          >
                            {msg.content}
                          </ReactMarkdown>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Input bar — only show when chat is active */}
        {!showModeSelector && (
          <div className="p-4 bg-background/80 backdrop-blur-xl border-t border-white/5 absolute bottom-0 left-0 right-0">
            <div className="max-w-3xl mx-auto relative flex items-end gap-2 bg-black/50 border border-white/10 rounded-2xl p-2 focus-within:border-primary/50 transition-colors">
              <button data-no-animate className="p-2 text-gray-400 hover:text-white rounded-xl transition-colors shrink-0">
                <Mic className="w-5 h-5" />
              </button>
              <TextareaAutosize
                value={input}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setInput(e.target.value)}
                onKeyDown={(e: React.KeyboardEvent<HTMLTextAreaElement>) => {
                  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); }
                }}
                placeholder={`Message ATOMIX${activeMode ? ` · ${MODES.find(m => m.id === activeMode)?.label}` : ""}…`}
                className="flex-1 bg-transparent border-none text-white resize-none max-h-32 min-h-[24px] py-2 px-2 focus:outline-none text-sm"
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
            <div className="text-center mt-2 text-[10px] text-gray-600">
              AI can make mistakes. Consider verifying important information.
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function TextareaAutosize(props: any) {
  return (
    <textarea
      {...props}
      onInput={(e) => {
        const t = e.target as HTMLTextAreaElement;
        t.style.height = "auto";
        t.style.height = `${Math.min(t.scrollHeight, 128)}px`;
        if (props.onInput) props.onInput(e);
      }}
    />
  );
}
