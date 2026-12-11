import { Issue } from "@shared/schema";

interface IssueStatusBadgeProps {
  status: Issue["status"];
}

export function IssueStatusBadge({ status }: IssueStatusBadgeProps) {
  const getStatusConfig = (status: Issue["status"]) => {
    const configs = {
      reported: {
        label: "Reported",
        className: "bg-blue-500/20 text-blue-400 border-blue-500/30"
      },
      reviewed: {
        label: "Under Review",
        className: "bg-purple-500/20 text-purple-400 border-purple-500/30"
      },
      assigned: {
        label: "Assigned",
        className: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
      },
      in_progress: {
        label: "In Progress",
        className: "bg-orange-500/20 text-orange-400 border-orange-500/30"
      },
      resolved: {
        label: "Resolved",
        className: "bg-green-500/20 text-green-400 border-green-500/30"
      },
      delayed: {
        label: "Delayed",
        className: "bg-red-500/20 text-red-400 border-red-500/30"
      }
    };

    return configs[status] || configs.reported;
  };

  const config = getStatusConfig(status);

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border backdrop-blur-sm ${config.className}`}>
      {config.label}
    </span>
  );
}
