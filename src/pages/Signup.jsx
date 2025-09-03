import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signupWithEmail, createUserDocument, loginWithGoogle } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import '../styles/auth.css';

const Signup = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser, currentUser } = useAuth();

  // Redirect if user is already logged in
  useEffect(() => {
    if (currentUser) {
      redirectBasedOnRole();
    }
  }, [currentUser]);

  // Function to redirect based on user role
  const redirectBasedOnRole = () => {
    const role = currentUser?.role || 'customer';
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

  const validatePassword = () => {
    if (password !== confirmPassword) {
      return "Passwords don't match";
    }
    if (password.length < 6) {
      return "Password must be at least 6 characters long";
    }
    return null;
  };

  const handleEmailSignup = async (e) => {
    e.preventDefault();
    setError('');
    
    // Validate inputs
    const passwordError = validatePassword();
    if (passwordError) {
      setError(passwordError);
      return;
    }
    
    if (!fullName) {
      setError('Please enter your full name');
      return;
    }

    setLoading(true);

    try {
      // Create user in Firebase Auth
      const result = await signupWithEmail(email, password);
      const { user } = result;
      
      console.log("User created successfully:", user.uid);
      
      // Create additional user data in Firestore
      await createUserDocument(user.uid, {
        email: user.email,
        displayName: fullName,
        role: role,
        photoURL: user.photoURL || null,
        phone: '',
        bio: '',
      });
      
      console.log("User document created in Firestore");
      
      setUser(user);
      
      // Redirect based on role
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
    } catch (err) {
      console.error('Signup error:', err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setError('');
    setLoading(true);

    try {
      const result = await loginWithGoogle();
      const { user } = result;
      
      console.log("Google signup successful:", user.uid);
      
      // Check if this is first login and create user document
      await createUserDocument(user.uid, {
        email: user.email,
        displayName: user.displayName || 'Google User',
        role: role,
        photoURL: user.photoURL || null,
        phone: '',
        bio: '',
      });
      
      console.log("User document created/updated in Firestore");
      
      setUser(user);
      
      // Redirect based on role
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
    } catch (err) {
      console.error('Google signup error:', err);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  // Helper function to get user-friendly error messages
  const getErrorMessage = (error) => {
    const errorCode = error.code;
    switch (errorCode) {
      case 'auth/email-already-in-use':
        return 'This email is already registered. Please log in instead.';
      case 'auth/invalid-email':
        return 'Invalid email address format';
      case 'auth/weak-password':
        return 'Password is too weak. Please use a stronger password.';
      case 'auth/operation-not-allowed':
        return 'This sign-up method is not allowed. Please contact support.';
      default:
        return error.message || 'Failed to create account. Please try again.';
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2 className="auth-title">Create an Account</h2>
        
        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}
        
        <form onSubmit={handleEmailSignup} className="auth-form">
          <div className="form-group">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              disabled={loading}
              autoComplete="name"
              className="form-control"
              placeholder="Enter your full name"
            />
          </div>
          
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
              autoComplete="new-password"
              className="form-control"
              placeholder="Create a password"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
              autoComplete="new-password"
              className="form-control"
              placeholder="Confirm your password"
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="role">I am a...</label>
            <select
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              disabled={loading}
              className="form-control"
            >
              <option value="customer">Home Buyer/Renter</option>
              <option value="agent">Real Estate Agent</option>
            </select>
          </div>
          
          <button
            type="submit"
            className="auth-button primary-button"
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Sign Up'}
          </button>
        </form>
        
        <div className="auth-divider">
          <span>OR</span>
        </div>
        
        <button
          onClick={handleGoogleSignup}
          className="auth-button google-button"
          disabled={loading}
        >
          Sign up with Google
        </button>
        
        <div className="auth-links">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="auth-link">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
