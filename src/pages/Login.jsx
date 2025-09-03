import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginWithEmail, loginWithGoogle } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import '../styles/auth.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser, currentUser, userRole } = useAuth();

  // Log auth state for debugging
  useEffect(() => {
    console.log("Login page - Auth state:", currentUser?.uid, "Role:", userRole);
  }, [currentUser, userRole]);
  
  // Redirect if user is already logged in
  useEffect(() => {
    if (currentUser) {
      console.log("User already logged in, redirecting...");
      redirectBasedOnRole();
    }
  }, [currentUser]);
  
  // Function to redirect based on user role
  const redirectBasedOnRole = () => {
    // Get user role, default to 'customer' if not found
    const role = userRole || currentUser?.role || 'customer';
    console.log("Redirecting based on role:", role);
    
    switch(role) {
      case 'admin':
        navigate('/admin/dashboard');
        break;
      case 'agent':
        navigate('/agent/dashboard');
        break;
      default:
        navigate('/user/dashboard');
        break;
    }
  };
  
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!email || !password) {
        throw new Error('Please enter both email and password');
      }

      const result = await loginWithEmail(email, password);
      console.log("Login successful:", result.user.uid);
      setUser(result.user);
      redirectBasedOnRole();
    } catch (err) {
      console.error('Login error:', err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);

    try {
      const result = await loginWithGoogle();
      console.log("Google login successful:", result.user.uid);
      setUser(result.user);
      redirectBasedOnRole();
    } catch (err) {
      console.error('Google login error:', err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get user-friendly error messages
  const getErrorMessage = (error) => {
    const errorCode = error.code;
    switch (errorCode) {
      case 'auth/invalid-email':
        return 'Invalid email address format';
      case 'auth/user-disabled':
        return 'This account has been disabled';
      case 'auth/user-not-found':
        return 'No account found with this email';
      case 'auth/wrong-password':
        return 'Incorrect password';
      case 'auth/too-many-requests':
        return 'Too many unsuccessful login attempts. Please try again later';
      default:
        return error.message || 'Failed to log in. Please try again.';
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">Log In</h2>
        
        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}
        
        <form onSubmit={handleEmailLogin} className="auth-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              autoComplete="email"
              className="form-control"
              placeholder="Enter your email"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
              autoComplete="current-password"
              className="form-control"
              placeholder="Enter your password"
            />
          </div>
          
          <button
            type="submit"
            className="auth-button primary-button"
            disabled={loading}
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>
        
        <div className="auth-divider">
          <span>OR</span>
        </div>
        
        <button
          onClick={handleGoogleLogin}
          className="auth-button google-button"
          disabled={loading}
        >
          Continue with Google
        </button>
        
        <div className="auth-links">
          <p>
            Don't have an account?{' '}
            <Link to="/signup" className="auth-link">
              Sign up
            </Link>
          </p>
          <p>
            <Link to="/forgot-password" className="auth-link">
              Forgot your password?
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
