import { Link } from "wouter";
import { Issue } from "@shared/schema";
import { Card } from "@/components/ui/card";
import { MapPin, Calendar, Clock, ExternalLink, Image as ImageIcon } from "lucide-react";
import { IssueStatusBadge } from "./IssueStatusBadge";
import { format } from "date-fns";
import { motion } from "framer-motion";
import { Button } from "./ui/button";
import { useState } from "react";

interface IssueCardProps {
  issue: Issue;
}

export function IssueCard({ issue }: IssueCardProps) {
  const [imageError, setImageError] = useState(false);
  const fallbackImageUrl = 'https://via.placeholder.com/400x300?text=No+Image';

  const getCategoryLabel = (category: string): string => {
    const categories: Record<string, string> = {
      pothole: "Pothole",
      streetlight: "Streetlight",
      graffiti: "Graffiti",
      dead_animal: "Dead Animal",
      garbage: "Overflowing Garbage Bin"
    };
    
    return categories[category] || category;
  };

  const handleImageError = () => {
    setImageError(true);
    console.error(`Failed to load image for issue ${issue.id}`);
  };

  // Get the full URL for the image
  const getImageUrl = (photoUrl: string | null): string | undefined => {
    if (!photoUrl) {
      console.debug('No photo URL provided');
      return undefined;
    }
    
    // If it's already a full URL, return as is
    if (photoUrl.startsWith('http')) {
      return photoUrl;
    }
    
    // Uploads are served by the same server as the app, so a relative path works everywhere
    const cleanPath = photoUrl.replace(/^\/+/, '');
    return cleanPath.startsWith('uploads') ? `/${cleanPath}` : `/uploads/${cleanPath}`;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="group"
    >
      <Card className="overflow-hidden bg-white/5 backdrop-blur-sm border border-white/10 hover:bg-white/10 transition-all h-full">
        <div className="p-3 flex flex-col h-full">
          <Link href={`/issue/${issue.id}`} className="block relative mb-3 rounded-lg overflow-hidden">
            <div className="w-full h-48 bg-black/40 relative">
              {issue.photoUrl && !imageError ? (
                <>
                  <img 
                    src={getImageUrl(issue.photoUrl)}
                    alt={`Photo of ${issue.title || getCategoryLabel(issue.category)}`}
                    className="w-full h-full object-contain bg-black"
                    loading="lazy"
                    onError={(e) => {
                      console.error('Image load error:', e);
                      console.debug('Failed URL:', (e.target as HTMLImageElement).src);
                      handleImageError();
                      (e.target as HTMLImageElement).src = fallbackImageUrl;
                      setImageError(false);
                    }}
                    
                    
                  />
                  <div className="absolute top-2 right-2 text-xs text-white/60 bg-black/60 px-2 py-1 rounded">
                    {issue.photoUrl}
                  </div>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                  <ImageIcon className="w-12 h-12 mb-2" />
                  <span className="text-sm">{getCategoryLabel(issue.category)}</span>
                </div>
              )}
            </div>
            <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/80 via-black/50 to-transparent">
              <h3 className="text-base font-semibold text-white truncate cursor-pointer hover:text-cyan-400 transition-colors">
                {issue.title || getCategoryLabel(issue.category)}
              </h3>
            </div>
          </Link>
          
          <div className="flex items-center justify-between mb-2">
            <IssueStatusBadge status={issue.status} />
          </div>
          
          <div className="space-y-2 flex-grow">
            <div className="flex items-center text-xs text-gray-300">
              <MapPin className="flex-shrink-0 mr-1.5 h-3 w-3 text-gray-400" />
              <span className="truncate">{issue.address}</span>
            </div>
            
            <div className="flex items-center text-xs text-gray-300">
              <Calendar className="flex-shrink-0 mr-1.5 h-3 w-3 text-gray-400" />
              <span>
                Reported on <time dateTime={issue.createdAt?.toString()}>
                  {issue.createdAt ? format(new Date(issue.createdAt), 'MMM d, yyyy') : 'N/A'}
                </time>
              </span>
            </div>
            
            {issue.estimatedCompletionDate && (
              <div className="flex items-center text-xs text-gray-300">
                <Clock className="flex-shrink-0 mr-1.5 h-3 w-3 text-gray-400" />
                <span>
                  Est. completion: <time dateTime={issue.estimatedCompletionDate.toString()}>
                    {format(new Date(issue.estimatedCompletionDate), 'MMM d, yyyy')}
                  </time>
                </span>
              </div>
            )}
          </div>
          
          <div className="mt-3">
            <Link href={`/issue/${issue.id}`}>
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full h-7 px-2 py-1 text-xs bg-white/5 border-white/10 text-white hover:bg-white/10"
              >
                View Details <ExternalLink className="ml-1.5 h-3 w-3" />
              </Button>
            </Link>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
