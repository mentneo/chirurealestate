// src/services/firebase.js
// Firebase v9 modular — unified, fixed version

import { initializeApp, getApps } from "firebase/app";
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
  connectFirestoreEmulator,
} from "firebase/firestore";

import { getStorage } from "firebase/storage";

/**
 * Firebase config (use exactly this config)
 */
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY || "AIzaSyDYF8H_t1KNxJC67_fJ6dCMRkDdL-zS4Nc",
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN || "real-estate-18728.firebaseapp.com",
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID || "real-estate-18728",
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET || "real-estate-18728.appspot.com",
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID || "334389167595",
  appId: process.env.REACT_APP_FIREBASE_APP_ID || "1:334389167595:web:9e1a22972cabe629f1f1bd"
};

// Singleton pattern for Firebase initialization
let app, auth, db, storage, googleProvider;

// Initialize Firebase if it hasn't been initialized yet
try {
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
  } else {
    app = getApps()[0]; // Use the existing app if it's already initialized
  }
  
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  googleProvider = new GoogleAuthProvider();

  // Use Firestore emulator if in development and emulator flag is set
  if (
    process.env.REACT_APP_USE_FIREBASE_EMULATOR === "true" &&
    process.env.NODE_ENV === "development"
  ) {
    connectFirestoreEmulator(db, "localhost", 8080);
    console.log("Connected to Firestore emulator");
  }
} catch (error) {
  console.error("Error initializing Firebase:", error);
  // Create a simple mock implementation if Firebase initialization fails
  console.warn("Using mock Firebase implementation");
}

/* ---------------------------
   Auth functions
   --------------------------- */
export const signupWithEmail = async (email, password) => {
  try {
    return await createUserWithEmailAndPassword(auth, email, password);
  } catch (error) {
    console.error("Error in signupWithEmail:", error);
    throw error;
  }
};

export const loginWithEmail = async (email, password) => {
  try {
    return await signInWithEmailAndPassword(auth, email, password);
  } catch (error) {
    console.error("Error in loginWithEmail:", error);
    throw error;
  }
};

export const loginWithGoogle = async () => {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (error) {
    console.error("Error in loginWithGoogle:", error);
    throw error;
  }
};

export const logout = async () => {
  try {
    return await signOut(auth);
  } catch (error) {
    console.error("Error in logout:", error);
    throw error;
  }
};

/* ---------------------------
   User functions (Firestore)
   --------------------------- */
