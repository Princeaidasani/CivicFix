import { TimelineEvent } from "@shared/schema";
import { format } from "date-fns";
import { 
  CheckCircle, 
  Clock, 
  FileCheck, 
  AlertTriangle, 
  UserCheck, 
  Hourglass 
} from "lucide-react";

interface IssueTimelineProps {
  events: TimelineEvent[];
  deadline?: Date | null;
  estimatedCompletionDate?: Date | null;
}

export function IssueTimeline({ events, deadline, estimatedCompletionDate }: IssueTimelineProps) {
  // Calculate whether the deadline has been exceeded
  const isDelayed = deadline ? new Date() > new Date(deadline) : false;

  // Order events by created date
  const orderedEvents = [...events].sort((a, b) => 
    new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Get the icon for each status
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'reported':
        return <FileCheck className="h-4 w-4" />;
      case 'reviewed':
        return <CheckCircle className="h-4 w-4" />;
      case 'assigned':
        return <UserCheck className="h-4 w-4" />;
      case 'in_progress':
        return <Clock className="h-4 w-4" />;
      case 'resolved':
        return <CheckCircle className="h-4 w-4" />;
      case 'delayed':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Hourglass className="h-4 w-4" />;
    }
  };

  // Get the style for each status dot
  const getStatusDotClass = (status: string, isCompleted: boolean) => {
    if (isCompleted) {
      switch (status) {
        case 'resolved':
          return 'timeline-dot completed';
        case 'delayed':
          return 'timeline-dot delayed';
        default:
          return 'timeline-dot active';
      }
    }
    
    return 'timeline-dot pending';
  };

  return (
    <div className="relative">
      <h4 className="text-sm font-medium text-gray-300 mb-4">Timeline</h4>
      <div className="timeline-connector"></div>
      <div className="space-y-6">
        {orderedEvents.map((event, index) => (
          <div className="relative flex items-start" key={event.id}>
            <div className={getStatusDotClass(event.status, true)}>
              {getStatusIcon(event.status)}
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-100">
                {event.status === 'reported' && 'Issue Reported'}
                {event.status === 'reviewed' && 'Issue Reviewed'}
                {event.status === 'assigned' && 'Team Assigned'}
                {event.status === 'in_progress' && 'Work in Progress'}
                {event.status === 'resolved' && 'Issue Resolved'}
                {event.status === 'delayed' && 'Issue Delayed'}
              </p>
              <p className="text-xs text-gray-400">
                {format(new Date(event.createdAt), 'MMM d, yyyy \'at\' h:mm a')}
              </p>
              {event.note && (
                <p className="text-xs text-gray-300 mt-1">{event.note}</p>
              )}
            </div>
          </div>
        ))}

        {/* If there's an estimatedCompletionDate, show it as the expected resolution date */}
        {estimatedCompletionDate && !events.some(e => e.status === 'resolved') && (
          <div className="relative flex items-start">
            <div className={`timeline-dot ${isDelayed ? 'delayed' : 'active'}`}>
              <Clock className="h-4 w-4" />
            </div>
            <div className="ml-4">
              <p className={`text-sm font-medium ${isDelayed ? 'text-red-600' : 'text-blue-600'}`}>
                Estimated Completion
              </p>
              <p className="text-xs text-gray-500">
                {format(new Date(estimatedCompletionDate), 'MMMM d, yyyy')}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Add the required CSS to make the timeline work properly
const timeline_styles = `
.status-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  margin-right: 6px;
}

.timeline-connector {
  width: 2px;
  background-color: #D1D5DB;
  height: 100%;
  position: absolute;
  left: 15px;
  top: 0;
  bottom: 0;
  z-index: 0;
}

.timeline-dot {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  position: relative;
}

.timeline-dot.active {
  background-color: #3B82F6;
  color: white;
}

.timeline-dot.completed {
  background-color: #10B981;
  color: white;
}

.timeline-dot.pending {
  background-color: #F3F4F6;
  border: 2px solid #D1D5DB;
  color: #9CA3AF;
}

.timeline-dot.delayed {
  background-color: #EF4444;
  color: white;
}
`;
