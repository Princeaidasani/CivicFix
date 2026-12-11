import { useQuery } from "@tanstack/react-query";
import MainLayout from "@/components/layouts/MainLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { Loader2, AlertTriangle, PieChart, BarChart, UserX, MapPin } from "lucide-react";
import { ResponsiveContainer, PieChart as RePieChart, Pie, Cell, BarChart as ReBarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";

// Custom type for category statistics
type CategoryStat = {
  category: string;
  count: number;
};

// Custom type for city statistics
type CityStat = {
  city: string;
  count: number;
};

// Custom type for delayed authorities
type DelayedAuthority = {
  userId: number;
  username: string;
  delayCount: number;
};

type DashboardStats = {
  totalReports: number;
  resolvedIssues: number;
  inProgressIssues: number;
  delayedIssues: number;
};

// Mapping for category labels
const categoryLabels: Record<string, string> = {
  pothole: "Potholes",
  streetlight: "Streetlights",
  graffiti: "Graffiti",
  dead_animal: "Dead Animals",
  garbage: "Garbage Bins",
};

// Colors for the charts
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];

export default function AdminPage() {
  const { user } = useAuth();
  
  // Redirect non-authority users
  if (user && user.role !== 'authority' && user.role !== 'admin') {
    return <Redirect to="/" />;
  }
  
  // Get dashboard stats
  const { data: stats, isLoading: isStatsLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/dashboard/stats"],
  });
  
  // Get frequent issue categories
  const { data: frequentIssues, isLoading: isFrequentIssuesLoading } = useQuery<CategoryStat[]>({
    queryKey: ["/api/admin/frequent-issues"],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  // Get frequent cities
  const { data: frequentCities, isLoading: isFrequentCitiesLoading } = useQuery<CityStat[]>({
    queryKey: ["/api/admin/frequent-cities"],
    enabled: user?.role === 'authority' || user?.role === 'admin',
  });
  
  // Get authorities with frequent delays (admin only)
  const { data: delayedAuthorities, isLoading: isDelayedAuthoritiesLoading } = useQuery<DelayedAuthority[]>({
    queryKey: ["/api/admin/delayed-authorities"],
    enabled: user?.role === 'admin',
  });
  
  // Prepare data for the pie chart
  const pieChartData = frequentIssues?.map(item => ({
    name: categoryLabels[item.category] || item.category,
    value: parseInt(item.count as unknown as string) || Number(item.count) || 1
  })) || [];
  
  // Prepare data for the cities chart
  const citiesChartData = frequentCities?.map(item => ({
    name: item.city,
    count: parseInt(item.count as unknown as string) || Number(item.count) || 1
  })) || [];
  
  // Prepare data for the bar chart
  const barChartData = delayedAuthorities?.map(item => ({
    name: item.username,
    delays: parseInt(item.delayCount as unknown as string) || Number(item.delayCount) || 1
  })) || [];
  
  // Loading state
  if (isStatsLoading || isFrequentIssuesLoading || isFrequentCitiesLoading || (user?.role === 'admin' && isDelayedAuthoritiesLoading)) {
    return (
      <MainLayout title="Analytics" subtitle="Loading analytics data...">
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-12 w-12 animate-spin text-primary-500" />
        </div>
      </MainLayout>
    );
  }
  
  return (
    <MainLayout 
      title="Analytics" 
      subtitle="View statistics and insights about civic issues"
    >
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="accountability" disabled={user?.role !== 'admin'}>
            Accountability
          </TabsTrigger>
        </TabsList>
        
        {/* Overview Tab - Accessible to both authorities and admins */}
        <TabsContent value="overview" className="space-y-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{stats?.totalReports || 0}</div>
                <p className="text-sm text-gray-500">Total Reports</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{stats?.resolvedIssues || 0}</div>
                <p className="text-sm text-gray-500">Resolved Issues</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{stats?.inProgressIssues || 0}</div>
                <p className="text-sm text-gray-500">In Progress</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardContent className="pt-6">
                <div className="text-2xl font-bold">{stats?.delayedIssues || 0}</div>
                <p className="text-sm text-gray-500">Delayed Issues</p>
              </CardContent>
            </Card>
          </div>
          
          {/* Frequent Issues Chart */}
          <Card className="shadow">
            <CardHeader>
              <CardTitle>Frequently Reported Issues</CardTitle>
              <CardDescription>
                Distribution of issues by category
              </CardDescription>
            </CardHeader>
            <CardContent>
              {frequentIssues && frequentIssues.length > 0 ? (
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <RePieChart>
                      <Pie
                        data={pieChartData}
                        cx="50%"
                        cy="50%"
                        labelLine={true}
                        label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pieChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </RePieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <PieChart className="h-16 w-16 text-gray-300 mb-2" />
                  <h3 className="text-lg font-medium text-gray-900">No data available</h3>
                  <p className="text-sm text-gray-500 max-w-md">
                    There isn't enough issue data to display the distribution. Check back when more issues have been reported.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
          
          {/* Frequent Cities Chart */}
          <Card className="shadow">
            <CardHeader>
              <CardTitle>Frequently Reported Cities</CardTitle>
              <CardDescription>
                Distribution of issues by location
              </CardDescription>
            </CardHeader>
            <CardContent>
              {frequentCities && frequentCities.length > 0 ? (
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <ReBarChart
                      data={citiesChartData}
                      margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="count" name="Number of Reports" fill="#3B82F6" />
                    </ReBarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <MapPin className="h-16 w-16 text-gray-300 mb-2" />
                  <h3 className="text-lg font-medium text-gray-900">No data available</h3>
                  <p className="text-sm text-gray-500 max-w-md">
                    There isn't enough location data to display the distribution. Check back when more issues have been reported.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        
        {/* Accountability Tab - Admin only */}
        <TabsContent value="accountability" className="space-y-6">
          {user?.role !== 'admin' ? (
            <Card className="p-8 text-center">
              <AlertTriangle className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">Access Restricted</h3>
              <p className="text-gray-500">
                You need administrator privileges to view the accountability dashboard.
              </p>
            </Card>
          ) : (
            <Card className="shadow">
              <CardHeader>
                <CardTitle>Authorities with Delayed Issues</CardTitle>
                <CardDescription>
                  Tracks authorities with the most delays in issue resolution
                </CardDescription>
              </CardHeader>
              <CardContent>
                {delayedAuthorities && delayedAuthorities.length > 0 ? (
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <ReBarChart
                        data={barChartData}
                        margin={{ top: 20, right: 30, left: 20, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="delays" name="Number of Delays" fill="#EF4444" />
                      </ReBarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <UserX className="h-16 w-16 text-gray-300 mb-2" />
                    <h3 className="text-lg font-medium text-gray-900">No delays recorded</h3>
                    <p className="text-sm text-gray-500 max-w-md">
                      There are currently no authorities with recorded delays. This is a good sign of timely issue resolution.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
          
          {/* Additional accountability metrics could be added here */}
        </TabsContent>
      </Tabs>
    </MainLayout>
  );
}
