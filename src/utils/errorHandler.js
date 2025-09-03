/**
 * Utility functions for handling Firebase errors
 */

// Maps Firebase error codes to user-friendly messages
export const getFirebaseErrorMessage = (error) => {
  if (!error) return 'An unknown error occurred';
  
  // Extract error code if it exists
  const errorCode = error.code || '';
  
  // Handle specific Firebase Auth errors
  switch(errorCode) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please login instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email or password. Please try again.';
    case 'auth/weak-password':
      return 'Password is too weak. Please use a stronger password.';
    case 'auth/network-request-failed':
      return 'Network error. Please check your internet connection.';
    case 'auth/too-many-requests':
      return 'Too many unsuccessful attempts. Please try again later.';
    
    // Firestore errors
    case 'permission-denied':
      return 'You do not have permission to perform this action.';
    case 'unavailable':
      return 'The service is currently unavailable. Please try again later.';
    case 'not-found':
      return 'The requested data was not found.';
    
    // Default error message
    default:
      // If we have an error message, return it, otherwise use generic error
      return error.message || 'An error occurred. Please try again.';
  }
};

// Log errors to console with additional context
export const logError = (context, error) => {
  console.error(`Error in ${context}:`, error);
  
  // Could also send to error tracking service like Sentry here
  // if (process.env.NODE_ENV === 'production') {
  //   captureException(error); // Example for Sentry
  // }
  
  return getFirebaseErrorMessage(error);
};

export default {
  getFirebaseErrorMessage,
  logError
};
