import React, { useState, useEffect } from 'react';
import { getProperties } from '../services/firebase';
import PropertyCard from './PropertyCard';
import { CircularProgress, Alert } from '@mui/material';

const FeaturedProperties = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        // Get featured properties (excluding Land type)
        const fetchedProperties = await getProperties({ 
          limit: 3,
          sortBy: 'createdAt',
          sortOrder: 'desc'
        });

        // Filter out properties with type "Land" and ensure we have all required fields
        const validProperties = fetchedProperties.filter(p => 
          p.type !== 'Land' && 
          p.title && 
          p.price && 
          p.images && 
          p.images.length > 0
        );

        if (validProperties.length === 0) {
          console.warn('No valid properties found, using all properties');
          setProperties(fetchedProperties.slice(0, 3));
        } else {
          setProperties(validProperties.slice(0, 3));
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching properties:', err);
        setError('Failed to load properties. Please try again later.');
        // Still set some properties if we have mock data
        setProperties([]);
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto py-12">
        <h2 className="text-3xl font-semibold text-center mb-8">Featured Properties</h2>
        <div className="flex justify-center items-center py-10">
          <CircularProgress />
          <p className="ml-3 text-gray-600">Loading properties...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-12">
        <h2 className="text-3xl font-semibold text-center mb-8">Featured Properties</h2>
        <Alert severity="error" className="mb-4">{error}</Alert>
        <p className="text-center text-gray-600">
          We're having trouble loading properties right now. Please check back later.
        </p>
      </div>
    );
  }

  if (properties.length === 0) {
    return (
      <div className="container mx-auto py-12">
        <h2 className="text-3xl font-semibold text-center mb-8">Featured Properties</h2>
        <p className="text-center text-gray-600">No properties available at this time.</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-12">
      <h2 className="text-3xl font-semibold text-center mb-8">Featured Properties</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {properties.map((property) => (
          <PropertyCard key={property.id} property={property} />
        ))}
      </div>
    </div>
  );
};

export default FeaturedProperties;
