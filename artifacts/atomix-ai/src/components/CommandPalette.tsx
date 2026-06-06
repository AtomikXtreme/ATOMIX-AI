import { useState, useEffect, useRef, useCallback } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  MessageSquare, Users, BrainCircuit, Database, Image as ImageIcon,
  LayoutDashboard, Settings, Search, Home, Shield,
  Code2, BookOpen, Telescope, Sparkles,
  ArrowRight, Hash, Command,
} from "lucide-react";

/* ── All navigable pages ──────────────────────── */
const PAGES = [
  { label: "Chat",       href: "/chat",      icon: MessageSquare,   desc: "Start or resume a conversation" },
  { label: "Search",     href: "/search",    icon: Search,           desc: "Search across everything" },
  { label: "Agents",     href: "/agents",    icon: Users,            desc: "Manage your AI agents" },
  { label: "Memory",     href: "/memory",    icon: BrainCircuit,     desc: "View stored memories" },
  { label: "Knowledge",  href: "/knowledge", icon: Database,         desc: "Your knowledge base files" },
  { label: "Images",     href: "/images",    icon: ImageIcon,        desc: "AI image generation" },
  { label: "Dashboard",  href: "/dashboard", icon: LayoutDashboard,  desc: "Analytics and stats" },
  { label: "Settings",   href: "/settings",  icon: Settings,         desc: "Account and preferences" },
  { label: "Admin",      href: "/admin",     icon: Shield,           desc: "Admin panel" },
  { label: "Home",       href: "/",          icon: Home,             desc: "Landing page" },
];

/* ── Chat modes ───────────────────────────────── */
const CHAT_MODES = [
  { label: "General chat",   icon: Sparkles,   desc: "Everyday tasks and conversation",  color: "text-violet-400" },
  { label: "Coding session", icon: Code2,       desc: "Write, debug, optimize code",      color: "text-cyan-400" },
  { label: "Study mode",     icon: BookOpen,    desc: "Learn and summarize topics",       color: "text-emerald-400" },
  { label: "Research deep dive", icon: Telescope, desc: "Complex analysis and synthesis", color: "text-amber-400" },
];

/* ── Context to open palette from anywhere ────── */
import { createContext, useContext } from "react";

interface PaletteCtx { open: () => void; close: () => void }
export const CommandPaletteContext = createContext<PaletteCtx>({ open: () => {}, close: () => {} });
export const useCommandPalette = () => useContext(CommandPaletteContext);

/* ── Highlight matching text ──────────────────── */
function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-primary/30 text-primary rounded-sm">{text.slice(idx, idx + query.length)}</mark>
      {text.slice(idx + query.length)}
    </>
  );
}

