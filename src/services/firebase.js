// src/services/firebase.js
// Firebase v9 modular — unified, fixed version

import { initializeApp } from "firebase/app";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";

import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  collection,
  addDoc,
  query,
  where,
  getDocs,
  orderBy,
  limit,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  onSnapshot,
} from "firebase/firestore";

/**
 * Firebase config (use exactly this config)
 */
const firebaseConfig = {
  apiKey: "AIzaSyAt4bEVREtvYW6L9HrbQQQJGmBc8F_-7QQ",
  authDomain: "real-estate-18728.firebaseapp.com",
  projectId: "real-estate-18728",
  storageBucket: "real-estate-18728.firebasestorage.app",
  messagingSenderId: "356920915515",
  appId: "1:356920915515:web:9fa9f7087c625eea5dce1e",
  measurementId: "G-90ZK9JJ3EX",
};

// Initialize firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

/* ---------------------------
   Auth functions
   --------------------------- */
export const signupWithEmail = async (email, password) => {
  return createUserWithEmailAndPassword(auth, email, password);
};

export const loginWithEmail = async (email, password) => {
  return signInWithEmailAndPassword(auth, email, password);
};

export const loginWithGoogle = async () => {
  return signInWithPopup(auth, googleProvider);
};

export const logout = async () => {
  return signOut(auth);
};

/* ---------------------------
   User functions (Firestore)
   --------------------------- */
export const createUserDocument = async (uid, userData) => {
  const ref = doc(db, "users", uid);
  return setDoc(ref, {
    ...userData,
    createdAt: serverTimestamp(),
  });
};

