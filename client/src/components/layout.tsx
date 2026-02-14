import React from 'react';
import { Link, useLocation } from 'wouter';
import { 
  LayoutDashboard, 
  Settings, 
  Bot, 
  Hammer, 
  Menu,
  X,
  Brain
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

const NavLink = ({ href, icon: Icon, children, onClick }: { href: string; icon: any; children: React.ReactNode, onClick?: () => void }) => {
  const [location] = useLocation();
  const isActive = location === href;

  return (
    <Link 
      href={href} 
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group relative overflow-hidden",
        isActive 
          ? "bg-primary/10 text-primary font-medium" 
          : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
      )}
      onClick={onClick}
    >
      {isActive && (
        <motion.div
          layoutId="activeNav"
          className="absolute left-0 w-1 h-full bg-primary rounded-r-full"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}
      <Icon className={cn("w-5 h-5", isActive ? "text-primary" : "group-hover:text-foreground")} />
      <span>{children}</span>
    </Link>
  );
};

const Sidebar = ({ isOpen, setIsOpen }: SidebarProps) => {
  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar Container */}
      <aside 
        className={cn(
          "fixed top-0 left-0 h-full w-64 bg-card border-r border-border z-50 transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="h-full flex flex-col">
          <div className="p-6 border-b border-border/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg shadow-primary/20">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl tracking-tight">Maker</h1>
                <p className="text-xs text-muted-foreground font-mono">AI Engineer</p>
              </div>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            <NavLink href="/" icon={LayoutDashboard} onClick={() => setIsOpen(false)}>Dashboard</NavLink>
            <NavLink href="/agents" icon={Bot} onClick={() => setIsOpen(false)}>My Agents</NavLink>
            <NavLink href="/workforce" icon={Hammer} onClick={() => setIsOpen(false)}>Workforce</NavLink>
            <NavLink href="/auditor" icon={Bot} onClick={() => setIsOpen(false)}>Agent Auditor</NavLink>
            <NavLink href="/knowledge" icon={Brain} onClick={() => setIsOpen(false)}>Knowledge</NavLink>
            <NavLink href="/settings" icon={Settings} onClick={() => setIsOpen(false)}>Settings</NavLink>
          </nav>

          <div className="p-4 border-t border-border/50">
            <div className="bg-secondary/30 rounded-lg p-4 border border-border/50">
              <p className="text-xs text-muted-foreground mb-2">System Status</p>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                <span className="text-sm font-medium text-green-500">Operational</span>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};

export const Layout = ({ children }: { children: React.ReactNode }) => {
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-hidden">
      <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        <header className="h-16 border-b border-border/50 flex items-center justify-between px-6 bg-background/50 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold">Maker</span>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-secondary rounded-lg transition-colors"
          >
            {isSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 relative">
          <div className="max-w-6xl mx-auto space-y-8 pb-20">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};
