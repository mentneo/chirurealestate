import { 
  collection, 
  addDoc, 
  getDocs, 
  getDoc, 
  doc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';

// Sample properties to add initially
const sampleProperties = [
  {
    title: "Modern Luxury Villa",
    description: "This stunning modern villa offers breathtaking views and luxury amenities including a private pool, home theater, and smart home features.",
    price: 1250000,
    address: "123 Ocean View Drive",
    city: "Miami",
    state: "FL",
    zipCode: "33101",
    bedrooms: 5,
    bathrooms: 4.5,
    squareFeet: 4200,
    propertyType: "house",
    listingType: "sale",
    features: ["Air Conditioning", "Pool", "Security System", "Garden", "Garage"],
    images: [
      "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTB8fGhvdXNlfGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60",
      "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTJ8fGhvdXNlfGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
    ],
    agentId: "system",
    agentName: "System Admin",
    createdAt: new Date().toISOString()
  },
  {
    title: "Downtown Luxury Apartment",
    description: "Spacious apartment in the heart of downtown with amazing city views, modern finishes, and access to premium building amenities.",
    price: 750000,
    address: "456 Central Avenue",
    city: "New York",
    state: "NY",
    zipCode: "10001",
    bedrooms: 2,
    bathrooms: 2,
    squareFeet: 1200,
    propertyType: "apartment",
    listingType: "sale",
    features: ["Air Conditioning", "Elevator", "Gym", "Doorman", "Laundry"],
    images: [
      "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8YXBhcnRtZW50fGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60",
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8YXBhcnRtZW50fGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
    ],
    agentId: "system",
    agentName: "System Admin",
    createdAt: new Date().toISOString()
  },
  {
    title: "Charming Suburban Home",
    description: "Beautiful family home in a quiet suburban neighborhood with great schools, updated kitchen, finished basement, and large backyard.",
    price: 450000,
    address: "789 Maple Street",
    city: "Chicago",
    state: "IL",
    zipCode: "60007",
    bedrooms: 4,
    bathrooms: 2.5,
    squareFeet: 2800,
    propertyType: "house",
    listingType: "sale",
    features: ["Air Conditioning", "Heating", "Parking", "Fireplace", "Basement"],
    images: [
      "https://images.unsplash.com/photo-1568605114967-8130f3a36994?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8aG91c2V8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=800&q=60",
      "https://images.unsplash.com/photo-1576941089067-2de3c901e126?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTV8fGhvdXNlfGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
    ],
    agentId: "system",
    agentName: "System Admin",
    createdAt: new Date().toISOString()
  },
  {
    title: "Luxury Beachfront Condo",
    description: "Stunning beachfront condo with panoramic ocean views, high-end finishes, and resort-style amenities in a prime location.",
    price: 899000,
    address: "101 Shoreline Drive",
    city: "San Diego",
    state: "CA",
    zipCode: "92109",
    bedrooms: 3,
    bathrooms: 2,
    squareFeet: 1800,
    propertyType: "condo",
    listingType: "sale",
    features: ["Air Conditioning", "Pool", "Gym", "Balcony", "Pets Allowed"],
    images: [
      "https://images.unsplash.com/photo-1669071192880-0a94316e6e09?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8YmVhY2glMjBjb25kb3xlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60",
      "https://images.unsplash.com/photo-1544984243-ec57ea16fe25?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTZ8fGJlYWNofGVufDB8fDB8fHww&auto=format&fit=crop&w=800&q=60"
    ],
    agentId: "system",
    agentName: "System Admin",
    createdAt: new Date().toISOString()
  },
  {
    title: "Modern Downtown Loft",
    description: "Industrial-style loft in a converted historic building with high ceilings, exposed brick, and modern amenities in a walkable area.",
    price: 3500,
    address: "222 Artist Way",
    city: "Austin",
    state: "TX",
    zipCode: "78701",
    bedrooms: 1,
    bathrooms: 1,
    squareFeet: 950,
    propertyType: "apartment",
    listingType: "rent",
    features: ["Air Conditioning", "Laundry", "Furnished", "Pets Allowed", "Elevator"],
    images: [
      "https://images.unsplash.com/photo-1536376072261-38c75010e6c9?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bG9mdHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60",
      "https://images.unsplash.com/photo-1505873242700-f289a29e1e0f?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8bG9mdHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60"
    ],
    agentId: "system",
    agentName: "System Admin",
    createdAt: new Date().toISOString()
  }
];

// Initialize properties collection with sample data (if empty)
export const initializeProperties = async () => {
  try {
    // Check if properties already exist
    const propertiesRef = collection(db, 'properties');
    const snapshot = await getDocs(propertiesRef);
    
    if (snapshot.empty) {
      console.log('No properties found, adding sample data');
      
      // Add sample properties
      for (const property of sampleProperties) {
        await addDoc(collection(db, 'properties'), {
          ...property,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      
      console.log('Sample properties added successfully');
      return { success: true };
    } else {
      console.log('Properties already exist, skipping initialization');
      return { success: true };
    }
  } catch (error) {
    console.error('Error initializing properties:', error);
    return { success: false, error };
  }
};

// Get all properties with optional filters
export const getProperties = async (filters = {}) => {
  try {
    const propertiesRef = collection(db, 'properties');
    
    // Build query based on filters
    let propertyQuery = query(propertiesRef);
    
    if (filters.agentId) {
      propertyQuery = query(propertyQuery, where('agentId', '==', filters.agentId));
    }
    
    if (filters.propertyType) {
      propertyQuery = query(propertyQuery, where('propertyType', '==', filters.propertyType));
    }
    
    if (filters.listingType) {
      propertyQuery = query(propertyQuery, where('listingType', '==', filters.listingType));
    }
    
    if (filters.minPrice && filters.maxPrice) {
      propertyQuery = query(
        propertyQuery, 
        where('price', '>=', Number(filters.minPrice)),
        where('price', '<=', Number(filters.maxPrice))
      );
    } else if (filters.minPrice) {
      propertyQuery = query(propertyQuery, where('price', '>=', Number(filters.minPrice)));
    } else if (filters.maxPrice) {
      propertyQuery = query(propertyQuery, where('price', '<=', Number(filters.maxPrice)));
    }
    
    if (filters.city) {
      propertyQuery = query(propertyQuery, where('city', '==', filters.city));
    }
    
    // Add sorting
    if (filters.sortBy) {
      const sortDirection = filters.sortDir === 'desc' ? 'desc' : 'asc';
      propertyQuery = query(propertyQuery, orderBy(filters.sortBy, sortDirection));
    } else {
      // Default sort by createdAt in descending order (newest first)
      propertyQuery = query(propertyQuery, orderBy('createdAt', 'desc'));
    }
    
    // Add limit if specified
    if (filters.limit) {
      propertyQuery = query(propertyQuery, limit(Number(filters.limit)));
    }
    
    const snapshot = await getDocs(propertyQuery);
    
    const properties = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt ? doc.data().createdAt.toDate() : new Date(),
      updatedAt: doc.data().updatedAt ? doc.data().updatedAt.toDate() : new Date()
    }));
    
    return { success: true, data: properties };
  } catch (error) {
    console.error('Error getting properties:', error);
    return { success: false, error };
  }
};

// Get a single property by ID
export const getPropertyById = async (propertyId) => {
  try {
    const propertyDoc = await getDoc(doc(db, 'properties', propertyId));
    
    if (!propertyDoc.exists()) {
      return { success: false, error: 'Property not found' };
    }
    
    const propertyData = {
      id: propertyDoc.id,
      ...propertyDoc.data(),
      createdAt: propertyDoc.data().createdAt ? propertyDoc.data().createdAt.toDate() : new Date(),
      updatedAt: propertyDoc.data().updatedAt ? propertyDoc.data().updatedAt.toDate() : new Date()
    };
    
    return { success: true, data: propertyData };
  } catch (error) {
    console.error('Error getting property:', error);
    return { success: false, error };
  }
};

// Add a new property
export const addProperty = async (propertyData) => {
  try {
    const docRef = await addDoc(collection(db, 'properties'), {
      ...propertyData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error('Error adding property:', error);
    return { success: false, error };
  }
};

// Update a property
export const updateProperty = async (propertyId, propertyData) => {
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      ...propertyData,
      updatedAt: serverTimestamp()
    });
    
    return { success: true };
  } catch (error) {
    console.error('Error updating property:', error);
    return { success: false, error };
  }
};

// Delete a property
export const deleteProperty = async (propertyId) => {
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
    return { success: true };
  } catch (error) {
    console.error('Error deleting property:', error);
    return { success: false, error };
  }
};

export default {
  initializeProperties,
  getProperties,
  getPropertyById,
  addProperty,
  updateProperty,
  deleteProperty
};
