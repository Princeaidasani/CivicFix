import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute } from "wouter";
import MainLayout from "@/components/layouts/MainLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IssueStatusBadge } from "@/components/IssueStatusBadge";
import { IssueTimeline } from "@/components/IssueTimeline";
import { useAuth } from "@/hooks/use-auth";
import { MapPin, Calendar, Loader2, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { Issue, TimelineEvent, Team, IssueAssignment } from "@shared/schema";
import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function IssueDetailPage() {
  const [, params] = useRoute('/issue/:id');
  const issueId = params?.id ? parseInt(params.id) : 0;
  const { user } = useAuth();
  const { toast } = useToast();
  const [statusNote, setStatusNote] = useState("");
  const [delayReason, setDelayReason] = useState("");
  const [estimatedCompletionDate, setEstimatedCompletionDate] = useState<string>("");
  const [updateStatusOpen, setUpdateStatusOpen] = useState(false);
  const [markDelayedOpen, setMarkDelayedOpen] = useState(false);
  const [updateCompletionDateOpen, setUpdateCompletionDateOpen] = useState(false);
  const [newCompletionDate, setNewCompletionDate] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState("");
  
  // Get issue details
  const { data: issue, isLoading: isIssueLoading } = useQuery<Issue>({
    queryKey: [`/api/issues/${issueId}`],
    enabled: !!issueId,
  });
  
  // Get issue timeline
  const { data: timeline, isLoading: isTimelineLoading } = useQuery<TimelineEvent[]>({
    queryKey: [`/api/issues/${issueId}/timeline`],
    enabled: !!issueId,
  });
  
  // Get teams (for authorities)
  const { data: teams } = useQuery<Team[]>({
    queryKey: ['/api/teams'],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  // Get issue assignment
  const { data: assignment } = useQuery<IssueAssignment>({
    queryKey: [`/api/issues/${issueId}/assignment`],
    enabled: !!issueId && (user?.role === 'authority' || user?.role === 'admin'),
  });
  
  // Status update mutation
  const updateStatusMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStatus) return null;
      
      return apiRequest("POST", `/api/issues/${issueId}/status`, { 
        status: selectedStatus,
        note: statusNote,
        estimatedCompletionDate: estimatedCompletionDate || undefined
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}/timeline`] });
      setUpdateStatusOpen(false);
      setStatusNote("");
      setSelectedStatus("");
      toast({
        title: "Status updated",
        description: "The issue status has been successfully updated."
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message
      });
    }
  });
  
  // Team assignment mutation removed as teams are not implemented yet
  
  // Mark as complete mutation
  const markCompleteMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/issues/${issueId}/complete`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}/timeline`] });
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}/assignment`] });
      toast({
        title: "Issue completed",
        description: "The issue has been marked as resolved.",
        duration: 3000
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message,
        duration: 5000
      });
    }
  });
  
  // Mark as delayed mutation
  const markDelayedMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/issues/${issueId}/delay`, {
        reason: delayReason
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}/timeline`] });
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}/assignment`] });
      setMarkDelayedOpen(false);
      setDelayReason("");
      toast({
        title: "Issue delayed",
        description: "The issue has been marked as delayed with a reason."
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message
      });
    }
  });
  
  // Update completion date mutation
  const updateCompletionDateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest("POST", `/api/issues/${issueId}/update-completion-date`, {
        estimatedCompletionDate: newCompletionDate,
        note: "Updated estimated completion date"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/issues/${issueId}/timeline`] });
      setUpdateCompletionDateOpen(false);
      setNewCompletionDate("");
      toast({
        title: "Completion date updated",
        description: `Estimated completion date set to ${format(new Date(newCompletionDate), 'MMMM d, yyyy')}.`
      });
    },
    onError: (error) => {
      toast({
        title: "Update failed",
        description: error.message
      });
    }
  });
  
  // Function to get category label
  const getCategoryLabel = (category?: string): string => {
    if (!category) return "";
    
    const categories: Record<string, string> = {
      pothole: "Pothole",
      streetlight: "Streetlight",
      graffiti: "Graffiti",
      dead_animal: "Dead Animal",
      garbage: "Overflowing Garbage Bin"
    };
    
    return categories[category] || category;
  };
  
  // Handle status update
  const handleStatusUpdate = () => {
    if (!selectedStatus) {
      toast({
        title: "Status required",
        description: "Please select a status."
      });
      return;
    }
    
    updateStatusMutation.mutate();
  };
  
  // Team assignment removed as teams are not implemented yet
  
  // Handle mark as delayed
  const handleMarkDelayed = () => {
    if (!delayReason) {
      toast({
        title: "Reason required",
        description: "Please provide a reason for the delay.",
        variant: "destructive"
      });
      return;
    }
    
    markDelayedMutation.mutate();
  };
  
  if (isIssueLoading || isTimelineLoading) {
    return (
      <MainLayout title="Issue Details" subtitle="Loading...">
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-12 w-12 animate-spin text-primary-500" />
        </div>
      </MainLayout>
    );
  }
  
  if (!issue) {
    return (
      <MainLayout title="Issue Not Found" subtitle="The requested issue could not be found">
        <Card className="max-w-lg mx-auto">
          <CardContent className="pt-6 flex flex-col items-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
            <h2 className="text-xl font-semibold mb-2">Issue Not Found</h2>
            <p className="text-gray-600 mb-4 text-center">
              The issue you're looking for doesn't exist or you don't have permission to view it.
            </p>
            <Button onClick={() => window.history.back()}>Go Back</Button>
          </CardContent>
        </Card>
      </MainLayout>
    );
  }
  
  return (
    <MainLayout 
      title={issue.title || getCategoryLabel(issue.category)} 
      subtitle={`Issue #${issue.id} · ${getCategoryLabel(issue.category)}`}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Main issue details */}
        <div className="md:col-span-2">
          <Card className="shadow bg-white/5 backdrop-blur-sm border border-white/10">
            <CardContent className="pt-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center">
                  <div className={`
                    status-indicator 
                    ${issue.status === 'reported' ? 'bg-blue-500' : ''}
                    ${issue.status === 'reviewed' ? 'bg-blue-500' : ''}
                    ${issue.status === 'assigned' ? 'bg-blue-500' : ''}
                    ${issue.status === 'in_progress' ? 'bg-yellow-500' : ''}
                    ${issue.status === 'resolved' ? 'bg-green-500' : ''}
                    ${issue.status === 'delayed' ? 'bg-red-500' : ''}
                  `}></div>
                  <h3 className="text-lg font-semibold text-white">
                    {issue.title || getCategoryLabel(issue.category)}
                  </h3>
                </div>
                <IssueStatusBadge status={issue.status} />
              </div>
              
              {issue.photoUrl && (
                <div className="mb-6">
                  <img 
                    src={issue.photoUrl} 
                    alt={`Photo of ${issue.title || getCategoryLabel(issue.category)}`}
                    className="w-full h-48 sm:h-64 object-cover rounded-md"
                  />
                </div>
              )}
              
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-300 mb-2">Description</h4>
                <p className="text-sm text-gray-100">{issue.description}</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Address</h4>
                  <p className="text-sm text-gray-100 flex items-center">
                    <MapPin className="h-4 w-4 mr-1 text-gray-400" />
                    {issue.address}
                  </p>
                </div>
                
                <div>
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Reported On</h4>
                  <p className="text-sm text-gray-100 flex items-center">
                    <Calendar className="h-4 w-4 mr-1 text-gray-400" />
                    {format(new Date(issue.createdAt), 'MMM d, yyyy \'at\' h:mm a')}
                  </p>
                </div>
                
                {issue.estimatedCompletionDate && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-300 mb-2">Estimated Completion</h4>
                    <p className="text-sm text-gray-100 flex items-center">
                      <Calendar className="h-4 w-4 mr-1 text-green-500" />
                      {format(new Date(issue.estimatedCompletionDate), 'MMMM d, yyyy')}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Actions for authorities */}
          {(user?.role === 'authority' || user?.role === 'admin') && (
            <Card className="shadow mt-6 bg-white/5 backdrop-blur-sm border border-white/10">
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold mb-4 text-white">Issue Management</h3>
                
                <div className="space-y-4">
                  {/* Update Status Dialog */}
                  <Dialog open={updateStatusOpen} onOpenChange={setUpdateStatusOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="mr-2 bg-white/10 text-white hover:bg-white/20 border-white/10">Update Status</Button>
                    </DialogTrigger>
                    <DialogContent className="bg-gray-900 text-white border border-white/10">
                      <DialogHeader>
                        <DialogTitle className="text-white">Update Issue Status</DialogTitle>
                        <DialogDescription className="text-gray-300">
                          Change the current status of this issue.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="status" className="text-gray-300">New Status</Label>
                          <Select onValueChange={(value) => setSelectedStatus(value)}>
                            <SelectTrigger className="bg-white/10 text-white border-white/10">
                              <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent className="bg-gray-900 text-white border border-white/10">
                              <SelectItem value="reviewed" className="text-white hover:bg-white/10">Reviewed</SelectItem>
                              <SelectItem value="in_progress" className="text-white hover:bg-white/10">In Progress</SelectItem>
                              <SelectItem value="resolved" className="text-white hover:bg-white/10">Resolved</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="note" className="text-gray-300">Status Note</Label>
                          <Textarea
                            id="note"
                            placeholder="Add details about this status change"
                            value={statusNote}
                            onChange={(e) => setStatusNote(e.target.value)}
                            className="bg-white/10 text-white border-white/10 placeholder:text-gray-400"
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="estimatedCompletionDate" className="text-gray-300">Estimated Completion Date</Label>
                          <input
                            type="date"
                            id="estimatedCompletionDate"
                            className="flex h-10 w-full rounded-md border border-white/10 bg-white/10 px-3 py-2 text-sm text-white ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={estimatedCompletionDate}
                            onChange={(e) => setEstimatedCompletionDate(e.target.value)}
                          />
                        </div>
                      </div>
                      
                      <DialogFooter>
                        <Button 
                          variant="outline" 
                          onClick={() => setUpdateStatusOpen(false)}
                          className="bg-white/10 text-white hover:bg-white/20 border-white/10"
                        >
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleStatusUpdate}
                          disabled={updateStatusMutation.isPending || !selectedStatus}
                          className="bg-cyan-500 hover:bg-cyan-600 text-white"
                        >
                          {updateStatusMutation.isPending ? "Updating..." : "Update Status"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  
                  {/* Update Completion Date Dialog */}
                  <Dialog open={updateCompletionDateOpen} onOpenChange={setUpdateCompletionDateOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        className="mr-2 bg-white/10 text-white hover:bg-white/20 border-white/10"
                        disabled={issue.status === 'resolved'}
                      >
                        Update Completion Date
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-gray-900 text-white border border-white/10">
                      <DialogHeader>
                        <DialogTitle className="text-white">Update Estimated Completion Date</DialogTitle>
                        <DialogDescription className="text-gray-300">
                          Change the estimated completion date for this issue.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="newCompletionDate" className="text-gray-300">New Completion Date</Label>
                          <input
                            type="date"
                            id="newCompletionDate"
                            className="flex h-10 w-full rounded-md border border-white/10 bg-white/10 px-3 py-2 text-sm text-white ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            value={newCompletionDate}
                            onChange={(e) => setNewCompletionDate(e.target.value)}
                            min={new Date().toISOString().split('T')[0]}
                          />
                        </div>
                      </div>
                      
                      <DialogFooter>
                        <Button 
                          variant="outline" 
                          onClick={() => setUpdateCompletionDateOpen(false)}
                          className="bg-white/10 text-white hover:bg-white/20 border-white/10"
                        >
                          Cancel
                        </Button>
                        <Button 
                          onClick={() => updateCompletionDateMutation.mutate()}
                          disabled={updateCompletionDateMutation.isPending || !newCompletionDate}
                          className="bg-cyan-500 hover:bg-cyan-600 text-white"
                        >
                          {updateCompletionDateMutation.isPending ? "Updating..." : "Update Date"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                  
                  {/* Mark Complete Button */}
                  <Button 
                    variant="outline" 
                    className="mr-2 bg-white/10 text-white hover:bg-white/20 border-white/10"
                    onClick={() => markCompleteMutation.mutate()}
                    disabled={markCompleteMutation.isPending || issue.status === 'resolved'}
                  >
                    {markCompleteMutation.isPending ? "Processing..." : "Mark as Resolved"}
                  </Button>
                  
                  {/* Mark Delayed Dialog */}
                  <Dialog open={markDelayedOpen} onOpenChange={setMarkDelayedOpen}>
                    <DialogTrigger asChild>
                      <Button 
                        variant="outline" 
                        className="mr-2 bg-white/10 text-white hover:bg-white/20 border-white/10"
                        disabled={issue.status === 'resolved'}
                      >
                        Mark as Delayed
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-gray-900 text-white border border-white/10">
                      <DialogHeader>
                        <DialogTitle className="text-white">Mark Issue as Delayed</DialogTitle>
                        <DialogDescription className="text-gray-300">
                          Provide a reason for the delay in resolving this issue.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="reason" className="text-gray-300">Delay Reason</Label>
                          <Textarea
                            id="reason"
                            placeholder="Explain why this issue is delayed"
                            value={delayReason}
                            onChange={(e) => setDelayReason(e.target.value)}
                            className="bg-white/10 text-white border-white/10 placeholder:text-gray-400"
                          />
                        </div>
                      </div>
                      
                      <DialogFooter>
                        <Button 
                          variant="outline" 
                          onClick={() => setMarkDelayedOpen(false)}
                          className="bg-white/10 text-white hover:bg-white/20 border-white/10"
                        >
                          Cancel
                        </Button>
                        <Button 
                          onClick={handleMarkDelayed}
                          disabled={markDelayedMutation.isPending || !delayReason}
                          className="bg-cyan-500 hover:bg-cyan-600 text-white"
                        >
                          {markDelayedMutation.isPending ? "Processing..." : "Mark as Delayed"}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
        
        {/* Timeline and additional info */}
        <div className="md:col-span-1">
          <Card className="shadow bg-white/5 backdrop-blur-sm border border-white/10">
            <CardContent className="pt-6">
              {/* Timeline */}
              {timeline && timeline.length > 0 && (
                <div className="text-white">
                  <IssueTimeline 
                    events={timeline} 
                    deadline={issue.deadline ? new Date(issue.deadline) : null}
                    estimatedCompletionDate={issue.estimatedCompletionDate ? new Date(issue.estimatedCompletionDate) : null} 
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Authority Portal */}
          {(user?.role === 'authority' || user?.role === 'admin') && (
            <Card className="shadow mt-6 bg-white/5 backdrop-blur-sm border border-white/10">
              <CardContent className="pt-6">
                <h3 className="text-lg font-semibold mb-4 text-white">Authority Portal</h3>
                
                {/* Team Assignment */}
                {teams && teams.length > 0 && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-gray-300 mb-2">Assign Team</h4>
                    <Select onValueChange={(teamId) => {
                      // Handle team assignment
                      console.log('Assigning team:', teamId);
                    }}>
                      <SelectTrigger className="bg-white/10 text-white border-white/10">
                        <SelectValue placeholder="Select team" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-900 text-white border border-white/10">
                        {teams.map(team => (
                          <SelectItem 
                            key={team.id} 
                            value={team.id.toString()}
                            className="text-white hover:bg-white/10"
                          >
                            {team.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {/* Current Assignment */}
                {assignment && (
                  <div className="mb-6">
                    <h4 className="text-sm font-medium text-gray-300 mb-2">Current Assignment</h4>
                    <div className="p-3 rounded-md bg-white/5 border border-white/10">
                      <p className="text-sm text-gray-100">
                        Assigned to Team #{assignment.teamId}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        Since: {format(new Date(assignment.assignedAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                )}

                {/* Priority Level */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Priority Level</h4>
                  <Select onValueChange={(priority) => {
                    // Handle priority update
                    console.log('Updating priority:', priority);
                  }}>
                    <SelectTrigger className="bg-white/10 text-white border-white/10">
                      <SelectValue placeholder="Set priority" />
                    </SelectTrigger>
                    <SelectContent className="bg-gray-900 text-white border border-white/10">
                      <SelectItem value="low" className="text-white hover:bg-white/10">Low Priority</SelectItem>
                      <SelectItem value="medium" className="text-white hover:bg-white/10">Medium Priority</SelectItem>
                      <SelectItem value="high" className="text-white hover:bg-white/10">High Priority</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Additional Notes */}
                <div className="mb-6">
                  <h4 className="text-sm font-medium text-gray-300 mb-2">Internal Notes</h4>
                  <Textarea
                    placeholder="Add internal notes about this issue..."
                    className="bg-white/10 text-white border-white/10 placeholder:text-gray-400 min-h-[100px]"
                  />
                  <Button 
                    className="w-full mt-2 bg-cyan-500 hover:bg-cyan-600 text-white"
                    onClick={() => {
                      // Handle saving notes
                      console.log('Saving notes');
                    }}
                  >
                    Save Notes
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
