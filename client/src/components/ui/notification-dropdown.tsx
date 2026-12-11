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
import { TimelineEvent } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import { Link } from "wouter";

export function NotificationDropdown() {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  // Get recent timeline events for user's issues
  const { data: notifications } = useQuery<TimelineEvent[]>({
    queryKey: ['/api/notifications'],
    enabled: !!user && user.role === 'citizen',
  });

  // Filter to show only notifications from the last 7 days
  const recentNotifications = notifications?.filter(notification => {
    const notificationDate = new Date(notification.createdAt);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    return notificationDate > sevenDaysAgo;
  });

  const unreadCount = recentNotifications?.length || 0;

  // Format status for display
  const formatStatus = (status: string) => {
    return status.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button className="relative bg-white p-1 rounded-full text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
          <span className="sr-only">View notifications</span>
          <Bell className="h-6 w-6" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-red-100 transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full">
              {unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <div className="px-4 py-3 text-sm font-medium border-b border-gray-200">
          Notifications
        </div>
        {unreadCount === 0 ? (
          <div className="px-4 py-6 text-center text-sm text-gray-500">
            No new notifications
          </div>
        ) : (
          <div className="max-h-[400px] overflow-y-auto">
            {recentNotifications?.map((notification) => (
              <Link href={`/issue/${notification.issueId}`} key={notification.id}>
                <DropdownMenuItem 
                  className="py-3 px-4 cursor-pointer border-b border-gray-100 last:border-0"
                  onClick={() => setIsOpen(false)}
                >
                  <div>
                    <div className="flex items-center mb-1">
                      <span className="font-medium text-gray-900">
                        Issue #{notification.issueId}
                      </span>
                      <Badge 
                        className={`ml-2 ${
                          notification.status === 'resolved' ? 'bg-green-500' : 
                          notification.status === 'delayed' ? 'bg-red-500' : 
                          'bg-gray-500'
                        }`} 
                        variant={notification.status === 'delayed' ? 'destructive' : 'outline'}
                      >
                        {formatStatus(notification.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-gray-500 mb-1">
                      {notification.note || `Status updated to ${formatStatus(notification.status)}`}
                    </p>
                    <p className="text-xs text-gray-400">
                      {format(new Date(notification.createdAt), 'MMM d, yyyy \'at\' h:mm a')}
                    </p>
                  </div>
                </DropdownMenuItem>
              </Link>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}