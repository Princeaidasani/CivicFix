import React, { useState } from "react";
import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Issue } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import { Link } from "wouter";

export function AuthorityNotificationDropdown() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  // Get new reported issues for authorities
  const { data: newIssues } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", { status: "reported" }],
    enabled: !!user && (user.role === 'authority' || user.role === 'admin'),
  });

  // Get delayed issues
  const { data: delayedIssues } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", { status: "delayed" }],
    enabled: !!user && (user.role === 'authority' || user.role === 'admin'),
  });

  // Combine for a total count - authorities need to know both new reports and delayed issues
  const totalCount = (newIssues?.total || 0) + (delayedIssues?.total || 0);

  // Format relative time for display
  const formatTimeAgo = (dateString: string | Date) => {
    const date = typeof dateString === 'string' ? new Date(dateString) : dateString;
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMinutes = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffMinutes < 60) {
      return `${diffMinutes} min ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hr ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    } else {
      return format(date, 'MMM d, yyyy');
    }
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button className="relative bg-white p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
          <span className="sr-only">View authority notifications</span>
          <Bell className="h-6 w-6" />
          {totalCount > 0 && (
            <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
              {totalCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <div className="px-4 py-3 text-sm font-medium border-b border-gray-200">
          Authority Notifications
        </div>
        {totalCount === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-gray-500">
            No issues requiring attention
          </div>
        ) : (
          <div className="max-h-[400px] overflow-y-auto">
            {/* New Issues */}
            {newIssues && newIssues.issues.length > 0 && (
              <>
                <div className="px-4 py-2 text-xs font-semibold text-gray-500 bg-gray-50">
                  New Reports
                </div>
                {newIssues.issues.map((issue) => (
                  <Link href={`/issue/${issue.id}`} key={`new-${issue.id}`}>
                    <DropdownMenuItem 
                      className="py-3 px-4 cursor-pointer border-b border-gray-100 last:border-0"
                      onClick={() => setIsOpen(false)}
                    >
                      <div className="w-full">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900 truncate mr-2">
                            {issue.title}
                          </span>
                          <Badge 
                            className="bg-blue-500 text-white"
                            variant="outline"
                          >
                            New
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-500 mb-1 truncate">
                          {issue.category.replace('_', ' ')} at {issue.address}
                        </p>
                        <p className="text-xs text-gray-400">
                          {formatTimeAgo(issue.createdAt)}
                        </p>
                      </div>
                    </DropdownMenuItem>
                  </Link>
                ))}
              </>
            )}
            
            {/* Delayed Issues */}
            {delayedIssues && delayedIssues.issues.length > 0 && (
              <>
                <div className="px-4 py-2 text-xs font-semibold text-gray-500 bg-gray-50">
                  Delayed Issues
                </div>
                {delayedIssues.issues.map((issue) => (
                  <Link href={`/issue/${issue.id}`} key={`delayed-${issue.id}`}>
                    <DropdownMenuItem 
                      className="py-3 px-4 cursor-pointer border-b border-gray-100 last:border-0"
                      onClick={() => setIsOpen(false)}
                    >
                      <div className="w-full">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900 truncate mr-2">
                            {issue.title}
                          </span>
                          <Badge 
                            className="bg-red-500 text-white"
                            variant="destructive"
                          >
                            Delayed
                          </Badge>
                        </div>
                        <p className="text-xs text-gray-500 mb-1 truncate">
                          {issue.category.replace('_', ' ')} at {issue.address}
                        </p>
                        <p className="text-xs text-gray-400">
                          {formatTimeAgo(issue.updatedAt)}
                        </p>
                      </div>
                    </DropdownMenuItem>
                  </Link>
                ))}
              </>
            )}
            
            <div className="p-3 border-t border-gray-100">
              <Link href="/authority-dashboard">
                <span 
                  className="block text-center text-sm text-primary-600 font-medium hover:text-primary-700 cursor-pointer"
                  onClick={() => setIsOpen(false)}
                >
                  View Authority Dashboard
                </span>
              </Link>
            </div>
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}