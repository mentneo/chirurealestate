import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getProperties, initializeProperties } from '../services/propertyService';
import { useAuth } from '../contexts/AuthContext';

const Home = () => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    propertyType: '',
    listingType: '',
    minPrice: '',
    maxPrice: '',
    city: ''
  });
  
  const { currentUser, userRole } = useAuth();
  
  useEffect(() => {
    const loadProperties = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Initialize sample properties if none exist
        await initializeProperties();
        
        // Get all properties
        const result = await getProperties();
        
        if (result.success) {
          setProperties(result.data);
        } else {
          console.error('Failed to load properties:', result.error);
          setError(result.error || 'Failed to load properties');
          setProperties([]); // Set empty array to avoid undefined errors
        }
      } catch (err) {
        console.error('Error loading properties:', err);
        setError('An error occurred while loading properties. Please try again.');
        setProperties([]); // Set empty array to avoid undefined errors
      } finally {
        setLoading(false);
      }
    };
    
    loadProperties();
  }, []);
  
  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters({ ...filters, [name]: value });
  };
  
  const applyFilters = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const activeFilters = Object.fromEntries(
        Object.entries(filters).filter(([_, value]) => value !== '')
      );
      
      const result = await getProperties(activeFilters);
      
      if (result.success) {
        setProperties(result.data);
      } else {
        console.error('Failed to apply filters:', result.error);
        setError(result.error || 'Failed to apply filters');
      }
    } catch (err) {
      console.error('Error applying filters:', err);
      setError('An error occurred while filtering properties');
    } finally {
      setLoading(false);
    }
  };
  
  const resetFilters = async () => {
    setFilters({
      propertyType: '',
      listingType: '',
      minPrice: '',
      maxPrice: '',
      city: ''
    });
    
    try {
      setLoading(true);
      setError(null);
      
      const result = await getProperties();
      
      if (result.success) {
        setProperties(result.data);
      } else {
        console.error('Failed to reset filters:', result.error);
        setError(result.error || 'Failed to reset filters');
      }
    } catch (err) {
      console.error('Error resetting filters:', err);
      setError('An error occurred while resetting filters');
    } finally {
      setLoading(false);
    }
  };
  
  // Format price with commas
  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };
  
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4 md:mb-0">Available Properties</h1>
        
        {(userRole === 'admin' || userRole === 'agent') && (
          <Link 
            to="/property/add" 
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition duration-200"
          >
            Add New Property
          </Link>
        )}
      </div>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}
      
      {/* Filters */}
      <div className="bg-white shadow-md rounded-lg p-4 mb-8">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Filter Properties</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Property Type */}
          <div>
            <label htmlFor="propertyType" className="block text-sm font-medium text-gray-700 mb-1">
              Property Type
            </label>
            <select
              id="propertyType"
              name="propertyType"
              value={filters.propertyType}
              onChange={handleFilterChange}
              className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">All Types</option>
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="condo">Condo</option>
              <option value="townhouse">Townhouse</option>
              <option value="land">Land</option>
              <option value="commercial">Commercial</option>
            </select>
          </div>
          
          {/* Listing Type */}
          <div>
            <label htmlFor="listingType" className="block text-sm font-medium text-gray-700 mb-1">
              Listing Type
            </label>
            <select
              id="listingType"
              name="listingType"
              value={filters.listingType}
              onChange={handleFilterChange}
              className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            >
              <option value="">All Listings</option>
              <option value="sale">For Sale</option>
              <option value="rent">For Rent</option>
            </select>
          </div>
          
          {/* Price Range */}
          <div>
            <label htmlFor="minPrice" className="block text-sm font-medium text-gray-700 mb-1">
              Min Price
            </label>
            <input
              type="number"
              id="minPrice"
              name="minPrice"
              value={filters.minPrice}
              onChange={handleFilterChange}
              placeholder="Min $"
              className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          
          <div>
            <label htmlFor="maxPrice" className="block text-sm font-medium text-gray-700 mb-1">
              Max Price
            </label>
            <input
              type="number"
              id="maxPrice"
              name="maxPrice"
              value={filters.maxPrice}
              onChange={handleFilterChange}
              placeholder="Max $"
              className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
          
          {/* City */}
          <div>
            <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">
              City
            </label>
            <input
              type="text"
              id="city"
              name="city"
              value={filters.city}
              onChange={handleFilterChange}
              placeholder="City"
              className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
        </div>
        
        <div className="mt-4 flex justify-end space-x-3">
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Reset
          </button>
          <button
            type="button"
            onClick={applyFilters}
            className="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            Apply Filters
          </button>
        </div>
      </div>
      
      {/* Property Grid */}
      {properties.length === 0 && !loading && !error ? (
        <div className="text-center py-8">
          <p className="text-gray-500">No properties found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {properties.map(property => (
            <div key={property.id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
              <div className="relative h-48">
                <img 
                  src={property.images && property.images.length > 0 
                    ? property.images[0] 
                    : 'https://via.placeholder.com/600x400?text=No+Image'
                  } 
                  alt={property.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-0 right-0 bg-blue-600 text-white px-3 py-1 m-2 rounded-md text-sm font-semibold">
                  {property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                </div>
              </div>
              
              <div className="p-4">
                <h3 className="text-xl font-semibold text-gray-900 mb-2 truncate">{property.title}</h3>
                
                <div className="flex items-center text-gray-600 mb-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="truncate">{`${property.address}, ${property.city}, ${property.state}`}</span>
                </div>
                
                <p className="text-gray-600 mb-4 line-clamp-2">{property.description}</p>
                
                <div className="flex justify-between items-center mb-3">
                  <div className="text-2xl font-bold text-blue-600">
                    {property.listingType === 'rent' 
                      ? `$${formatPrice(property.price)}/mo`
                      : `$${formatPrice(property.price)}`
                    }
                  </div>
                  <div className="text-sm text-gray-500">
                    {property.propertyType.charAt(0).toUpperCase() + property.propertyType.slice(1)}
                  </div>
                </div>
                
                <div className="flex justify-between items-center border-t border-gray-200 pt-3">
                  <div className="flex space-x-4 text-sm text-gray-600">
                    {property.propertyType === 'land' || property.propertyType === 'Land' ? (
                      <div className="flex items-center">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />
                        </svg>
                        <span>{property.acres || property.squareFeet ? `${property.acres || (property.squareFeet / 43560).toFixed(2)} acres` : 'Land'}</span>
                      </div>
                    ) : (
                      <>
                        {property.bedrooms && (
                          <div className="flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                            </svg>
                            <span>{property.bedrooms} bd</span>
                          </div>
                        )}
                        
                        {property.bathrooms && (
                          <div className="flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>{property.bathrooms} ba</span>
                          </div>
                        )}
                        
                        {property.squareFeet && (
                          <div className="flex items-center">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5" />
                            </svg>
                            <span>{property.squareFeet} sqft</span>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                  
                  <Link
                    to={`/property/${property.id}`}
                    className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Home;
