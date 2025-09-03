import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';

// Get all properties with optional filters
export const getProperties = async (filters = {}) => {
  try {
    // Start with a base query
    let propertiesQuery = collection(db, 'properties');
    
    // Build the query based on filters
    const constraints = [];
    
    if (filters.propertyType) {
      constraints.push(where('propertyType', '==', filters.propertyType));
    }
    
    if (filters.listingType) {
      constraints.push(where('listingType', '==', filters.listingType));
    }
    
    if (filters.city) {
      constraints.push(where('city', '==', filters.city));
    }
    
    if (filters.minPrice) {
      constraints.push(where('price', '>=', Number(filters.minPrice)));
    }
    
    if (filters.maxPrice) {
      constraints.push(where('price', '<=', Number(filters.maxPrice)));
    }
    
    if (filters.agentId) {
      constraints.push(where('agentId', '==', filters.agentId));
    }
    
    // Apply constraints to the query
    if (constraints.length > 0) {
      propertiesQuery = query(propertiesQuery, ...constraints);
    } else {
      // If no filters, order by most recent
      propertiesQuery = query(propertiesQuery, orderBy('createdAt', 'desc'));
    }
    
    // Execute the query
    const querySnapshot = await getDocs(propertiesQuery);
    
    // Transform the results
    const properties = querySnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));
    
    return { success: true, data: properties };
  } catch (error) {
    console.error('Error getting properties:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to fetch properties',
      data: [] // Return empty array to avoid undefined errors
    };
  }
};

// Get a single property by ID
export const getProperty = async (propertyId) => {
  try {
    const propertyDoc = await getDoc(doc(db, 'properties', propertyId));
    
    if (!propertyDoc.exists()) {
      return { 
        success: false, 
        error: 'Property not found',
        data: null
      };
    }
    
    return { 
      success: true, 
      data: {
        id: propertyDoc.id,
        ...propertyDoc.data()
      } 
    };
  } catch (error) {
    console.error('Error getting property:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to fetch property details',
      data: null
    };
  }
};

// Create a new property
export const createProperty = async (propertyData) => {
  try {
    // Add createdAt timestamp if not provided
    if (!propertyData.createdAt) {
      propertyData.createdAt = serverTimestamp();
    }
    
    const docRef = await addDoc(collection(db, 'properties'), propertyData);
    
    return { 
      success: true, 
      data: { 
        id: docRef.id,
        ...propertyData
      } 
    };
  } catch (error) {
    console.error('Error creating property:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to create property'
    };
  }
};

// Update an existing property
export const updateProperty = async (propertyId, propertyData) => {
  try {
    // Add updatedAt timestamp
    propertyData.updatedAt = serverTimestamp();
    
    await updateDoc(doc(db, 'properties', propertyId), propertyData);
    
    return { 
      success: true,
      data: {
        id: propertyId,
        ...propertyData
      }
    };
  } catch (error) {
    console.error('Error updating property:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to update property'
    };
  }
};

// Delete a property
export const deleteProperty = async (propertyId) => {
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
    
    return { success: true };
  } catch (error) {
    console.error('Error deleting property:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to delete property'
    };
  }
};

// Initialize sample properties if the database is empty
export const initializeProperties = async () => {
  try {
    // Check if properties already exist
    const propertiesQuery = query(collection(db, 'properties'));
    const querySnapshot = await getDocs(propertiesQuery);
    
    if (querySnapshot.size > 0) {
      // Properties already exist, do nothing
      return { success: true, message: 'Properties already initialized' };
    }
    
    // Sample properties data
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
    
    if (sampleProperties.length > 0) {
      // Add sample properties
      for (const property of sampleProperties) {
        await addDoc(collection(db, 'properties'), {
          ...property,
          createdAt: serverTimestamp()
        });
      }
    }
    
    return { success: true, message: 'Sample properties initialized' };
  } catch (error) {
    console.error('Error initializing properties:', error);
    return { 
      success: false, 
      error: error.message || 'Failed to initialize properties'
    };
  }
};

export default {
  getProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  initializeProperties
};
