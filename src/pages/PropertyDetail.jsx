import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getProperty } from '../services/firebase'; // Use firebase.js instead of propertyService
import { useAuth } from '../contexts/AuthContext';

const PropertyDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentUser, userRole } = useAuth();
  
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeImage, setActiveImage] = useState(0);
  
  // Contact form states
  const [showContactForm, setShowContactForm] = useState(false);
  const [formData, setFormData] = useState({ message: '' });
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [formSuccess, setFormSuccess] = useState(false);
  
  useEffect(() => {
    const fetchProperty = async () => {
      try {
        setLoading(true);
        const result = await getProperty(id); // Use getProperty instead of getPropertyById
        
        if (result.success) {
          setProperty(result.data);
        } else {
          setError('Property not found');
        }
      } catch (err) {
        console.error('Error fetching property:', err);
        setError('An error occurred while loading the property');
      } finally {
        setLoading(false);
      }
    };
    
    fetchProperty();
  }, [id]);
  
  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };
  
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };
  
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    
    if (!currentUser) {
      navigate('/login');
      return;
    }
    
    setFormSubmitting(true);
    setFormError(null);
    
    try {
      // Here you would normally submit the form data to your backend
      // For now, we'll just simulate a successful submission
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setFormSuccess(true);
      setFormData({ message: '' });
    } catch (err) {
      console.error('Error submitting form:', err);
      setFormError('Failed to send your inquiry. Please try again.');
    } finally {
      setFormSubmitting(false);
    }
  };
  
  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }
  
  if (error || !property) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error || 'Property not found'}
        </div>
        <Link 
          to="/home" 
          className="text-blue-600 hover:text-blue-800 font-medium"
        >
          &larr; Back to Properties
        </Link>
      </div>
    );
  }
  
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <Link 
          to="/home" 
          className="text-blue-600 hover:text-blue-800 font-medium inline-flex items-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
          </svg>
          Back to Properties
        </Link>
      </div>
      
      <div className="bg-white shadow-lg rounded-lg overflow-hidden">
        <div className="md:flex">
          {/* Property Images */}
          <div className="md:w-2/3">
            <div className="relative h-64 md:h-96">
              {property.images && property.images.length > 0 ? (
                <>
                  <img 
                    src={property.images[activeImage]} 
                    alt={property.title}
                    className="w-full h-full object-cover"
                  />
                  
                  {/* Image navigation arrows */}
                  {property.images.length > 1 && (
                    <>
                      <button 
                        className="absolute left-0 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-r-md hover:bg-opacity-75"
                        onClick={() => setActiveImage((prev) => (prev === 0 ? property.images.length - 1 : prev - 1))}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                      <button 
                        className="absolute right-0 top-1/2 transform -translate-y-1/2 bg-black bg-opacity-50 text-white p-2 rounded-l-md hover:bg-opacity-75"
                        onClick={() => setActiveImage((prev) => (prev === property.images.length - 1 ? 0 : prev + 1))}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-200">
                  <span className="text-gray-500">No images available</span>
                </div>
              )}
            </div>
            
            {/* Thumbnail gallery */}
            {property.images && property.images.length > 1 && (
              <div className="flex overflow-x-auto p-2 space-x-2">
                {property.images.map((image, index) => (
                  <div 
                    key={index}
                    className={`flex-shrink-0 w-20 h-20 cursor-pointer rounded-md overflow-hidden ${
                      activeImage === index ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => setActiveImage(index)}
                  >
                    <img 
                      src={image} 
                      alt={`${property.title} ${index + 1}`} 
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
          
          {/* Property Details */}
          <div className="md:w-1/3 p-6">
            <div className="flex justify-between items-start">
              <div>
                <span className="inline-block bg-blue-600 text-white px-3 py-1 rounded-md text-sm font-semibold mb-2">
                  {property.listingType === 'rent' ? 'For Rent' : 'For Sale'}
                </span>
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{property.title}</h1>
                <div className="flex items-center text-gray-600 mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>{`${property.address}, ${property.city}, ${property.state} ${property.zipCode}`}</span>
                </div>
              </div>
              
              {/* Edit button for agent/admin who owns the property */}
              {currentUser && (userRole === 'admin' || (userRole === 'agent' && property.agentId === currentUser.uid)) && (
                <Link 
                  to={`/property/edit/${property.id}`}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-200"
                >
                  Edit
                </Link>
              )}
            </div>
            
            <div className="text-3xl font-bold text-blue-600 mb-6">
              {property.listingType === 'rent' 
                ? `$${formatPrice(property.price)}/mo`
                : `$${formatPrice(property.price)}`
              }
            </div>
            
            <div className="flex space-x-4 text-sm text-gray-600 mb-6">
              {property.bedrooms && (
                <div className="flex flex-col items-center">
                  <span className="text-lg font-semibold">{property.bedrooms}</span>
                  <span>Bedrooms</span>
                </div>
              )}
              
              {property.bathrooms && (
                <div className="flex flex-col items-center">
                  <span className="text-lg font-semibold">{property.bathrooms}</span>
                  <span>Bathrooms</span>
                </div>
              )}
              
              {property.squareFeet && (
                <div className="flex flex-col items-center">
                  <span className="text-lg font-semibold">{property.squareFeet}</span>
                  <span>Sq Ft</span>
                </div>
              )}
            </div>
            
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-gray-900 mb-2">Property Type</h2>
              <p className="text-gray-700 capitalize">{property.propertyType}</p>
            </div>
            
            {property.features && property.features.length > 0 && (
              <div className="mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">Features</h2>
                <div className="flex flex-wrap gap-2">
                  {property.features.map((feature, index) => (
                    <span 
                      key={index} 
                      className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full"
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
            )}
            
            <div>
              <button
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded transition duration-200"
                onClick={() => {
                  if (!currentUser) {
                    navigate('/login');
                  } else {
                    setShowContactForm(!showContactForm);
                  }
                }}
              >
                Contact Agent
              </button>
            </div>
          </div>
        </div>
        
        {/* Property Description and Contact Form */}
        <div className="p-6 border-t border-gray-200">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Description and Agent Info */}
            <div className="lg:col-span-2">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Description</h2>
              <p className="text-gray-700 mb-6">
                {property.description}
              </p>
              
              {/* Property Details Grid */}
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Property Details</h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-sm text-gray-500">Price</p>
                  <p className="font-medium">${formatPrice(property.price)}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded">
                  <p className="text-sm text-gray-500">Location</p>
                  <p className="font-medium">{property.city}, {property.state}</p>
                </div>
                {property.bedrooms && (
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">Bedrooms</p>
                    <p className="font-medium">{property.bedrooms}</p>
                  </div>
                )}
                {property.bathrooms && (
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">Bathrooms</p>
                    <p className="font-medium">{property.bathrooms}</p>
                  </div>
                )}
                {property.squareFeet && (
                  <div className="bg-gray-50 p-3 rounded">
                    <p className="text-sm text-gray-500">Area</p>
                    <p className="font-medium">{property.squareFeet} sq ft</p>
                  </div>
                )}
              </div>
              
              {/* Agent Information */}
              <div className="mt-8 border-t border-gray-200 pt-6">
                <h2 className="text-xl font-semibold text-gray-900 mb-4">Listed By</h2>
                <div className="flex items-center">
                  <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center mr-4">
                    <span className="text-blue-600 font-bold text-lg">
                      {property.agentName ? property.agentName.charAt(0).toUpperCase() : 'A'}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{property.agentName || 'Agent'}</p>
                    <p className="text-sm text-gray-600">{property.agentEmail || 'Contact via form'}</p>
                  </div>
                </div>
              </div>
            </div>
            
            {/* Contact Form */}
            <div className="lg:col-span-1">
              {showContactForm && (
                <div className="bg-white rounded-lg shadow-md p-6">
                  <h3 className="text-lg font-semibold mb-4">Send Inquiry</h3>
                  
                  {formSuccess ? (
                    <div className="bg-green-50 text-green-700 p-4 rounded-md mb-4">
                      Your inquiry has been sent successfully! The agent will contact you soon.
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit}>
                      {formError && (
                        <div className="bg-red-50 text-red-600 p-4 rounded-md mb-4">
                          {formError}
                        </div>
                      )}
                      
                      {!currentUser && (
                        <div className="bg-yellow-50 text-yellow-700 p-4 rounded-md mb-4">
                          Please <Link to="/login" className="underline font-medium">log in</Link> to contact the agent.
                        </div>
                      )}
                      
                      <div className="mb-4">
                        <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
                          Message
                        </label>
                        <textarea
                          id="message"
                          name="message"
                          rows="4"
                          required
                          value={formData.message}
                          onChange={handleInputChange}
                          placeholder="I'm interested in this property and would like to schedule a viewing..."
                          className="w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        ></textarea>
                      </div>
                      
                      <button
                        type="submit"
                        disabled={formSubmitting || !currentUser}
                        className={`w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-300 ${
                          (formSubmitting || !currentUser) ? 'opacity-70 cursor-not-allowed' : ''
                        }`}
                      >
                        {formSubmitting ? 'Sending...' : 'Send Inquiry'}
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
      {/* Map Location (placeholder) */}
      <div className="bg-white rounded-lg shadow-md p-6 mt-8 mb-10">
        <h2 className="text-2xl font-bold mb-4">Location</h2>
        <div className="h-96 bg-gray-200 rounded-lg flex items-center justify-center">
          <p className="text-gray-500">Map would be displayed here with the property location</p>
        </div>
      </div>
    </div>
  );
};

export default PropertyDetail;
