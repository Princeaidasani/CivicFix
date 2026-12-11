import { useQuery } from "@tanstack/react-query";
import MainLayout from "@/components/layouts/MainLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IssueCard } from "@/components/IssueCard";
import { Link } from "wouter";
import { useState } from "react";
import { Issue } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, PlusCircle } from "lucide-react";

export default function MyReportsPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
  
  // Get issues with pagination and filtering
  const { data: issuesData, isLoading: isIssuesLoading } = useQuery<{ issues: Issue[], total: number }>({
    queryKey: ["/api/my-issues", { page: currentPage, category: selectedCategory }],
  });
  
  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const category = e.target.value || undefined;
    setSelectedCategory(category);
    setCurrentPage(1);
  };
  
  const totalPages = issuesData?.total 
    ? Math.ceil(issuesData.total / 10)
    : 0;
  
  return (
    <MainLayout 
      title="My Reports" 
      subtitle="Track the status of your reported issues"
    >
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-500/10 via-purple-500/10 to-blue-500/10 rounded-3xl blur-3xl"></div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="relative"
        >
          <Card className="glass-card">
            <div className="p-6 border-b border-gray-200/20 flex justify-between items-center">
              <div>
                <h3 className="text-lg leading-6 font-medium text-gray-900">My Reported Issues</h3>
                <p className="mt-1 text-sm text-gray-500">View and track the status of your reports</p>
              </div>
              <div className="flex items-center space-x-4">
                <select 
                  className="mt-1 block pl-3 pr-10 py-2 text-base border-gray-300/20 focus:outline-none focus:ring-primary-500 focus:border-primary-500 sm:text-sm rounded-md bg-white/5 backdrop-blur-sm"
                  onChange={handleCategoryChange}
                  value={selectedCategory || ""}
                >
                  <option value="">All Categories</option>
                  <option value="pothole">Potholes</option>
                  <option value="streetlight">Streetlights</option>
                  <option value="graffiti">Graffiti</option>
                  <option value="dead_animal">Dead Animals</option>
                  <option value="garbage">Garbage Bins</option>
                </select>
                <Link href="/report-issue">
                  <Button className="glass-button-primary">
                    <PlusCircle className="w-5 h-5 mr-2" />
                    Report Issue
                  </Button>
                </Link>
              </div>
            </div>
            
            {isIssuesLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <Card key={i} className="p-4 glass-card">
                    <Skeleton className="h-6 w-3/4 mb-4" />
                    <Skeleton className="h-4 w-1/2 mb-2" />
                    <Skeleton className="h-4 w-1/4" />
                  </Card>
                ))}
              </div>
            ) : (
              <>
                <div className="p-6 space-y-4">
                  {issuesData?.issues.map(issue => (
                    <IssueCard key={issue.id} issue={issue} />
                  ))}
                  
                  {(!issuesData?.issues || issuesData.issues.length === 0) && (
                    <div className="py-8 text-center text-gray-500">
                      <p className="mb-4">No issues found in this category.</p>
                      {!selectedCategory && (
                        <Link href="/report-issue">
                          <Button className="glass-button-primary">
                            <PlusCircle className="w-5 h-5 mr-2" />
                            Report Your First Issue
                          </Button>
                        </Link>
                      )}
                    </div>
                  )}
                </div>
                
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="px-6 py-4 border-t border-gray-200/20">
                    <div className="flex justify-center">
                      <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                          disabled={currentPage === 1}
                          className="relative inline-flex items-center px-2 py-2 rounded-l-md glass-button"
                        >
                          <span className="sr-only">Previous</span>
                          <ChevronLeft className="h-5 w-5" />
                        </Button>
                        
                        {Array.from({ length: Math.min(5, totalPages) }).map((_, idx) => {
                          const pageNum = currentPage <= 3 
                            ? idx + 1 
                            : currentPage - 2 + idx;
                            
                          if (pageNum <= totalPages) {
                            return (
                              <Button
                                key={pageNum}
                                variant={pageNum === currentPage ? "default" : "outline"}
                                size="sm"
                                onClick={() => setCurrentPage(pageNum)}
                                className={`relative inline-flex items-center px-4 py-2 ${
                                  pageNum === currentPage ? 'glass-button-primary' : 'glass-button'
                                }`}
                              >
                                {pageNum}
                              </Button>
                            );
                          }
                          return null;
                        })}
                        
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                          disabled={currentPage === totalPages}
                          className="relative inline-flex items-center px-2 py-2 rounded-r-md glass-button"
                        >
                          <span className="sr-only">Next</span>
                          <ChevronRight className="h-5 w-5" />
                        </Button>
                      </nav>
                    </div>
                  </div>
                )}
              </>
            )}
          </Card>
        </motion.div>
      </div>
    </MainLayout>
  );
}
