import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Role-based route component that requires specific role(s)
 * Redirects to appropriate dashboard based on user role
 * @param {Object} props - Component props
 * @param {string|string[]} props.roles - Required role(s) to access this route
 * @param {React.ReactNode} props.children - Child components to render if authorized
 */
const RoleRoute = ({ roles, children }) => {
  const { currentUser, userRole, loading } = useAuth();

  console.log("RoleRoute check - User:", currentUser?.uid, "Role:", userRole, "Required roles:", roles);

  if (loading) {
    // Show loading spinner or skeleton while auth state is being determined
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!currentUser) {
    console.log("RoleRoute - User not authenticated, redirecting to login");
    return <Navigate to="/login" replace />;
  }

  // Determine user's role - from userRole state or from currentUser object
  const actualRole = userRole || currentUser.role || 'customer';
  console.log("RoleRoute - Actual role:", actualRole);

  // Check if user has required role
  const requiredRoles = Array.isArray(roles) ? roles : [roles];
  const hasRequiredRole = requiredRoles.includes(actualRole);

  // If user doesn't have the required role, redirect to appropriate dashboard
  if (!hasRequiredRole) {
    console.log("RoleRoute - User doesn't have required role, redirecting");
    
    // Redirect based on user's role
    if (actualRole === 'admin') {
      return <Navigate to="/admin/dashboard" replace />;
    } else if (actualRole === 'agent') {
      return <Navigate to="/agent/dashboard" replace />;
    } else {
      return <Navigate to="/user/dashboard" replace />;
    }
  }

  return children;
};

export default RoleRoute;
