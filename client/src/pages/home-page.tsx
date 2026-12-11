import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useQuery } from "@tanstack/react-query";
import { IssueCard } from "@/components/IssueCard";
import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import { 
  FileCheck, 
  CheckCircle, 
  Clock, 
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  PlusCircle,
  Bell,
  LogOut,
  X
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Issue } from "@shared/schema";

interface DashboardStats {
  totalReports: number;
  resolvedIssues: number;
  inProgressIssues: number;
  delayedIssues: number;
}

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 }
};

export default function HomePage() {
  const { user, logout } = useAuth();
  const [, setLocation] = useLocation();
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  const [showNotifications, setShowNotifications] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!user) {
      setLocation('/auth');
    }
  }, [user, setLocation]);

  // Get dashboard stats
  const { data: stats, isLoading: isStatsLoading, error: statsError } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
    enabled: !!user, // Only fetch if user is authenticated
    retry: 2
  });
  
  // Get issues with pagination and filtering
  const { data: issuesData, isLoading: isIssuesLoading, error: issuesError } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", currentPage, selectedCategory],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append('page', currentPage.toString());
      if (selectedCategory && selectedCategory !== 'all') {
        params.append('category', selectedCategory);
      }
      
      const response = await fetch(`/api/issues?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to fetch issues');
      }
      return response.json();
    },
    enabled: !!user, // Only fetch if user is authenticated
    retry: 2
  });

  const handleCategoryChange = (value: string) => {
    setSelectedCategory(value === 'all' ? undefined : value);
    setCurrentPage(1);
  };
  
  const totalPages = issuesData?.total 
    ? Math.ceil(issuesData.total / 10)
    : 0;

  // Show loading state while checking authentication
  if (!user) {
    return (
      <div className="min-h-screen p-6 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <div className="flex justify-center items-center h-full">
          <Skeleton className="h-12 w-12 rounded-full bg-white/10" />
        </div>
      </div>
    );
  }

  // Show error states
  if (statsError || issuesError) {
    return (
      <div className="min-h-screen p-6 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
        <div className="flex flex-col items-center justify-center h-full text-white">
          <AlertTriangle className="w-12 h-12 text-red-400 mb-4" />
          <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
          <p className="text-gray-300 mb-4">Unable to load your dashboard data</p>
          <Button 
            onClick={() => window.location.reload()} 
            className="bg-cyan-500 hover:bg-cyan-600"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header Section with Notifications and Logout */}
      <div className="flex justify-between items-center mb-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-left"
        >
          <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {user?.username}!</h1>
          <p className="text-gray-300 text-lg">Track and manage your reported issues</p>
        </motion.div>
        <div className="flex items-center gap-4">
          <div className="relative">
            <Button 
              variant="ghost" 
              className="text-white hover:bg-white/10"
              onClick={() => setShowNotifications(!showNotifications)}
            >
              <Bell className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
            </Button>
            
            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.2 }}
                  className="absolute right-0 mt-2 w-80 rounded-lg bg-white/10 backdrop-blur-lg border border-white/10 shadow-xl z-50"
                >
                  <div className="p-4">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-lg font-semibold text-white">Notifications</h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-gray-400 hover:text-white"
                        onClick={() => setShowNotifications(false)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {/* Example notifications - replace with actual notifications */}
                      <div className="p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                        <p className="text-sm text-white">Your issue "Pothole" has been updated to "In Progress"</p>
                        <span className="text-xs text-gray-400">2 hours ago</span>
                      </div>
                      <div className="p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
                        <p className="text-sm text-white">New comment on your reported issue</p>
                        <span className="text-xs text-gray-400">5 hours ago</span>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      className="w-full mt-4 text-cyan-400 hover:text-cyan-300 hover:bg-white/5"
                    >
                      View All Notifications
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          <Button variant="ghost" onClick={logout} className="text-white hover:bg-white/10">
            <LogOut className="w-5 h-5 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {isStatsLoading ? (
          Array(4).fill(0).map((_, i) => (
            <Card key={i} className="p-6 bg-white/5 backdrop-blur-sm border border-white/10">
              <Skeleton className="h-4 w-3/4 mb-4 bg-white/10" />
              <Skeleton className="h-8 w-1/2 bg-white/10" />
            </Card>
          ))
        ) : (
          <>
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="p-6 bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all">
                <div className="flex items-center gap-4">
                  <FileCheck className="w-8 h-8 text-cyan-400" />
                  <div>
                    <h3 className="text-gray-300 text-sm mb-1">Total Issues</h3>
                    <p className="text-2xl font-bold text-white">{stats?.totalReports || 0}</p>
                  </div>
                </div>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="p-6 bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all">
                <div className="flex items-center gap-4">
                  <CheckCircle className="w-8 h-8 text-green-400" />
                  <div>
                    <h3 className="text-gray-300 text-sm mb-1">Resolved</h3>
                    <p className="text-2xl font-bold text-white">{stats?.resolvedIssues || 0}</p>
                  </div>
                </div>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="p-6 bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all">
                <div className="flex items-center gap-4">
                  <Clock className="w-8 h-8 text-yellow-400" />
                  <div>
                    <h3 className="text-gray-300 text-sm mb-1">In Progress</h3>
                    <p className="text-2xl font-bold text-white">{stats?.inProgressIssues || 0}</p>
                  </div>
                </div>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 }}
            >
              <Card className="p-6 bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all">
                <div className="flex items-center gap-4">
                  <AlertTriangle className="w-8 h-8 text-red-400" />
                  <div>
                    <h3 className="text-gray-300 text-sm mb-1">Delayed</h3>
                    <p className="text-2xl font-bold text-white">{stats?.delayedIssues || 0}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </div>

      {/* Actions Section */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
        <div className="flex gap-4 w-full md:w-auto">
          <Select onValueChange={handleCategoryChange} defaultValue="all">
            <SelectTrigger className="w-full md:w-48 bg-white/5 border-white/10 text-white">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all" className="text-gray-200">All Issues</SelectItem>
              <SelectItem value="reported" className="text-gray-200">Reported</SelectItem>
              <SelectItem value="in-progress" className="text-gray-200">In Progress</SelectItem>
              <SelectItem value="resolved" className="text-gray-200">Resolved</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Link href="/report-issue">
          <Button className="w-full md:w-auto bg-cyan-500 hover:bg-cyan-600 text-white">
            <PlusCircle className="w-5 h-5 mr-2" />
            Report New Issue
          </Button>
        </Link>
      </div>

      {/* Recent Issues List */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-lg p-6"
      >
        <h2 className="text-xl font-semibold mb-6 text-white">Recent Issues</h2>
        {isIssuesLoading ? (
          Array(3).fill(0).map((_, i) => (
            <div key={i} className="border-b border-white/10 py-3">
              <Skeleton className="h-4 w-3/4 mb-2 bg-white/10" />
              <Skeleton className="h-3 w-1/2 bg-white/10" />
            </div>
          ))
        ) : issuesData?.issues && issuesData.issues.length > 0 ? (
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {issuesData.issues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} />
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-white mb-1">No Issues Found</h3>
            <p className="text-gray-300 mb-4">You haven't reported any issues yet.</p>
            <Link href="/report-issue">
              <Button className="bg-cyan-500 hover:bg-cyan-600 text-white">
                <PlusCircle className="w-5 h-5 mr-2" />
                Report Your First Issue
              </Button>
            </Link>
          </div>
        )}
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-6">
            <Button
              variant="outline"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-white">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              variant="outline"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="bg-white/5 border-white/10 text-white hover:bg-white/10"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
