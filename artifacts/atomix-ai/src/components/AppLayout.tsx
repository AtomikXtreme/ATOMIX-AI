import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { MessageSquare, Users, BrainCircuit, Database, Image as ImageIcon, LayoutDashboard, Settings, Search, LogOut, Command } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCommandPalette } from "@/components/CommandPalette";

const sidebarVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.055, delayChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 8, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
  },
};

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col relative overflow-hidden bg-black/40 shadow-[-10px_0_30px_-10px_rgba(0,0,0,0.5)] z-10 border-l border-white/5 rounded-l-2xl my-2 mr-2">
        {children}
      </main>
    </div>
  );
}

function Sidebar() {
  const [location] = useLocation();
  const { open } = useCommandPalette();

  const links = [
    { href: "/chat", icon: <MessageSquare size={18} />, label: "Chat" },
    { href: "/search", icon: <Search size={18} />, label: "Search" },
    { href: "/agents", icon: <Users size={18} />, label: "Agents" },
    { href: "/memory", icon: <BrainCircuit size={18} />, label: "Memory" },
    { href: "/knowledge", icon: <Database size={18} />, label: "Knowledge" },
    { href: "/images", icon: <ImageIcon size={18} />, label: "Images" },
    { href: "/dashboard", icon: <LayoutDashboard size={18} />, label: "Dashboard" },
  ];

  return (
    <div className="w-[280px] h-full flex flex-col bg-background border-r border-white/5 pt-6 pb-4">
      {/* Logo */}
      <motion.div
        className="px-6 mb-8 flex items-center gap-3"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-cyan-500 flex items-center justify-center shadow-[0_0_15px_rgba(139,92,246,0.3)]">
          <BrainCircuit className="w-5 h-5 text-white" />
        </div>
        <span className="font-bold tracking-widest text-lg bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">ATOMIX</span>
      </motion.div>

      {/* Nav links with stagger */}
      <motion.div
        className="flex-1 px-3 space-y-1 overflow-y-auto"
        variants={sidebarVariants}
        initial="hidden"
        animate="visible"
      >
        {links.map((link) => {
          const isActive = location === link.href || location.startsWith(link.href + "/");
          return (
            <motion.div key={link.href} variants={itemVariants}>
              <Link href={link.href} className="block">
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all relative group cursor-pointer",
                    isActive ? "text-white bg-white/10" : "text-gray-400 hover:text-white hover:bg-white/5"
                  )}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active"
                      className="absolute inset-0 bg-primary/20 rounded-xl border border-primary/30"
                      initial={false}
                      transition={{ type: "spring", stiffness: 300, damping: 30 }}
                    />
                  )}
                  <span className="relative z-10">{link.icon}</span>
                  <span className="relative z-10 font-medium">{link.label}</span>
                </div>
              </Link>
            </motion.div>
          );
        })}
      </motion.div>

      {/* Bottom links */}
      <motion.div
        className="px-3 mt-auto pt-4 border-t border-white/5 space-y-1"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        {/* ⌘K command palette trigger */}
        <button
          data-no-animate
          onClick={open}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/5 transition-all group"
        >
          <Command size={18} />
          <span className="font-medium flex-1 text-left">Command</span>
          <kbd className="text-[10px] flex items-center gap-0.5 bg-white/5 border border-white/10 rounded px-1.5 py-0.5 group-hover:border-white/20 transition-colors">
            ⌘K
          </kbd>
        </button>

        <Link href="/settings" className="block">
          <div className={cn(
            "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer",
            location === "/settings" ? "text-white bg-white/10" : "text-gray-400 hover:text-white hover:bg-white/5"
          )}>
            <Settings size={18} />
            <span className="font-medium">Settings</span>
          </div>
        </Link>
        <button data-no-animate className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-400 hover:text-destructive hover:bg-destructive/10 transition-all">
          <LogOut size={18} />
          <span className="font-medium">Log out</span>
        </button>
      </motion.div>
    </div>
  );
}
