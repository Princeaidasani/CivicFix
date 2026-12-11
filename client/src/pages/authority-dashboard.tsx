import { useQuery, useMutation } from "@tanstack/react-query";
import MainLayout from "../components/layouts/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { useAuth } from "../hooks/use-auth";
import { Redirect } from "wouter";
import { Loader2, Clock, Check, AlertTriangle, Clock5, Bell, Calendar } from "lucide-react";
import { Issue, Team } from "@shared/schema";
import { IssueCard } from "../components/IssueCard";
import { Button } from "../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { useState, useEffect } from "react";
import { apiRequest, queryClient } from "../lib/queryClient";
import { useToast } from "../hooks/use-toast";
import { Badge } from "../components/ui/badge";
import { Calendar as CalendarComponent } from "../components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { format } from "date-fns";
import { Input } from "../components/ui/input";
import { CalendarIcon } from "lucide-react";
import { cn } from "../lib/utils";
import { useLocation } from "wouter";




// Type for notifications data
type Notification = {
  id: number;
  issueId: number;
  status: string;
  message: string;
  createdAt: string;
  isRead: boolean;
};

export default function AuthorityDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedIssueId, setSelectedIssueId] = useState<number | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("new");
  const [estimatedCompletionDate, setEstimatedCompletionDate] = useState<Date | undefined>(undefined);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

