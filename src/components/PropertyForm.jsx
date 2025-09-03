import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createProperty, updateProperty, getProperty } from '../services/propertyService';
import { useAuth } from '../contexts/AuthContext';
import DropzoneUploader from './DropzoneUploader';

const PropertyForm = ({ propertyId }) => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const isEditing = !!propertyId;
  
  const [loading, setLoading] = useState(isEditing);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadedImages, setUploadedImages] = useState([]);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    address: '',
    city: '',
    state: '',
    zipCode: '',
    listingType: 'sale',
    propertyType: 'house',
    bedrooms: '',
    bathrooms: '',
    squareFeet: '',
    acres: '',
    yearBuilt: '',
    features: '',
    images: []
  });
  
  const [formErrors, setFormErrors] = useState({});
  
  // If editing, load property data
  useEffect(() => {
    if (isEditing) {
      const fetchProperty = async () => {
        try {
          const response = await getProperty(propertyId);
          if (response.success) {
            const property = response.data;
            setFormData({
              title: property.title || '',
              description: property.description || '',
              price: property.price || '',
              address: property.address || '',
              city: property.city || '',
              state: property.state || '',
              zipCode: property.zipCode || '',
              listingType: property.listingType || 'sale',
              propertyType: property.propertyType || 'house',
              bedrooms: property.bedrooms || '',
              bathrooms: property.bathrooms || '',
              squareFeet: property.squareFeet || '',
              acres: property.acres || '',
              yearBuilt: property.yearBuilt || '',
              features: property.features || '',
              images: property.images || []
            });
          } else {
            setError('Failed to load property details');
          }
        } catch (err) {
          console.error('Error loading property:', err);
          setError('An error occurred while loading property details');
        } finally {
          setLoading(false);
        }
      };
      
      fetchProperty();
    }
  }, [propertyId, isEditing]);
  
  // Handle form input changes
  const handleChange = (e) => {
    const { name, value } = e.target;
    
    // Clear errors when user changes field
    if (formErrors[name]) {
      setFormErrors({ ...formErrors, [name]: null });
    }
    
    setFormData({ ...formData, [name]: value });
  };
  
  // Handle image upload
  const handleUploadSuccess = (urls) => {
    setUploadedImages(urls);
    setFormData({ ...formData, images: [...formData.images, ...urls] });
  };
  
  // Remove an image
  const handleRemoveImage = (index) => {
    const updatedImages = [...formData.images];
    updatedImages.splice(index, 1);
    setFormData({ ...formData, images: updatedImages });
  };
  
  // Validate form
  const validateForm = () => {
    const errors = {};
    
    if (!formData.title.trim()) {
      errors.title = 'Title is required';
    }
    
    if (!formData.description.trim()) {
      errors.description = 'Description is required';
    }
    
    if (!formData.price) {
      errors.price = 'Price is required';
    } else if (isNaN(formData.price) || Number(formData.price) <= 0) {
      errors.price = 'Price must be a positive number';
    }
    
    if (!formData.address.trim()) {
      errors.address = 'Address is required';
    }
    
    if (!formData.city.trim()) {
      errors.city = 'City is required';
    }
    
    if (!formData.state.trim()) {
      errors.state = 'State is required';
    }
    
    if (!formData.zipCode.trim()) {
      errors.zipCode = 'ZIP code is required';
    }
    
    if (formData.propertyType !== 'land' && formData.propertyType !== 'Land') {
      if (formData.bedrooms && (isNaN(formData.bedrooms) || Number(formData.bedrooms) < 0)) {
        errors.bedrooms = 'Bedrooms must be a non-negative number';
      }
      
      if (formData.bathrooms && (isNaN(formData.bathrooms) || Number(formData.bathrooms) < 0)) {
        errors.bathrooms = 'Bathrooms must be a non-negative number';
      }
      
      if (formData.squareFeet && (isNaN(formData.squareFeet) || Number(formData.squareFeet) <= 0)) {
        errors.squareFeet = 'Square feet must be a positive number';
      }
    } else {
      // Land-specific validation
      if (!formData.acres && !formData.squareFeet) {
        errors.acres = 'For land properties, either acres or square feet is required';
      }
      
      if (formData.acres && (isNaN(formData.acres) || Number(formData.acres) <= 0)) {
        errors.acres = 'Acres must be a positive number';
      }
      
      if (formData.squareFeet && (isNaN(formData.squareFeet) || Number(formData.squareFeet) <= 0)) {
        errors.squareFeet = 'Square feet must be a positive number';
      }
    }
    
    if (formData.yearBuilt && (isNaN(formData.yearBuilt) || Number(formData.yearBuilt) < 1800 || Number(formData.yearBuilt) > new Date().getFullYear())) {
      errors.yearBuilt = `Year built must be between 1800 and ${new Date().getFullYear()}`;
    }
    
    if (!isEditing && formData.images.length === 0 && uploadedImages.length === 0) {
      errors.images = 'At least one image is required';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const propertyData = {
        ...formData,
        agentId: currentUser.uid,
        price: Number(formData.price),
        bedrooms: formData.bedrooms ? Number(formData.bedrooms) : null,
        bathrooms: formData.bathrooms ? Number(formData.bathrooms) : null,
        squareFeet: formData.squareFeet ? Number(formData.squareFeet) : null,
        acres: formData.acres ? Number(formData.acres) : null,
        yearBuilt: formData.yearBuilt ? Number(formData.yearBuilt) : null,
        createdAt: new Date()
      };
      
      let response;
      
      if (isEditing) {
        response = await updateProperty(propertyId, propertyData);
      } else {
        response = await createProperty(propertyData);
      }
      
      if (response.success) {
        navigate('/property/' + (isEditing ? propertyId : response.data.id));
      } else {
        setError('Failed to save property');
      }
    } catch (err) {
      console.error('Error saving property:', err);
      setError('An error occurred while saving the property');
    } finally {
      setIsSubmitting(false);
    }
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
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{isEditing ? 'Edit Property' : 'Add New Property'}</h1>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
          {error}
        </div>
      )}
      
      <div className="bg-white shadow-md rounded-lg p-6">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Information */}
            <div className="md:col-span-2">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Basic Information</h2>
            </div>
            
            {/* Title */}
            <div className="md:col-span-2">
              <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className={`w-full border ${formErrors.title ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              />
              {formErrors.title && <p className="mt-1 text-sm text-red-600">{formErrors.title}</p>}
            </div>
            
            {/* Price */}
            <div>
              <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                Price <span className="text-red-500">*</span>
              </label>
              <div className="relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <span className="text-gray-500 sm:text-sm">$</span>
                </div>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  className={`w-full border ${formErrors.price ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm pl-7 py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  placeholder="0.00"
                />
              </div>
              {formErrors.price && <p className="mt-1 text-sm text-red-600">{formErrors.price}</p>}
            </div>
            
            {/* Listing Type */}
            <div>
              <label htmlFor="listingType" className="block text-sm font-medium text-gray-700 mb-1">
                Listing Type <span className="text-red-500">*</span>
              </label>
              <select
                id="listingType"
                name="listingType"
                value={formData.listingType}
                onChange={handleChange}
                className={`w-full border ${formErrors.listingType ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              >
                <option value="sale">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
              {formErrors.listingType && <p className="mt-1 text-sm text-red-600">{formErrors.listingType}</p>}
            </div>
            
            {/* Property Type */}
            <div>
              <label htmlFor="propertyType" className="block text-sm font-medium text-gray-700 mb-1">
                Property Type <span className="text-red-500">*</span>
              </label>
              <select
                id="propertyType"
                name="propertyType"
                value={formData.propertyType}
                onChange={handleChange}
                className={`w-full border ${formErrors.propertyType ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              >
                <option value="house">House</option>
                <option value="apartment">Apartment</option>
                <option value="condo">Condo</option>
                <option value="townhouse">Townhouse</option>
                <option value="land">Land</option>
                <option value="commercial">Commercial</option>
              </select>
              {formErrors.propertyType && <p className="mt-1 text-sm text-red-600">{formErrors.propertyType}</p>}
            </div>
            
            {/* Location */}
            <div className="md:col-span-2">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Location</h2>
            </div>
            
            {/* Address */}
            <div className="md:col-span-2">
              <label htmlFor="address" className="block text-sm font-medium text-gray-700 mb-1">
                Address <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                className={`w-full border ${formErrors.address ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              />
              {formErrors.address && <p className="mt-1 text-sm text-red-600">{formErrors.address}</p>}
            </div>
            
            {/* City */}
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
                className={`w-full border ${formErrors.city ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              />
              {formErrors.city && <p className="mt-1 text-sm text-red-600">{formErrors.city}</p>}
            </div>
            
            {/* State */}
            <div>
              <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1">
                State <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
                className={`w-full border ${formErrors.state ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              />
              {formErrors.state && <p className="mt-1 text-sm text-red-600">{formErrors.state}</p>}
            </div>
            
            {/* ZIP Code */}
            <div>
              <label htmlFor="zipCode" className="block text-sm font-medium text-gray-700 mb-1">
                ZIP Code <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                id="zipCode"
                name="zipCode"
                value={formData.zipCode}
                onChange={handleChange}
                className={`w-full border ${formErrors.zipCode ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              />
              {formErrors.zipCode && <p className="mt-1 text-sm text-red-600">{formErrors.zipCode}</p>}
            </div>
            
            {/* Property Details */}
            <div className="md:col-span-2">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Property Details</h2>
            </div>
            
            {/* For Land properties */}
            {(formData.propertyType === 'land' || formData.propertyType === 'Land') && (
              <>
                <div>
                  <label htmlFor="acres" className="block text-sm font-medium text-gray-700 mb-1">
                    Acres
                  </label>
                  <input
                    type="number"
                    id="acres"
                    name="acres"
                    value={formData.acres}
                    onChange={handleChange}
                    step="0.01"
                    className={`w-full border ${formErrors.acres ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  />
                  {formErrors.acres && <p className="mt-1 text-sm text-red-600">{formErrors.acres}</p>}
                </div>
                
                <div>
                  <label htmlFor="squareFeet" className="block text-sm font-medium text-gray-700 mb-1">
                    Square Feet (if known)
                  </label>
                  <input
                    type="number"
                    id="squareFeet"
                    name="squareFeet"
                    value={formData.squareFeet}
                    onChange={handleChange}
                    className={`w-full border ${formErrors.squareFeet ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  />
                  {formErrors.squareFeet && <p className="mt-1 text-sm text-red-600">{formErrors.squareFeet}</p>}
                </div>
                
                <div className="col-span-2">
                  <p className="text-sm text-gray-600 mb-4">
                    For land properties, please provide either the acreage or square footage of the land.
                  </p>
                </div>
              </>
            )}
            
            {/* For non-Land properties */}
            {formData.propertyType !== 'land' && formData.propertyType !== 'Land' && (
              <>
                <div>
                  <label htmlFor="bedrooms" className="block text-sm font-medium text-gray-700 mb-1">
                    Bedrooms
                  </label>
                  <input
                    type="number"
                    id="bedrooms"
                    name="bedrooms"
                    value={formData.bedrooms}
                    onChange={handleChange}
                    className={`w-full border ${formErrors.bedrooms ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  />
                  {formErrors.bedrooms && <p className="mt-1 text-sm text-red-600">{formErrors.bedrooms}</p>}
                </div>
                
                <div>
                  <label htmlFor="bathrooms" className="block text-sm font-medium text-gray-700 mb-1">
                    Bathrooms
                  </label>
                  <input
                    type="number"
                    id="bathrooms"
                    name="bathrooms"
                    value={formData.bathrooms}
                    onChange={handleChange}
                    step="0.5"
                    className={`w-full border ${formErrors.bathrooms ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  />
                  {formErrors.bathrooms && <p className="mt-1 text-sm text-red-600">{formErrors.bathrooms}</p>}
                </div>
                
                <div>
                  <label htmlFor="squareFeet" className="block text-sm font-medium text-gray-700 mb-1">
                    Square Feet
                  </label>
                  <input
                    type="number"
                    id="squareFeet"
                    name="squareFeet"
                    value={formData.squareFeet}
                    onChange={handleChange}
                    className={`w-full border ${formErrors.squareFeet ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  />
                  {formErrors.squareFeet && <p className="mt-1 text-sm text-red-600">{formErrors.squareFeet}</p>}
                </div>
                
                <div>
                  <label htmlFor="yearBuilt" className="block text-sm font-medium text-gray-700 mb-1">
                    Year Built
                  </label>
                  <input
                    type="number"
                    id="yearBuilt"
                    name="yearBuilt"
                    value={formData.yearBuilt}
                    onChange={handleChange}
                    className={`w-full border ${formErrors.yearBuilt ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                  />
                  {formErrors.yearBuilt && <p className="mt-1 text-sm text-red-600">{formErrors.yearBuilt}</p>}
                </div>
              </>
            )}
            
            {/* Description */}
            <div className="md:col-span-2">
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="5"
                className={`w-full border ${formErrors.description ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
              ></textarea>
              {formErrors.description && <p className="mt-1 text-sm text-red-600">{formErrors.description}</p>}
            </div>
            
            {/* Features */}
            <div className="md:col-span-2">
              <label htmlFor="features" className="block text-sm font-medium text-gray-700 mb-1">
                Features (comma separated)
              </label>
              <textarea
                id="features"
                name="features"
                value={formData.features}
                onChange={handleChange}
                rows="3"
                className={`w-full border ${formErrors.features ? 'border-red-300' : 'border-gray-300'} rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm`}
                placeholder="e.g. Swimming pool, Fireplace, Garden, etc."
              ></textarea>
              {formErrors.features && <p className="mt-1 text-sm text-red-600">{formErrors.features}</p>}
            </div>
            
            {/* Images */}
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Images <span className="text-red-500">*</span>
              </label>
              
              {/* Existing Images */}
              {formData.images.length > 0 && (
                <div className="mb-4">
                  <p className="text-sm text-gray-600 mb-2">Current Images:</p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                    {formData.images.map((image, index) => (
                      <div key={index} className="relative">
                        <img
                          src={image}
                          alt={`Property ${index + 1}`}
                          className="h-24 w-full object-cover rounded-md"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index)}
                          className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 shadow-md transform translate-x-1/3 -translate-y-1/3"
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              
              {/* Upload New Images */}
              <DropzoneUploader
                onUploadSuccess={handleUploadSuccess}
                maxFiles={10}
                acceptedFileTypes={["image/*"]}
              />
              {formErrors.images && <p className="mt-1 text-sm text-red-600">{formErrors.images}</p>}
            </div>
          </div>
          
          {/* Submit Button */}
          <div className="mt-8 flex justify-end">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="mr-4 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                isSubmitting ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              {isSubmitting ? 'Saving...' : isEditing ? 'Update Property' : 'Add Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PropertyForm;
