import { auth } from '../firebase/config';
import { 
  GoogleAuthProvider, 
  signInWithPopup, 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  onAuthStateChanged
} from 'firebase/auth';

// Google login
export const loginWithGoogle = async () => {
  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    
    return {
      user: result.user,
      success: true
    };
  } catch (error) {
    console.error('Google sign-in error:', error);
    return {
      error: error.message,
      success: false
    };
  }
};

// Email/password login
export const login = async (email, password) => {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    return {
      user: userCredential.user,
      success: true
    };
  } catch (error) {
    console.error('Login error:', error);
    return {
      error: error.message,
      success: false
    };
  }
};

// Sign up with email/password
export const signup = async (email, password, displayName) => {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    
    // Update the user profile with the display name
    if (displayName) {
      await updateProfile(userCredential.user, { displayName });
    }
    
    return {
      user: userCredential.user,
      success: true
    };
  } catch (error) {
    console.error('Signup error:', error);
    return {
      error: error.message,
      success: false
    };
  }
};

// Logout
export const logout = async () => {
  try {
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Logout error:', error);
    return {
      error: error.message,
      success: false
    };
  }
};

// Password reset
export const resetPassword = async (email) => {
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true };
  } catch (error) {
    console.error('Password reset error:', error);
    return {
      error: error.message,
      success: false
    };
  }
};

// Current user observer
export const onAuthChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

// Get current user
export const getCurrentUser = () => {
  return auth.currentUser;
};

// Export all functions as default export
export default {
  loginWithGoogle,
  login,
  signup,
  logout,
  resetPassword,
  onAuthChange,
  getCurrentUser
};