import React, { useState } from "react";
import { motion } from "framer-motion";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { 
  LayoutDashboard, 
  FileEdit, 
  List, 
  BarChart3, 
  LogOut, 
  Menu,
  ClipboardCheck,
  X,
  MapPin
} from "lucide-react";
import { NotificationBell } from "@/components/ui/notification-bell";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { ReactNode } from "react";

interface MainLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  headerGradient?: boolean;
}

export default function MainLayout({ 
  children, 
  title, 
  subtitle, 
  actions,
  headerGradient 
}: MainLayoutProps) {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const menuItems = [
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      href: "/home",
      show: true,
    },
    {
      label: "Report Issue",
      icon: FileEdit,
      href: "/report-issue",
      show: user?.role === "citizen",
    },
    {
      label: "My Reports",
      icon: List,
      href: "/my-reports",
      show: user?.role === "citizen",
    },
    {
      label: "Authority Dashboard",
      icon: BarChart3,
      href: "/authority-dashboard",
      show: user?.role === "authority",
    },
    {
      label: "Admin Panel",
      icon: ClipboardCheck,
      href: "/admin",
      show: user?.role === "admin",
    },
  ].filter((item) => item.show);

  const handleLogout = () => {
    logout();
    window.location.href = "/";
  };

  return (
    <div className="min-h-screen gradient-background">
      {/* Header */}
      <header className="w-full py-4 px-4 sm:px-6 lg:px-8 bg-white/5 backdrop-blur-sm border-b border-white/10">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <MapPin className="h-6 w-6 text-cyan-500" />
            <span className="text-xl font-semibold text-white">CivicFix</span>
          </Link>
          
          <div className="flex items-center space-x-4">
            {actions}
            <Button
              variant="outline"
              size="icon"
              onClick={handleLogout}
              className="bg-white/5 backdrop-blur-sm border-white/10 hover:bg-white/10 text-white"
            >
              <LogOut className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white">{title}</h1>
          {subtitle && (
            <p className="mt-2 text-lg text-gray-400">{subtitle}</p>
          )}
        </motion.div>
        
        {children}
      </div>
    </div>
  );
}
