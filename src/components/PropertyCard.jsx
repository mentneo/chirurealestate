import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { generateThumbnailUrl } from '../services/cloudinary';

/**
 * Property card component to display property information
 */
const PropertyCard = ({ 
  property, 
  onFavoriteToggle = null, 
  isFavorite = false,
  showButtons = true
}) => {
  const { id, title, price, location, type, images, agentId, bedrooms, bathrooms, area } = property;
  const [favorite, setFavorite] = useState(isFavorite);
  const { currentUser } = useAuth();

  // Default image if no images are provided
  const defaultImage = 'https://res.cloudinary.com/dp8bfdbab/image/upload/v1632924835/real_estate/default-property_xqsrzl.jpg';
  
  // Get the primary image or use default
  const primaryImage = images && images.length > 0 ? images[0] : defaultImage;

  // Handle favorite toggle
  const handleFavoriteToggle = (e) => {
    e.preventDefault(); // Prevent navigation
    
    setFavorite(!favorite);
    
    if (onFavoriteToggle) {
      onFavoriteToggle(id, !favorite);
    }
  };

  // Format price with commas
  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Get the first image or use a placeholder
  const mainImage = images && images.length > 0 
    ? generateThumbnailUrl(images[0].url, 400, 300)
    : 'https://placehold.co/400x300?text=No+Image';

  return (
    <Link to={`/property/${id}`} className="block">
      <div className="bg-white rounded-lg shadow-md overflow-hidden transition-transform duration-300 hover:transform hover:scale-[1.02] h-full flex flex-col">
        {/* Property Image */}
        <div className="relative h-48 overflow-hidden">
          <img 
            src={mainImage} 
            alt={title}
            className="w-full h-full object-cover"
          />
          
          {/* Property Type Badge */}
          <div className="absolute top-2 left-2 bg-blue-600 text-white text-sm px-2 py-1 rounded">
            {type}
          </div>
          
          {/* Favorite Button - only show for logged in users */}
          {currentUser && showButtons && (
            <button 
              onClick={handleFavoriteToggle}
              className={`absolute top-2 right-2 p-2 rounded-full ${
                favorite ? 'bg-red-500 text-white' : 'bg-white text-gray-700'
              }`}
            >
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                className="h-5 w-5" 
                viewBox="0 0 20 20" 
                fill={favorite ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth={favorite ? "0" : "1.5"}
              >
                <path 
                  fillRule="evenodd" 
                  d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" 
                  clipRule="evenodd" 
                />
              </svg>
            </button>
          )}
        </div>
        
        {/* Property Details */}
        <div className="p-4 flex flex-col flex-grow">
          <h3 className="font-bold text-lg mb-1 text-gray-800 line-clamp-1">{title}</h3>
          
          <div className="mb-2 flex items-center text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="text-sm line-clamp-1">{location}</span>
          </div>
          
          <div className="flex items-center text-gray-600 text-sm mb-3">
            {bedrooms && (
              <span className="flex items-center mr-3">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M7 2C4.79086 2 3 3.79086 3 6V8H17V6C17 3.79086 15.2091 2 13 2H7Z" strokeWidth="2" stroke="currentColor" fill="none"/>
                  <path d="M2 14C2 12.8954 2.89543 12 4 12H16C17.1046 12 18 12.8954 18 14V17C18 17.5523 17.5523 18 17 18H3C2.44772 18 2 17.5523 2 17V14Z" strokeWidth="2" stroke="currentColor" fill="none"/>
                </svg>
                {bedrooms} {bedrooms === 1 ? 'bed' : 'beds'}
              </span>
            )}
            
            {bathrooms && (
              <span className="flex items-center mr-3">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 8C2 5.79086 3.79086 4 6 4H14C16.2091 4 18 5.79086 18 8V9C18 10.1046 17.1046 11 16 11H4C2.89543 11 2 10.1046 2 9V8Z" strokeWidth="2" stroke="currentColor" fill="none"/>
                  <path d="M13 15L13 11" strokeWidth="2" stroke="currentColor"/>
                  <path d="M7 15L7 11" strokeWidth="2" stroke="currentColor"/>
                  <path d="M4 15H16" strokeWidth="2" stroke="currentColor"/>
                </svg>
                {bathrooms} {bathrooms === 1 ? 'bath' : 'baths'}
              </span>
            )}
            
            {area && (
              <span className="flex items-center">
                <svg className="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 3C3.89543 3 3 3.89543 3 5V15C3 16.1046 3.89543 17 5 17H15C16.1046 17 17 16.1046 17 15V5C17 3.89543 16.1046 3 15 3H5Z" strokeWidth="2" stroke="currentColor" fill="none"/>
                  <path d="M3 6H17" strokeWidth="2" stroke="currentColor"/>
                </svg>
                {area} sq ft
              </span>
            )}
          </div>
          
          {/* Spacer to push price to bottom */}
          <div className="flex-grow"></div>
          
          {/* Price */}
          <p className="text-xl font-bold text-blue-600">${formatPrice(price)}</p>
        </div>
      </div>
    </Link>
  );
};

export default PropertyCard;
