import React, { useState, useEffect } from 'react';
import { getProperties } from '../services/firebase';
import { Link } from 'react-router-dom';

// Simple fallback component that doesn't rely on Material UI or other complex components
const PropertyList = ({ limit = 3, showTitle = true }) => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        console.log('PropertyList: Fetching properties...');
        
        // Get properties
        const fetchedProperties = await getProperties({ limit });
        
        if (!fetchedProperties || !Array.isArray(fetchedProperties)) {
          throw new Error('Invalid properties data');
        }
        
        console.log(`PropertyList: Fetched ${fetchedProperties.length} properties`);
        setProperties(fetchedProperties);
        setError(null);
      } catch (err) {
        console.error('PropertyList: Error fetching properties:', err);
        setError('Could not load properties');
        
        // Use fallback data
        setProperties([
          {
            id: 'fallback1',
            title: 'Modern Villa',
            price: 750000,
            images: ['https://images.unsplash.com/photo-1580587771525-78b9dba3b914?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'],
            location: 'Beverly Hills, CA'
          },
          {
            id: 'fallback2',
            title: 'Downtown Apartment',
            price: 350000,
            images: ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'],
            location: 'New York, NY'
          },
          {
            id: 'fallback3',
            title: 'Family Home',
            price: 450000,
            images: ['https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3'],
            location: 'Chicago, IL'
          }
        ]);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, [limit]);

  const formatPrice = (price) => {
    if (!price && price !== 0) return 'Price on request';
    return `$${price.toLocaleString('en-US')}`;
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        {showTitle && <h2 className="text-2xl font-semibold mb-6 text-center">Properties</h2>}
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4">Loading properties...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      {showTitle && <h2 className="text-2xl font-semibold mb-6 text-center">Featured Properties</h2>}
      
      {error && (
        <div className="bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 mb-6">
          <p>{error}</p>
          <p className="mt-2 text-sm">Showing sample properties instead.</p>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {properties.map(property => (
          <div key={property.id} className="bg-white rounded-lg shadow overflow-hidden">
            <Link to={`/property/${property.id}`}>
              <img 
                src={property.images && property.images[0] ? property.images[0] : 'https://via.placeholder.com/400x300?text=No+Image'} 
                alt={property.title} 
                className="w-full h-56 object-cover"
                onError={(e) => {
                  e.target.src = 'https://via.placeholder.com/400x300?text=Error+Loading+Image';
                }}
              />
            </Link>
            <div className="p-4">
              <h3 className="text-xl font-semibold">{property.title}</h3>
              <p className="text-gray-600 mb-2">{property.location}</p>
              <p className="text-blue-600 font-bold text-xl">{formatPrice(property.price)}</p>
              <div className="mt-4">
                <Link 
                  to={`/property/${property.id}`}
                  className="inline-block bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded"
                >
                  View Details
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PropertyList;