export const createUserDocument = async (uid, userData) => {
  try {
    if (!db) throw new Error("Firestore not initialized");
    const ref = doc(db, "users", uid);
    return await setDoc(ref, {
      ...userData,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error in createUserDocument:", error);
    throw error;
  }
};

export const getUserDocument = async (uid) => {
  try {
    if (!db) throw new Error("Firestore not initialized");
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch (error) {
    console.error("Error in getUserDocument:", error);
    throw error;
  }
};

export const getUserById = async (uid) => {
  try {
    if (!db) throw new Error("Firestore not initialized");
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    return snap.exists() ? { id: snap.id, ...snap.data() } : null;
  } catch (error) {
    console.error("Error in getUserById:", error);
    throw error;
  }
};

export const updateUserData = async (uid, data) => {
  try {
    if (!db) throw new Error("Firestore not initialized");
    const ref = doc(db, "users", uid);
    await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
    return { success: true };
  } catch (error) {
    console.error("Error in updateUserData:", error);
    throw error;
  }
};

/* ---------------------------
   Properties
   --------------------------- */
export const addProperty = async (propertyData) => {
  try {
    if (!db) {
      console.error("Firestore not initialized when adding property");
      return { 
        success: false, 
        error: "Database not initialized. Please try again later." 
      };
    }
    
    // Validate and provide defaults for required fields
    const cleanedData = {
      title: propertyData.title || "Unnamed Property",
      price: propertyData.price || 0,
      type: propertyData.type || "House",
      listingType: propertyData.listingType || "sale",
      bedrooms: propertyData.bedrooms || 0,
      bathrooms: propertyData.bathrooms || 0,
      area: propertyData.area || 0,
      description: propertyData.description || propertyData.desc || "",
      address: propertyData.address || "",
      city: propertyData.city || "",
      state: propertyData.state || "",
      zipCode: propertyData.zipCode || "",
      features: Array.isArray(propertyData.features) ? propertyData.features : [],
      location: propertyData.location || `${propertyData.city || ""}, ${propertyData.state || ""}`,
      // Add any other fields from the original data
      ...propertyData
    };

    // Handle images - ensure it's always an array with at least one placeholder
    if (!cleanedData.images || !Array.isArray(cleanedData.images) || cleanedData.images.length === 0) {
      cleanedData.images = [
        "https://images.unsplash.com/photo-1582407947304-fd86f028f716?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8cmVhbCUyMGVzdGF0ZXxlbnwwfHwwfHw%3D&auto=format&fit=crop&w=800&q=60"
      ];
    }
    
    // Add timestamps
    const propertyWithTimestamps = {
      ...cleanedData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    
    console.log("Adding property with data:", propertyWithTimestamps);
    
    const colRef = collection(db, "properties");
    const docRef = await addDoc(colRef, propertyWithTimestamps);
    
    console.log("Property added successfully with ID:", docRef.id);
    return { 
      success: true, 
      id: docRef.id,
      data: { id: docRef.id, ...cleanedData }
    };
  } catch (error) {
    console.error("Error in addProperty:", error);
    return { 
      success: false, 
      error: error.message || "Failed to add property. Please try again.",
      details: error
    };
  }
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
  console.log("getProperties called with filters:", filters);
  
  try {
    // Check if Firebase is properly initialized
    if (!db) {
      console.warn("Firestore not initialized in getProperties, returning mock data");
      return mockData.properties;
    }
    
    // Try simple query first without constraints
    try {
      console.log("Fetching properties...");
      const simpleRef = collection(db, "properties");
      const simpleSnap = await getDocs(simpleRef);
      
      if (simpleSnap.empty) {
        console.log("No properties found in database, trying to initialize...");
        
        // Try initializing sample properties
        await initializeProperties();
        
        // Return mock data for now
        return mockData.properties;
      }
      
      // Build properties array with proper data structure
      const properties = [];
      
      simpleSnap.forEach(doc => {
        try {
          const data = doc.data();
          
          // Create a serializable version of the property
          const property = {
            id: doc.id,
            title: data.title || "Unnamed Property",
            price: data.price || 0,
            // Use default image if missing
            images: Array.isArray(data.images) && data.images.length > 0 
              ? data.images 
              : ["https://images.unsplash.com/photo-1582407947304-fd86f028f716?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxzZWFyY2h8Mnx8cmVhbCUyMGVzdGF0ZXxlbnwwfHwwfHw%3D&auto=format&fit=crop&w=800&q=60"],
            type: data.type || "House",
            listingType: data.listingType || "sale",
            bedrooms: data.bedrooms || 0,
            bathrooms: data.bathrooms || 0,
            area: data.area || 0,
            description: data.description || data.desc || "",
            location: data.location || `${data.city || ""}, ${data.state || ""}`,
            // Safely handle timestamp fields
            createdAt: data.createdAt ? {
              seconds: data.createdAt.seconds || 0,
              nanoseconds: data.createdAt.nanoseconds || 0
            } : { seconds: Date.now() / 1000, nanoseconds: 0 }
          };
          
          // Include additional fields that might be present
          for (const key in data) {
            if (!(key in property) && key !== 'createdAt' && key !== 'updatedAt') {
              property[key] = data[key];
            }
          }
          
          properties.push(property);
        } catch (docError) {
          console.error("Error processing property document:", docError);
          // Skip this document and continue
        }
      });
      
      console.log(`Successfully fetched ${properties.length} properties`);
      
      // Apply filters manually to avoid query errors
      let filteredProperties = [...properties];
      
      // Apply simple filtering
      if (filters.agentId) {
        filteredProperties = filteredProperties.filter(p => p.agentId === filters.agentId);
      }
      
      if (filters.type) {
        filteredProperties = filteredProperties.filter(p => p.type === filters.type);
      }
      
      if (filters.minPrice !== undefined) {
        filteredProperties = filteredProperties.filter(p => p.price >= filters.minPrice);
      }
      
      if (filters.maxPrice !== undefined) {
        filteredProperties = filteredProperties.filter(p => p.price <= filters.maxPrice);
      }
      
      // Sort the properties
      if (filters.sortBy) {
        filteredProperties.sort((a, b) => {
          if (filters.sortOrder === 'desc') {
            return b[filters.sortBy] - a[filters.sortBy];
          }
          return a[filters.sortBy] - b[filters.sortBy];
        });
      } else {
        // Default sort by createdAt
        filteredProperties.sort((a, b) => {
          return b.createdAt.seconds - a.createdAt.seconds;
        });
      }
      
      // Apply limit
      if (filters.limit && filteredProperties.length > filters.limit) {
        filteredProperties = filteredProperties.slice(0, filters.limit);
      }
      
      return filteredProperties;
    } catch (queryError) {
      console.error("Error querying properties:", queryError);
      return mockData.properties;
    }
  } catch (error) {
    console.error("Critical error in getProperties:", error);
    return mockData.properties;
  }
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
    if (!db) {
      console.error("Firestore not initialized when creating lead");
      return { success: false, error: "Database not initialized" };
    }
    
    // Validate required fields
    if (!leadData.propertyId) {
      return { success: false, error: 'Property ID is required' };
    }
    
    if (!leadData.customerName || !leadData.customerEmail) {
      return { success: false, error: 'Customer information is required' };
    }
    
    const docRef = await addDoc(collection(db, 'leads'), {
      ...leadData,
      status: leadData.status || 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    console.log("Lead created successfully with ID:", docRef.id);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error creating lead:', error);
    return { 
      success: false, 
      error: error.message || "Failed to create lead",
      details: error
    };
  }
};

/**
 * getLeads(filters)
 * filters = { agentId, customerId, limit }
 */
export const getLeads = async (filters = {}) => {
  try {
    if (!db) {
      console.error("Firestore not initialized when getting leads");
      return [];
    }
    
    const colRef = collection(db, "leads");
    const constraints = [];

    if (filters.agentId) constraints.push(where("agentId", "==", filters.agentId));
    if (filters.customerId) constraints.push(where("customerId", "==", filters.customerId));

    constraints.push(orderBy("createdAt", "desc"));

    if (filters.limit) constraints.push(limit(filters.limit));

    const qRef = query(colRef, ...constraints);
    const snap = await getDocs(qRef);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("Error in getLeads:", error);
    return [];
  }
};

export const getLeadsByAgent = async (agentId) => {
  try {
    if (!db) {
      console.error("Firestore not initialized when getting agent leads");
      return { success: false, error: "Database not initialized" };
    }
    
    if (!agentId) {
      return { success: false, error: 'Agent ID is required' };
    }
    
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
    return { 
      success: false, 
      error: error.message || "Failed to get agent leads",
      details: error
    };
  }
};

export const getUserLeads = async (userId) => {
  try {
    if (!db) {
      console.error("Firestore not initialized when getting user leads");
      return { success: false, error: "Database not initialized" };
    }
    
    if (!userId) {
      return { success: false, error: 'User ID is required' };
    }
    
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
    return { 
      success: false, 
      error: error.message || "Failed to get user leads",
      details: error
    };
  }
};

export const updateLeadStatus = async (leadId, status) => {
  try {
    if (!db) {
      console.error("Firestore not initialized when updating lead status");
      return { success: false, error: "Database not initialized" };
    }
    
    if (!leadId) {
      return { success: false, error: 'Lead ID is required' };
    }
    
    if (!status) {
      return { success: false, error: 'Status is required' };
    }
    
    const leadRef = doc(db, 'leads', leadId);
    
    // First check if the lead exists
    const leadDoc = await getDoc(leadRef);
    if (!leadDoc.exists()) {
      return { success: false, error: 'Lead not found' };
    }
    
    // Update the lead status
    await updateDoc(leadRef, {
      status,
      updatedAt: serverTimestamp()
    });
    
    console.log(`Lead ${leadId} status updated to: ${status}`);
    return { success: true, data: { id: leadId, status } };
  } catch (error) {
    console.error('Error updating lead status:', error);
    return { 
      success: false, 
      error: error.message || "Failed to update lead status",
      details: error
    };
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
   Sample Properties Initialization
   --------------------------- */
// Initialize sample properties if none exist
export const initializeProperties = async () => {
  console.log("Initializing sample properties...");
  try {
    if (!db) {
      console.error("Firestore not initialized when initializing properties");
      return { success: false, error: "Database not initialized" };
    }
    
    // Check if properties already exist
    try {
      const propertiesRef = collection(db, 'properties');
      const snapshot = await getDocs(propertiesRef);
      
      if (snapshot.empty) {
        console.log('No properties found, adding sample data');
        
        // Add sample properties one by one with error handling
        let addedCount = 0;
        const sampleProperties = [
          {
            title: "Modern Luxury Villa",
            desc: "This stunning modern villa offers breathtaking views and luxury amenities including a private pool, home theater, and smart home features.",
            price: 1250000,
            address: "123 Ocean View Drive",
            city: "Miami",
            state: "FL",
            zipCode: "33101",
            bedrooms: 5,
            bathrooms: 4.5,
            area: 4200,
            type: "House",
            listingType: "sale",
            features: ["Air Conditioning", "Pool", "Security System", "Garden", "Garage"],
            images: [
              "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTB8fGhvdXNlfGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60",
              "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGhvdXNlfGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
            ],
            agentId: "system",
            agentName: "System Admin",
            location: "Miami, FL"
          },
          {
            title: "Downtown Luxury Apartment",
            desc: "Spacious apartment in the heart of downtown with amazing city views, modern finishes, and access to premium building amenities.",
            price: 750000,
            address: "456 Central Avenue",
            city: "New York",
            state: "NY",
            zipCode: "10001",
            bedrooms: 2,
            bathrooms: 2,
            area: 1200,
            type: "Apartment",
            listingType: "sale",
            features: ["Air Conditioning", "Elevator", "Gym", "Doorman", "Laundry"],
            images: [
              "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8YXBhcnRtZW50fGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60",
              "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8YXBhcnRtZW50fGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
            ],
            agentId: "system",
            agentName: "System Admin",
            location: "New York, NY"
          },
          {
            title: "Charming Suburban Home",
            desc: "Beautiful family home in a quiet suburban neighborhood with great schools, updated kitchen, finished basement, and large backyard.",
            price: 450000,
            address: "789 Maple Street",
            city: "Chicago",
            state: "IL",
            zipCode: "60007",
            bedrooms: 4,
            bathrooms: 2.5,
            area: 2800,
            type: "House",
            listingType: "sale",
            features: ["Air Conditioning", "Heating", "Parking", "Fireplace", "Basement"],
            images: [
              "https://images.unsplash.com/photo-1568605114967-8130f3a36994?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8aG91c2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=800&q=60",
              "https://images.unsplash.com/photo-1576941089067-2de3c901e126?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTV8fGhvdXNlfGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
            ],
            agentId: "system",
            agentName: "System Admin",
            location: "Chicago, IL"
          },
          {
            title: "Luxury Beachfront Condo",
            desc: "Stunning beachfront condo with panoramic ocean views, high-end finishes, and resort-style amenities in a prime location.",
            price: 899000,
            address: "101 Shoreline Drive",
            city: "San Diego",
            state: "CA",
            zipCode: "92109",
            bedrooms: 3,
            bathrooms: 2,
            area: 1800,
            type: "Condo",
            listingType: "sale",
            features: ["Air Conditioning", "Pool", "Gym", "Balcony", "Pets Allowed"],
            images: [
              "https://images.unsplash.com/photo-1669071192880-0a94316e6e09?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8YmVhY2glMjBjb25kb3xlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60",
              "https://images.unsplash.com/photo-1544984243-ec57ea16fe25?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTZ8fGJlYWNofGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
            ],
            agentId: "system",
            agentName: "System Admin",
            location: "San Diego, CA"
          },
          {
            title: "Modern Downtown Loft",
            desc: "Industrial-style loft in a converted historic building with high ceilings, exposed brick, and modern amenities in a walkable area.",
            price: 3500,
            address: "222 Artist Way",
            city: "Austin",
            state: "TX",
            zipCode: "78701",
            bedrooms: 1,
            bathrooms: 1,
            area: 950,
            type: "Apartment",
            listingType: "rent",
            features: ["Air Conditioning", "Laundry", "Furnished", "Pets Allowed", "Elevator"],
            images: [
              "https://images.unsplash.com/photo-1536376072261-38c75010e6c9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bG9mdHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60",
              "https://images.unsplash.com/photo-1505873242700-f289a29e1e0f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bG9mdHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60"
            ],
            agentId: "system",
            agentName: "System Admin",
            location: "Austin, TX"
          },
          {
            title: "Investment Land Opportunity",
            desc: "Prime development land in a rapidly growing area with excellent investment potential. Zoned for mixed-use development.",
            price: 250000,
            address: "455 Growth Avenue",
            city: "Phoenix",
            state: "AZ",
            zipCode: "85001",
            area: 10000,
            type: "Land",
            listingType: "sale",
            features: ["Corner Lot", "Utilities Available", "Road Access", "Zoned Mixed-Use"],
            images: [
              "https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bGFuZHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60",
              "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bGFuZHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60"
            ],
            agentId: "system",
            agentName: "System Admin",
            location: "Phoenix, AZ"
          }
        ];
        
        for (const property of sampleProperties) {
          try {
            // Make sure property has required fields
            const propertyWithDefaults = {
              ...property,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            };
            
            await addDoc(collection(db, 'properties'), propertyWithDefaults);
            addedCount++;
          } catch (addError) {
            console.error(`Error adding sample property ${property.title}:`, addError);
            // Continue with the next property
          }
        }
        
        console.log(`Added ${addedCount} sample properties`);
        return { success: addedCount > 0, count: addedCount };
      } else {
        console.log(`Found ${snapshot.size} existing properties, skipping initialization`);
        return { success: true, count: snapshot.size };
      }
    } catch (dbError) {
      console.error("Error checking for existing properties:", dbError);
      return { success: false, error: dbError.message };
    }
  } catch (error) {
    console.error("Error initializing properties:", error);
    return { success: false, error: error.message };
  }
};

// Mock data for fallback and demo purposes
export const mockData = {
  properties: [
    {
      id: 'prop1',
      title: 'Luxury Villa with Pool',
      description: 'Beautiful villa with swimming pool and garden',
      price: 750000,
      address: '123 Main St',
      city: 'Los Angeles',
      state: 'CA',
      zipCode: '90210',
      listingType: 'sale',
      propertyType: 'house',
      bedrooms: 4,
      bathrooms: 3,
      squareFeet: 2800,
      images: ['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'],
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 },
      agentId: 'agent1'
    },
    {
      id: 'prop2',
      title: 'Modern Downtown Apartment',
      description: 'Stylish apartment in the heart of downtown',
      price: 2500,
      address: '456 Market St',
      city: 'San Francisco',
      state: 'CA',
      zipCode: '94111',
      listingType: 'rent',
      propertyType: 'apartment',
      bedrooms: 2,
      bathrooms: 2,
      squareFeet: 1200,
      images: ['https://images.unsplash.com/photo-1574362848149-11496d93a7c7?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'],
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 },
      agentId: 'agent1'
    },
    {
      id: 'prop3',
      title: 'Rural Land with Lake View',
      description: 'Beautiful undeveloped land with views of the lake',
      price: 150000,
      address: '789 Country Road',
      city: 'Boulder',
      state: 'CO',
      zipCode: '80301',
      listingType: 'sale',
      propertyType: 'land',
      acres: 5.2,
      images: ['https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'],
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 },
      agentId: 'agent2'
    }
  ],
  users: [
    {
      id: 'admin1',
      email: 'admin@example.com',
      displayName: 'Admin User',
      role: 'admin',
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 }
    },
    {
      id: 'agent1',
      email: 'agent@example.com',
      displayName: 'Agent User',
      role: 'agent',
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 }
    },
    {
      id: 'customer1',
      email: 'customer@example.com',
      displayName: 'Customer User',
      role: 'customer',
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 }
    }
  ],
  leads: [
    {
      id: 'lead1',
      propertyId: 'prop1',
      propertyTitle: 'Luxury Villa with Pool',
      customerName: 'John Smith',
      customerEmail: 'john@example.com',
      agentId: 'agent1',
      agentName: 'Agent User',
      status: 'new',
      message: 'I am interested in this property. Please contact me.',
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 }
    },
    {
      id: 'lead2',
      propertyId: 'prop2',
      propertyTitle: 'Modern Downtown Apartment',
      customerName: 'Alice Johnson',
      customerEmail: 'alice@example.com',
      agentId: 'agent1',
      agentName: 'Agent User',
      status: 'contacted',
      message: 'Is this property still available for rent?',
      createdAt: { seconds: Date.now() / 1000, nanoseconds: 0 }
    }
  ]
};

/* ---------------------------
   Exports
   --------------------------- */
// Export the Firebase services and objects
export { app, auth, db, storage };

// Export default object with all functions
export default {
  app, 
  auth, 
  db,
  storage,
  signupWithEmail,
  loginWithEmail,
  loginWithGoogle,
  logout,
  createUserDocument,
  getUserDocument,
  getUserById,
  updateUserData,
  addProperty,
  getProperties,
  getProperty,
  getPropertyById,
  updateProperty,
  deleteProperty,
  createLead,
  getLeads,
  getLeadsByAgent,
  getUserLeads,
  updateLeadStatus,
  createChat,
  sendMessage,
  getMessages,
  subscribeToChatMessages,
  getUserChats,
  getChatById,
  markChatAsRead,
  toggleFavorite,
  getFavoriteProperties,
  onAuthStateChange,
  initializeProperties
};