/* ── Main component ───────────────────────────── */
export function CommandPalette({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);

  const openPalette = useCallback(() => { setIsOpen(true); setQuery(""); setSelectedIdx(0); }, []);
  const closePalette = useCallback(() => { setIsOpen(false); setQuery(""); }, []);

  /* Keyboard shortcut: Cmd+K / Ctrl+K */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsOpen(prev => {
          if (prev) { setQuery(""); return false; }
          setQuery(""); setSelectedIdx(0); return true;
        });
      }
      if (e.key === "Escape" && isOpen) closePalette();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, closePalette]);

  /* Focus input when opened */
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 60);
  }, [isOpen]);

  /* Build filtered results */
  const q = query.toLowerCase().trim();
  const filteredPages = PAGES.filter(p =>
    p.label.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)
  );
  const filteredModes = CHAT_MODES.filter(m =>
    m.label.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q)
  );

  type ResultItem =
    | { kind: "page"; item: typeof PAGES[0] }
    | { kind: "mode"; item: typeof CHAT_MODES[0] };

  const results: ResultItem[] = [
    ...filteredPages.map(p => ({ kind: "page" as const, item: p })),
    ...filteredModes.map(m => ({ kind: "mode" as const, item: m })),
  ];

  /* Arrow key navigation */
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx(i => Math.min(i + 1, results.length - 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx(i => Math.max(i - 1, 0));
      }
      if (e.key === "Enter" && results[selectedIdx]) {
        e.preventDefault();
        handleSelect(results[selectedIdx]);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, results, selectedIdx]);

  const handleSelect = (result: ResultItem) => {
    if (result.kind === "page") {
      navigate(result.item.href);
    }
    closePalette();
  };

  let globalIdx = 0;

  return (
    <CommandPaletteContext.Provider value={{ open: openPalette, close: closePalette }}>
      {children}

      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998]"
              onClick={closePalette}
            />

            {/* Palette */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed top-[20vh] left-1/2 -translate-x-1/2 w-full max-w-xl z-[9999] px-4"
            >
              <div className="bg-[#0d0d14] border border-white/10 rounded-2xl shadow-[0_25px_80px_-10px_rgba(0,0,0,0.8),0_0_0_1px_rgba(139,92,246,0.1)] overflow-hidden">
                {/* Search input */}
                <div className="flex items-center gap-3 px-4 border-b border-white/5">
                  <Search className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={e => { setQuery(e.target.value); setSelectedIdx(0); }}
                    placeholder="Search pages, modes, actions…"
                    className="flex-1 bg-transparent py-4 text-sm text-white placeholder-gray-600 focus:outline-none"
                  />
                  <kbd className="hidden sm:flex items-center gap-1 text-[10px] text-gray-600 bg-white/5 border border-white/10 rounded px-1.5 py-0.5">
                    <span>esc</span>
                  </kbd>
                </div>

                {/* Results */}
                <div className="max-h-[340px] overflow-y-auto py-2">
                  {results.length === 0 ? (
                    <div className="py-10 text-center text-sm text-gray-600">No results for "{query}"</div>
                  ) : (
                    <>
                      {/* Pages section */}
                      {filteredPages.length > 0 && (
                        <div>
                          <div className="px-4 py-1.5 text-[10px] font-semibold text-gray-600 uppercase tracking-widest flex items-center gap-1.5">
                            <Hash className="w-3 h-3" /> Pages
                          </div>
                          {filteredPages.map(page => {
                            const Icon = page.icon;
                            const idx = globalIdx++;
                            const isSelected = idx === selectedIdx;
                            return (
                              <button
                                key={page.href}
                                data-no-animate
                                onClick={() => handleSelect({ kind: "page", item: page })}
                                onMouseEnter={() => setSelectedIdx(idx)}
                                className={`w-full text-left flex items-center gap-3 px-4 py-2.5 transition-colors ${isSelected ? "bg-primary/10" : "hover:bg-white/3"}`}
                              >
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isSelected ? "bg-primary/20 text-primary border border-primary/30" : "bg-white/5 text-gray-400"}`}>
                                  <Icon className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm text-white font-medium">
                                    <Highlight text={page.label} query={query} />
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    <Highlight text={page.desc} query={query} />
                                  </div>
                                </div>
                                {isSelected && <ArrowRight className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Chat modes section */}
                      {filteredModes.length > 0 && (
                        <div className="mt-1">
                          <div className="px-4 py-1.5 text-[10px] font-semibold text-gray-600 uppercase tracking-widest flex items-center gap-1.5">
                            <Command className="w-3 h-3" /> Chat Modes
                          </div>
                          {filteredModes.map(mode => {
                            const Icon = mode.icon;
                            const idx = globalIdx++;
                            const isSelected = idx === selectedIdx;
                            return (
                              <button
                                key={mode.label}
                                data-no-animate
                                onClick={() => { navigate("/chat"); closePalette(); }}
                                onMouseEnter={() => setSelectedIdx(idx)}
                                className={`w-full text-left flex items-center gap-3 px-4 py-2.5 transition-colors ${isSelected ? "bg-primary/10" : "hover:bg-white/3"}`}
                              >
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${isSelected ? "bg-primary/10 border border-primary/20" : "bg-white/5"}`}>
                                  <Icon className={`w-4 h-4 ${mode.color}`} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-sm text-white font-medium">
                                    <Highlight text={mode.label} query={query} />
                                  </div>
                                  <div className="text-xs text-gray-500 truncate">
                                    <Highlight text={mode.desc} query={query} />
                                  </div>
                                </div>
                                {isSelected && <ArrowRight className="w-3.5 h-3.5 text-primary flex-shrink-0" />}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Footer hint */}
                <div className="px-4 py-2 border-t border-white/5 flex items-center gap-4 text-[10px] text-gray-600">
                  <span className="flex items-center gap-1"><kbd className="bg-white/5 border border-white/10 rounded px-1">↑↓</kbd> navigate</span>
                  <span className="flex items-center gap-1"><kbd className="bg-white/5 border border-white/10 rounded px-1">↵</kbd> open</span>
                  <span className="flex items-center gap-1"><kbd className="bg-white/5 border border-white/10 rounded px-1">esc</kbd> close</span>
                  <span className="ml-auto flex items-center gap-1"><kbd className="bg-white/5 border border-white/10 rounded px-1">⌘K</kbd> toggle</span>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </CommandPaletteContext.Provider>
  );
}
