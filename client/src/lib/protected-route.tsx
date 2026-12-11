import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route } from "wouter";

interface ProtectedRouteProps {
  path: string;
  component: () => React.JSX.Element;
  requireAuthority?: boolean;
  citizenOnly?: boolean;
}

export function ProtectedRoute({
  path,
  component: Component,
  requireAuthority = false,
  citizenOnly = false,
}: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();

  return (
    <Route path={path}>
      {() => {
        if (isLoading) {
          return (
            <div className="h-screen w-screen flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          );
        }

        if (!user) {
          return <Redirect to="/auth" />;
        }

        // Check authority access
        if (requireAuthority && user.role !== 'authority' && user.role !== 'admin') {
          return <Redirect to="/home" />;
        }

        // Check citizen-only access
        if (citizenOnly && (user.role === 'authority' || user.role === 'admin')) {
          return <Redirect to="/authority-dashboard" />;
        }

        return <Component />;
      }}
    </Route>
  );
}
