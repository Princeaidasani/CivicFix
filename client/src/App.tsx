import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";
import AuthorityLoginPage from "@/pages/authority-login";
import ReportIssuePage from "@/pages/report-issue";
import MyReportsPage from "@/pages/my-reports";
import IssueDetailPage from "@/pages/issue-detail";
import AdminPage from "@/pages/admin-page";
import AuthorityDashboard from "@/pages/authority-dashboard";
import { ProtectedRoute } from "./lib/protected-route";
import { AuthProvider } from "./hooks/use-auth";
import { NotificationsProvider } from "./hooks/notifications-provider";
import LandingPage from "@/components/LandingPage";
import "@/styles/global.css";
import Analytics from "@/pages/analytics";
 
function Router() {
  return (
    <Switch>
      {/* Public landing page */}
      <Route path="/" component={LandingPage} />

      {/* Auth routes */}
      <Route path="/auth" component={AuthPage} />
      <Route path="/authority-login" component={AuthorityLoginPage} />

      {/* Citizen-accessible routes */}
      <ProtectedRoute path="/home" component={HomePage} citizenOnly={true} />
      <ProtectedRoute path="/report-issue" component={ReportIssuePage} citizenOnly={true} />
      <ProtectedRoute path="/my-reports" component={MyReportsPage} citizenOnly={true} />
      <ProtectedRoute path="/issue/:id" component={IssueDetailPage} />
      <ProtectedRoute path="/analytics" component={Analytics} requireAuthority={true} />
      {/* Authority-only routes */}
      <ProtectedRoute path="/admin" component={AdminPage} requireAuthority={true} />
      <ProtectedRoute path="/authority-dashboard" component={AuthorityDashboard} requireAuthority={true} />
      
      {/* Catch-all route */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <NotificationsProvider>
          <Router />
          <Toaster />
        </NotificationsProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
