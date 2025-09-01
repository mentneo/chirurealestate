import React, { createContext, useContext, useState, useEffect } from 'react';
import { auth, db } from '../firebase/config';
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  updateProfile,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch user data from Firestore
  const fetchUserData = async (user) => {
    if (!user) return null;
    
    try {
      console.log("Fetching user data for:", user.uid);
      const userRef = doc(db, "users", user.uid);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        // User document exists in Firestore
        const userData = userSnap.data();
        console.log("User data from Firestore:", userData);
        
        // Set user role in state
        setUserRole(userData.role || 'customer');
        
        // Combine auth user with Firestore data
        return {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || userData.displayName || '',
          photoURL: user.photoURL || userData.photoURL || '',
          role: userData.role || 'customer',
          ...userData
        };
      } else {
        console.log("No user document found in Firestore, creating default");
        // Create default user document if it doesn't exist
        const defaultUserData = {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || '',
          photoURL: user.photoURL || '',
          role: 'customer', // Default role
          createdAt: new Date().toISOString()
        };
        
        await setDoc(userRef, defaultUserData);
        console.log("Created default user document");
        
        // Set user role in state
        setUserRole('customer');
        
        return {
          ...defaultUserData,
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || '',
          photoURL: user.photoURL || ''
        };
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
      
      // Set default role in state
      setUserRole('customer');
      
      // Return basic user info with default role
      return {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName || '',
        photoURL: user.photoURL || '',
        role: 'customer' // Default role if error
      };
    }
  };

  // Sign up with email and password
  async function signup(email, password, displayName, role = 'customer') {
    try {
      console.log("Signing up with:", email, displayName, role);
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      
      // Update user profile with display name
      await updateProfile(userCredential.user, {
        displayName: displayName
      });
      
      // Save user data to Firestore
      const userData = {
        uid: userCredential.user.uid,
        email: email,
        displayName: displayName,
        role: role,
        createdAt: new Date().toISOString()
      };
      
      await setDoc(doc(db, "users", userCredential.user.uid), userData);
      console.log("User document created in Firestore");
      
      // Set user role in state immediately
      setUserRole(role);
      
      // Set current user with role information immediately
      setCurrentUser({
        ...userCredential.user,
        role: role,
        ...userData
      });
      
      // Return the user with role information
      return { 
        success: true, 
        user: {
          ...userCredential.user,
          ...userData
        }
      };
    } catch (error) {
      console.error("Signup error:", error);
      return { success: false, error: error.message };
    }
  }

  // Login with email and password
  async function login(email, password) {
    try {
      console.log("Logging in with email:", email);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const userData = await fetchUserData(userCredential.user);
      
      console.log("Login successful, user data:", userData);
      return { 
        success: true, 
        user: userData
      };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.message };
    }
  }

  // Login with Google
  async function loginWithGoogle() {
    try {
      console.log("Logging in with Google");
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const userData = await fetchUserData(result.user);
      
      console.log("Google login successful, user data:", userData);
      return { 
        success: true, 
        user: userData
      };
    } catch (error) {
      console.error("Google login error:", error);
      return { success: false, error: error.message };
    }
  }

  // Sign out
  async function logout() {
    try {
      console.log("Logging out");
      await signOut(auth);
      setUserRole(null);
      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      return { success: false, error: error.message };
    }
  }

  // Auth state change observer
  useEffect(() => {
    console.log("Setting up auth state change listener");
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log("Auth state changed:", user ? `User ${user.uid}` : "No user");
      
      if (user) {
        const userData = await fetchUserData(user);
        console.log("Setting current user with data:", userData);
        setCurrentUser(userData);
      } else {
        console.log("Setting current user to null");
        setCurrentUser(null);
        setUserRole(null);
      }
      
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const value = {
    currentUser,
    userRole,
    loading,
    signup,
    login,
    loginWithGoogle,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}