const [location, navigate] = useLocation();
  
  // Redirect non-authority users
  if (user && user.role !== 'authority' && user.role !== 'admin') {
    return <Redirect to="/" />;
  }
  
  // Get issues based on status
  const { data: newIssues, isLoading: isNewLoading } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", { status: "reported" }],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  const { data: assignedIssues, isLoading: isAssignedLoading } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", { status: "assigned" }],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  const { data: inProgressIssues, isLoading: isInProgressLoading } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", { status: "in_progress" }],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  const { data: completedIssues, isLoading: isCompletedLoading } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", { status: "resolved" }],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  const { data: delayedIssues, isLoading: isDelayedLoading } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/issues", { status: "delayed" }],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  // Get available teams
  const { data: teams } = useQuery<Team[]>({
    queryKey: ['/api/teams'],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  // Get notifications
  const { data: notifications } = useQuery<Notification[]>({
    queryKey: ['/api/notifications'],
    enabled: user?.role === 'authority' || user?.role === 'admin',
    refetchInterval: 30000, // Refetch every 30 seconds
  });
  
  // Count unread notifications
  useEffect(() => {
    if (notifications) {
      const count = notifications.filter(n => !n.isRead).length;
      setUnreadCount(count);
    }
  }, [notifications]);
  
  // Status update mutation
  const updateStatusMutation = useMutation<void, Error, void>({
    mutationFn: async () => {
      if (!selectedIssueId || !selectedStatus) return;
      
      return apiRequest("POST", `/api/issues/${selectedIssueId}/status`, { 
        status: selectedStatus,
        note: statusNote,
        estimatedCompletionDate: estimatedCompletionDate ? estimatedCompletionDate.toISOString() : undefined
      });
    },
    onSuccess: () => {
      if (selectedIssueId) {
        queryClient.invalidateQueries({ queryKey: [`/api/issues/${selectedIssueId}`] });
        queryClient.invalidateQueries({ queryKey: [`/api/issues/${selectedIssueId}/timeline`] });
        queryClient.invalidateQueries({ queryKey: ["/api/issues", { status: "assigned" }] });
        queryClient.invalidateQueries({ queryKey: ["/api/issues", { status: "in_progress" }] });
        queryClient.invalidateQueries({ queryKey: ["/api/issues", { status: "resolved" }] });
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
        setStatusDialogOpen(false);
        setSelectedIssueId(null);
        setSelectedStatus("");
        setStatusNote("");
        toast({
          title: "Status updated",
          description: "The issue status has been successfully updated."
        });
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  // Fix for isLoading property not existing on useMutation result
  const isUpdating = updateStatusMutation.status === 'pending';
  
  // Function to handle status update
  const handleUpdateStatus = (issueId: number) => {
    // Set a default deadline of 7 days from today
    const defaultCompletionDate = new Date();
    defaultCompletionDate.setDate(defaultCompletionDate.getDate() + 7);
    
    setSelectedIssueId(issueId);
    setSelectedStatus("");
    setStatusNote("");
    setEstimatedCompletionDate(defaultCompletionDate);
    setStatusDialogOpen(true);
  };
  
  // Function to confirm status update
  const confirmUpdateStatus = () => {
    if (!selectedStatus) {
      toast({
        title: "Selection required",
        description: "Please select a status.",
        variant: "destructive"
      });
      return;
    }
    
    updateStatusMutation.mutate();
  };
  
  // Loading indicator based on active tab
  const isLoading = 
    (activeTab === "new" && isNewLoading) ||
    (activeTab === "assigned" && isAssignedLoading) ||
    (activeTab === "in_progress" && isInProgressLoading) ||
    (activeTab === "completed" && isCompletedLoading) ||
    (activeTab === "delayed" && isDelayedLoading);
  
  // Get issues based on active tab with proper filtering
  const getActiveIssues = () => {
    switch (activeTab) {
      case "new": 
        return newIssues?.issues?.filter(issue => issue.status === "reported") || [];
      case "assigned": 
        return assignedIssues?.issues?.filter(issue => issue.status === "assigned") || [];
      case "in_progress": 
        return inProgressIssues?.issues?.filter(issue => issue.status === "in_progress") || [];
      case "completed": 
        return completedIssues?.issues?.filter(issue => issue.status === "resolved") || [];
      case "delayed": 
        return delayedIssues?.issues?.filter(issue => issue.status === "delayed") || [];
      default: 
        return [];
    }
  };
  
  // Get count of issues based on active tab with proper filtering
  const getIssueCount = () => {
    switch (activeTab) {
      case "new": 
        return newIssues?.issues?.filter(issue => issue.status === "reported")?.length || 0;
      case "assigned": 
        return assignedIssues?.issues?.filter(issue => issue.status === "assigned")?.length || 0;
      case "in_progress": 
        return inProgressIssues?.issues?.filter(issue => issue.status === "in_progress")?.length || 0;
      case "completed": 
        return completedIssues?.issues?.filter(issue => issue.status === "resolved")?.length || 0;
      case "delayed": 
        return delayedIssues?.issues?.filter(issue => issue.status === "delayed")?.length || 0;
      default: 
        return 0;
    }
  };
  
  // Mark notification as read mutation
  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId: number) => {
      return apiRequest("POST", `/api/notifications/${notificationId}/read`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
    }
  });

  // Handle marking notification as read
  const handleMarkAsRead = (notificationId: number) => {
    markAsReadMutation.mutate(notificationId);
  };

  return (
      <MainLayout
        title="Authority Dashboard"
        subtitle="Manage and respond to citizen reported issues"
        actions={<div className="relative flex items-center space-x-2">
          <Button onClick={() => navigate("/analytics")} className="bg-white/5 border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
            Analytics
          </Button>
          <Popover open={notificationsOpen} onOpenChange={setNotificationsOpen}>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon" className="relative bg-white/5 backdrop-blur-sm border-white/10 hover:bg-white/10">
                <Bell className="h-5 w-5 text-white/80" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 flex items-center justify-center rounded-full">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80 p-0 max-h-96 overflow-y-auto bg-white/5 backdrop-blur-sm border-white/10">
              <div className="p-4 border-b border-white/10">
                <h4 className="font-medium text-sm text-white/90">Notifications</h4>
                {unreadCount > 0 && (
                  <p className="text-xs text-white/60 mt-1">
                    You have {unreadCount} unread notification{unreadCount !== 1 ? 's' : ''}
                  </p>
                )}
              </div>

              <div className="divide-y">
                {notifications && notifications.length > 0 ? (
                  notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 ${!notification.isRead ? 'bg-primary-50' : ''}`}
                    >
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={!notification.isRead ? "default" : "outline"} className="text-xs">
                              {notification.status}
                            </Badge>
                            <span className="text-xs text-gray-500">
                              {new Date(notification.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="text-sm mt-1">{notification.message}</p>
                        </div>
                        {!notification.isRead && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleMarkAsRead(notification.id)}
                          >
                            Mark read
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-4 text-center">
                    <p className="text-sm text-gray-500">No notifications</p>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>
        </div>}
>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="new">New ({newIssues?.total || 0})</TabsTrigger>
          <TabsTrigger value="assigned">Assigned ({assignedIssues?.total || 0})</TabsTrigger>
          <TabsTrigger value="in_progress">In Progress ({inProgressIssues?.total || 0})</TabsTrigger>
          <TabsTrigger value="completed">Resolved ({completedIssues?.total || 0})</TabsTrigger>
          <TabsTrigger value="delayed">Delayed ({delayedIssues?.total || 0})</TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin h-6 w-6 text-white" />
            </div>
          ) : (
            getActiveIssues().length > 0 ? (
              getActiveIssues().map((issue) => (
                <div key={issue.id} className="relative">
                  <IssueCard issue={issue} />
                  <Button
                    size="sm"
                    variant="outline"
                    className="absolute top-2 right-2"
                    onClick={() => handleUpdateStatus(issue.id)}
                  >
                    Update Status
                  </Button>
                </div>
              ))
            ) : (
              <p className="text-center text-white/70 py-10">No issues found.</p>
            )
          )}
        </TabsContent>
      </Tabs>

      <Dialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Issue Status</DialogTitle>
            <DialogDescription>
              Update the status and add a note for the selected issue.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <Label htmlFor="status">Status</Label>
            <Select
              value={selectedStatus}
              onValueChange={setSelectedStatus}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="assigned">Assigned</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="delayed">Delayed</SelectItem>
              </SelectContent>
            </Select>

            <Label htmlFor="note">Note</Label>
            <Textarea
              id="note"
              value={statusNote}
              onChange={(e) => setStatusNote(e.target.value)}
              placeholder="Add a note (optional)"
              rows={3}
            />

            <Label htmlFor="estimatedCompletionDate">Estimated Completion Date</Label>
            <Input
              type="date"
              id="estimatedCompletionDate"
              value={estimatedCompletionDate ? estimatedCompletionDate.toISOString().split('T')[0] : ''}
              onChange={(e) => setEstimatedCompletionDate(new Date(e.target.value))}
            />
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={confirmUpdateStatus} disabled={isUpdating}>
              {isUpdating ? 'Updating...' : 'Update'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