export const getUserDocument = async (uid) => {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const getUserById = async (uid) => {
  const ref = doc(db, "users", uid);
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const updateUserData = async (uid, data) => {
  const ref = doc(db, "users", uid);
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
  return { success: true };
};

/* ---------------------------
   Properties
   --------------------------- */
export const addProperty = async (propertyData) => {
  const colRef = collection(db, "properties");
  const docRef = await addDoc(colRef, {
    ...propertyData,
    createdAt: serverTimestamp(),
  });
  return { id: docRef.id };
};

/**
 * Get properties with flexible filters:
 * filters = {
 *   agentId,
 *   type,
 *   minPrice,
 *   maxPrice,
 *   sortBy, // e.g. 'price' or 'createdAt'
 *   sortOrder, // 'asc' | 'desc'
 *   limit
 * }
 */
export const getProperties = async (filters = {}) => {
  const colRef = collection(db, "properties");
  const constraints = [];

  if (filters.agentId) constraints.push(where("agentId", "==", filters.agentId));
  if (filters.type) constraints.push(where("type", "==", filters.type));
  if (filters.minPrice !== undefined) constraints.push(where("price", ">=", filters.minPrice));
  if (filters.maxPrice !== undefined) constraints.push(where("price", "<=", filters.maxPrice));

  // Sorting
  if (filters.sortBy) {
    constraints.push(orderBy(filters.sortBy, filters.sortOrder || "asc"));
  } else {
    constraints.push(orderBy("createdAt", "desc"));
  }

  if (filters.limit) constraints.push(limit(filters.limit));

  const qRef = query(colRef, ...constraints);
  const snap = await getDocs(qRef);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getProperty = async (id) => {
  const ref = doc(db, "properties", id);
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const getPropertyById = async (id) => {
  try {
    const propertyDoc = await getDoc(doc(db, 'properties', id));
    
    if (!propertyDoc.exists()) {
      return { success: false, error: 'Property not found' };
    }
    
    const propertyData = {
      id: propertyDoc.id,
      ...propertyDoc.data(),
      createdAt: propertyDoc.data().createdAt
    };
    
    return { success: true, data: propertyData };
  } catch (error) {
    console.error('Error getting property:', error);
    return { success: false, error };
  }
};

export const updateProperty = async (id, data) => {
  const ref = doc(db, "properties", id);
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
  return { success: true };
};

export const deleteProperty = async (id) => {
  const ref = doc(db, "properties", id);
  await deleteDoc(ref);
  return { success: true };
};

/* ---------------------------
   Leads
   --------------------------- */
export const createLead = async (leadData) => {
  try {
    const docRef = await addDoc(collection(db, 'leads'), {
      ...leadData,
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error creating lead:', error);
    return { success: false, error };
  }
};

/**
 * getLeads(filters)
 * filters = { agentId, customerId, limit }
 */
export const getLeads = async (filters = {}) => {
  const colRef = collection(db, "leads");
  const constraints = [];

  if (filters.agentId) constraints.push(where("agentId", "==", filters.agentId));
  if (filters.customerId) constraints.push(where("customerId", "==", filters.customerId));

  constraints.push(orderBy("createdAt", "desc"));

  if (filters.limit) constraints.push(limit(filters.limit));

  const qRef = query(colRef, ...constraints);
  const snap = await getDocs(qRef);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getLeadsByAgent = async (agentId) => {
  try {
    const leadsRef = collection(db, 'leads');
    const q = query(
      leadsRef, 
      where('agentId', '==', agentId),
      orderBy('createdAt', 'desc')
    );
    
    const snapshot = await getDocs(q);
    
    const leads = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return { success: true, data: leads };
  } catch (error) {
    console.error('Error getting agent leads:', error);
    return { success: false, error };
  }
};

export const getUserLeads = async (userId) => {
  try {
    const leadsRef = collection(db, 'leads');
    const q = query(
      leadsRef, 
      where('customerId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    const snapshot = await getDocs(q);
    
    const leads = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return { success: true, data: leads };
  } catch (error) {
    console.error('Error getting user leads:', error);
    return { success: false, error };
  }
};

export const updateLeadStatus = async (leadId, status) => {
  try {
    await updateDoc(doc(db, 'leads', leadId), {
      status,
      updatedAt: serverTimestamp()
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error updating lead status:', error);
    return { success: false, error };
  }
};

/* ---------------------------
   Chats (real-time)
   --------------------------- */

/**
 * createChat(participants)
 * participants = [agentId, customerId] or any user ids
 * If a chat between participants already exists, returns existing chatId.
 */
export const createChat = async (participants = []) => {
  if (!Array.isArray(participants) || participants.length < 2) {
    throw new Error("participants must be an array of at least 2 userIds");
  }

  // try find existing chat that has the same participants (simple check - looks for array-contains on first participant)
  const colRef = collection(db, "chats");
  const first = participants[0];
  const qRef = query(colRef, where("participants", "array-contains", first));
  const snap = await getDocs(qRef);

  // Try to find existing chat
  const existingChat = await getChatById(snap.docs[0]?.id);

  for (const d of snap.docs) {
    const data = d.data();
    // quick equality check: every participant in input is included in doc participants
    const docParts = data.participants || [];
    const allIncluded = participants.every((p) => docParts.includes(p));
    if (allIncluded && docParts.length === participants.length) {
      return { chatId: d.id, existing: true };
    }
  }

  // create new chat
  const docRef = await addDoc(colRef, {
    participants,
    createdAt: serverTimestamp(),
  });
  return { chatId: docRef.id, existing: false };
};

export const sendMessage = async (chatId, { senderId, text, meta = {} }) => {
  const colRef = collection(db, "chats", chatId, "messages");
  const docRef = await addDoc(colRef, {
    senderId,
    text,
    meta,
    createdAt: serverTimestamp(),
  });
  return { id: docRef.id };
};

export const getMessages = async (chatId) => {
  const qRef = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
  const snap = await getDocs(qRef);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

/**
 * subscribeToChatMessages(chatId, callback)
 * callback will receive array of messages on every update
 * Returns the unsubscribe function
 */
export const subscribeToChatMessages = (chatId, callback) => {
  const qRef = query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc"));
  const unsub = onSnapshot(
    qRef,
    (snapshot) => {
      const messages = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
      callback({ success: true, data: messages });
    },
    (err) => {
      callback({ success: false, error: err.message });
    }
  );
  return unsub;
};

/* ---------------------------
   User chats helper
   --------------------------- */
export const getUserChats = async (userId) => {
  const qRef = query(collection(db, "chats"), where("participants", "array-contains", userId));
  const snap = await getDocs(qRef);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getChatById = async (chatId) => {
  if (!chatId) return null;
  const ref = doc(db, "chats", chatId);
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const markChatAsRead = async (chatId, userId) => {
  const ref = doc(db, "chats", chatId);
  await updateDoc(ref, {
    [`unreadBy.${userId}`]: false,
    updatedAt: serverTimestamp()
  });
  return { success: true };
};

export const getChatsByUser = getUserChats;

/* ---------------------------
   Auth state listener
   --------------------------- */
export const onAuthStateChange = (callback) => {
  return onAuthStateChanged(auth, callback);
};

/* ---------------------------
   Favorites
   --------------------------- */
export const toggleFavorite = async (userId, propertyId) => {
  const ref = doc(db, "users", userId);
  const snap = await getDoc(ref);
  const favorites = snap.data()?.favorites || [];
  
  if (favorites.includes(propertyId)) {
    await updateDoc(ref, {
      favorites: favorites.filter(id => id !== propertyId)
    });
  } else {
    await updateDoc(ref, {
      favorites: [...favorites, propertyId]
    });
  }
  return { success: true };
};

export const getFavoriteProperties = async (userId) => {
  try {
    const favoritesRef = collection(db, 'favorites');
    const q = query(favoritesRef, where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    const favorites = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    return { success: true, data: favorites };
  } catch (error) {
    console.error('Error getting favorites:', error);
    return { success: false, error };
  }
};

/* ---------------------------
   Exports
   --------------------------- */
export { app, auth, db };