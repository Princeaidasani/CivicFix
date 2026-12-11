export interface Issue {
  id: string;
  title: string;
  description: string;
  status: 'reported' | 'reviewed' | 'assigned' | 'in_progress' | 'resolved' | 'delayed';
  category: string;
  priority: 'low' | 'medium' | 'high';
  address: string;
  photoUrl?: string;
  createdAt: string;
  updatedAt: string;
  estimatedCompletionDate?: string;
  userId: string;
  assignedToId?: string;
} 