import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  getProperties, 
  addProperty, 
  updateProperty, 
  deleteProperty, 
  getLeadsByAgent,
  updateLeadStatus
} from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import DropzoneUploader from '../components/DropzoneUploader';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db, mockData } from '../services/firebase';

const AgentDashboard = () => {
  const { currentUser } = useAuth();
  
  // Tabs
  const [activeTab, setActiveTab] = useState('properties');
  
  // Data states
  const [properties, setProperties] = useState([]);
  const [leads, setLeads] = useState([]);
  
  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [useMockData, setUseMockData] = useState(false);
  
  // Property form states
  const [isAddingProperty, setIsAddingProperty] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [propertyFormData, setPropertyFormData] = useState({
    title: '',
    desc: '',
    price: '',
    location: '',
    type: 'House',
    bedrooms: '',
    bathrooms: '',
    area: '',
    images: []
  });
  const [uploadedImages, setUploadedImages] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [formSubmitting, setFormSubmitting] = useState(false);
  
  // Property deletion state
  const [propertyToDelete, setPropertyToDelete] = useState(null);
  
  // Fetch agent's properties and leads
  useEffect(() => {
    const fetchAgentData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // First try to fetch from Firestore
        if (!useMockData) {
          try {
            // Simple query without ordering to avoid index issues
            const propertiesRef = collection(db, 'properties');
            const propertiesQuery = query(
              propertiesRef,
              where('agentId', '==', currentUser.uid),
              limit(50)
            );
            
            const propertiesSnapshot = await getDocs(propertiesQuery);
            const propertiesData = propertiesSnapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            }));
            
            // If we got data, use it
            if (propertiesData.length > 0) {
              setProperties(propertiesData);
              
              // Try to fetch leads as well
              try {
                const leadsRef = collection(db, 'leads');
                const leadsQuery = query(
                  leadsRef,
                  where('agentId', '==', currentUser.uid),
                  limit(50)
                );
                
                const leadsSnapshot = await getDocs(leadsQuery);
                const leadsData = leadsSnapshot.docs.map(doc => ({
                  id: doc.id,
                  ...doc.data()
                }));
                
                setLeads(leadsData);
                setLoading(false);
                return; // Successfully got both properties and leads
              } catch (leadsErr) {
                console.error('Error fetching leads:', leadsErr);
                // Continue to use mock data for leads
              }
            }
          } catch (err) {
            console.error('Error fetching from Firestore:', err);
            // Fall through to use mock data
          }
        }
        
        // If we reach here, either useMockData was true or Firestore fetching failed
        console.log("Using mock data for agent dashboard");
        setUseMockData(true);
        
        // Filter mock properties for this agent
        const mockAgentProperties = mockData.properties.filter(
          prop => prop.agentId === currentUser.uid || prop.agentId === 'agent1' // Use agent1 as fallback
        );
        setProperties(mockAgentProperties);
        
        // Filter mock leads for this agent
        const mockAgentLeads = mockData.leads.filter(
          lead => lead.agentId === currentUser.uid || lead.agentId === 'agent1' // Use agent1 as fallback
        );
        setLeads(mockAgentLeads);
        
        if (mockAgentProperties.length === 0) {
          setError('No properties found. Add your first property to get started!');
        }
        
      } catch (err) {
        console.error('Error loading agent data:', err);
        setError('Failed to load data. Please try refreshing the page.');
      } finally {
        setLoading(false);
      }
    };

    fetchAgentData();
  }, [currentUser.uid, useMockData]);

  // Property type options
  const propertyTypes = [
    'House',
    'Apartment',
    'Condo',
    'Townhouse',
    'Land',
    'Commercial'
  ];

  // Location options (would typically come from a database)
  const locations = [
    'New York',
    'Los Angeles',
    'Chicago',
    'Miami',
    'San Francisco',
    'Seattle',
    'Austin',
    'Boston',
    'Denver'
  ];

  // Lead status options
  const leadStatuses = [
    'new',
    'contacted',
    'viewing-scheduled',
    'offer-made',
    'closed',
    'lost'
  ];

  // Handle property form change
  const handlePropertyFormChange = (e) => {
    const { name, value } = e.target;
    
    // Handle numeric inputs
    if (['price', 'bedrooms', 'bathrooms', 'area'].includes(name)) {
      const numericValue = value === '' ? '' : Number(value);
      setPropertyFormData({
        ...propertyFormData,
        [name]: numericValue
      });
    } else {
      setPropertyFormData({
        ...propertyFormData,
        [name]: value
      });
    }
    
    // Clear error when user types
    if (formErrors[name]) {
      setFormErrors({
        ...formErrors,
        [name]: ''
      });
    }
  };

  // Validate property form
  const validatePropertyForm = () => {
    const errors = {};
    
    if (!propertyFormData.title.trim()) {
      errors.title = 'Title is required';
    }
    
    if (!propertyFormData.desc.trim()) {
      errors.desc = 'Description is required';
    }
    
    if (!propertyFormData.price) {
      errors.price = 'Price is required';
    } else if (isNaN(propertyFormData.price) || propertyFormData.price <= 0) {
      errors.price = 'Price must be a positive number';
    }
    
    if (!propertyFormData.location) {
      errors.location = 'Location is required';
    }
    
    if (!propertyFormData.type) {
      errors.type = 'Property type is required';
    }
    
    if (propertyFormData.bedrooms && (isNaN(propertyFormData.bedrooms) || propertyFormData.bedrooms < 0)) {
      errors.bedrooms = 'Bedrooms must be a non-negative number';
    }
    
    if (propertyFormData.bathrooms && (isNaN(propertyFormData.bathrooms) || propertyFormData.bathrooms < 0)) {
      errors.bathrooms = 'Bathrooms must be a non-negative number';
    }
    
    if (propertyFormData.area && (isNaN(propertyFormData.area) || propertyFormData.area <= 0)) {
      errors.area = 'Area must be a positive number';
    }
    
    if (!editingProperty && uploadedImages.length === 0) {
      errors.images = 'At least one image is required';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Handle image upload success
  const handleUploadSuccess = (urls) => {
    setUploadedImages(urls);
    setPropertyFormData({
      ...propertyFormData,
      images: [...propertyFormData.images, ...urls]
    });
  };

  // Reset property form
  const resetPropertyForm = () => {
    setPropertyFormData({
      title: '',
      desc: '',
      price: '',
      location: '',
      type: 'House',
      bedrooms: '',
      bathrooms: '',
      area: '',
      images: []
    });
    setUploadedImages([]);
    setFormErrors({});
  };

  // Open add property form
  const handleAddProperty = () => {
    resetPropertyForm();
    setIsAddingProperty(true);
    setEditingProperty(null);
  };

  // Open edit property form
  const handleEditProperty = (property) => {
    setEditingProperty(property);
    setPropertyFormData({
      title: property.title,
      desc: property.desc,
      price: property.price,
      location: property.location,
      type: property.type,
      bedrooms: property.bedrooms || '',
      bathrooms: property.bathrooms || '',
      area: property.area || '',
      images: property.images || []
    });
    setUploadedImages([]);
    setIsAddingProperty(false);
  };

  // Submit property form (add or edit)
  const handlePropertySubmit = async (e) => {
    e.preventDefault();
    
    if (!validatePropertyForm()) {
      return;
    }
    
    setFormSubmitting(true);
    
    try {
      const propertyData = {
        ...propertyFormData,
        agentId: currentUser.uid,
        images: propertyFormData.images
      };
      
      let result;
      
      if (editingProperty) {
        // Update existing property
        result = await updateProperty(editingProperty.id, propertyData);
        
        if (result.success) {
          // Update local state
          setProperties(properties.map(prop => 
            prop.id === editingProperty.id 
              ? { ...prop, ...propertyData }
              : prop
          ));
          
          setEditingProperty(null);
        }
      } else {
        // Add new property
        result = await addProperty(propertyData);
        
        if (result.success) {
          // Update local state
          const newProperty = {
            id: result.id,
            ...propertyData
          };
          setProperties([newProperty, ...properties]);
          
          setIsAddingProperty(false);
          resetPropertyForm();
        }
      }
      
      if (!result.success) {
        setError('Failed to save property');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Error saving property:', err);
    } finally {
      setFormSubmitting(false);
    }
  };

  // Handle property deletion
  const handleDeletePropertyConfirm = async () => {
    if (!propertyToDelete) return;
    
    try {
      const result = await deleteProperty(propertyToDelete);
      
      if (result.success) {
        // Update local state
        setProperties(properties.filter(prop => prop.id !== propertyToDelete));
        setPropertyToDelete(null);
      } else {
        setError('Failed to delete property');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Error deleting property:', err);
    }
  };

  // Handle lead status update
  const handleUpdateLeadStatus = async (leadId, newStatus) => {
    try {
      const result = await updateLeadStatus(leadId, newStatus);
      
      if (result.success) {
        // Update local state
        setLeads(leads.map(lead => 
          lead.id === leadId 
            ? { ...lead, status: newStatus }
            : lead
        ));
      } else {
        setError('Failed to update lead status');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Error updating lead status:', err);
    }
  };

  // Format price with commas
  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Format date - handles both Firestore timestamps and regular dates
  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    
    try {
      // For Firestore timestamp objects
      if (timestamp.seconds) {
        return new Date(timestamp.seconds * 1000).toLocaleDateString();
      }
      
      // For ISO date strings
      if (typeof timestamp === 'string') {
        return new Date(timestamp).toLocaleDateString();
      }
      
      // For Date objects
      if (timestamp instanceof Date) {
        return timestamp.toLocaleDateString();
      }
      
      return 'Unknown';
    } catch (error) {
      console.error("Error formatting date:", error);
      return 'Unknown';
    }
  };

  // Toggle between real and mock data (for development/debugging)
  const toggleMockData = () => {
    setUseMockData(!useMockData);
  };
  
  // Loading state
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
            {error}
          </div>
        )}
        
        {useMockData && (
          <div className="bg-yellow-50 text-yellow-800 p-4 rounded-md mb-6">
            <p className="font-medium">Demo Mode Active</p>
            <p className="text-sm">Using sample data for demonstration. Some features may be limited.</p>
          </div>
        )}
        
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <div className="w-full md:w-64 bg-white shadow rounded-lg p-4">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-800">Agent Dashboard</h2>
              <p className="text-sm text-gray-600 mt-1">Welcome, {currentUser?.fullName}</p>
            </div>
            
            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab('properties')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'properties' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
                My Properties
              </button>
              
              <button
                onClick={() => setActiveTab('leads')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'leads' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                My Leads
              </button>
              
              <button
                onClick={() => setActiveTab('add-property')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'add-property' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                Add Property
              </button>
            </nav>
          </div>
          
          {/* Main Content */}
          <div className="flex-1">
            {/* Properties Tab */}
            {activeTab === 'properties' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">My Properties</h2>
                  <button
                    onClick={handleAddProperty}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-300"
                  >
                    Add New Property
                  </button>
                </div>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                {properties.length === 0 ? (
                  <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-gray-500 mb-4">You haven't added any properties yet.</div>
                    <button
                      onClick={handleAddProperty}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-300"
                    >
                      Add Your First Property
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-6">
                    {properties.map(property => (
                      <div key={property.id} className="bg-white rounded-lg shadow overflow-hidden">
                        <div className="flex flex-col md:flex-row">
                          {/* Property Image */}
                          <div className="md:w-1/3">
                            <img 
                              src={property.images && property.images.length > 0 
                                ? property.images[0] 
                                : 'https://res.cloudinary.com/dp8bfdbab/image/upload/v1632924835/real_estate/default-property_xqsrzl.jpg'
                              } 
                              alt={property.title}
                              className="w-full h-48 md:h-full object-cover"
                            />
                          </div>
                          
                          {/* Property Details */}
                          <div className="md:w-2/3 p-6">
                            <div className="flex justify-between items-start">
                              <div>
                                <h3 className="text-xl font-bold text-gray-900 mb-2">{property.title}</h3>
                                <div className="flex items-center text-gray-600 mb-2">
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                  </svg>
                                  <span>{property.location}</span>
                                </div>
                                <div className="flex flex-wrap gap-2 mb-4">
                                  <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                                    {property.type}
                                  </span>
                                  {property.bedrooms && (
                                    <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full">
                                      {property.bedrooms} Bed{property.bedrooms !== 1 ? 's' : ''}
                                    </span>
                                  )}
                                  {property.bathrooms && (
                                    <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full">
                                      {property.bathrooms} Bath{property.bathrooms !== 1 ? 's' : ''}
                                    </span>
                                  )}
                                  {property.area && (
                                    <span className="bg-gray-100 text-gray-800 text-xs px-2 py-1 rounded-full">
                                      {property.area} sq ft
                                    </span>
                                  )}
                                </div>
                                <p className="text-2xl font-bold text-blue-600">${formatPrice(property.price)}</p>
                              </div>
                              
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => handleEditProperty(property)}
                                  className="text-blue-600 hover:text-blue-800"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => setPropertyToDelete(property.id)}
                                  className="text-red-600 hover:text-red-800"
                                >
                                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                  </svg>
                                </button>
                              </div>
                            </div>
                            
                            <p className="text-gray-600 mt-4 line-clamp-2">{property.desc}</p>
                            
                            <div className="flex justify-between items-center mt-4">
                              <div className="text-sm text-gray-500">
                                {property.createdAt ? new Date(property.createdAt.seconds * 1000).toLocaleDateString() : 'Recently added'}
                              </div>
                              <a 
                                href={`/property/${property.id}`} 
                                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                              >
                                View Details
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Delete Property Modal */}
                {propertyToDelete && (
                  <div className="fixed inset-0 bg-gray-600 bg-opacity-50 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
                      <h3 className="text-lg font-bold text-gray-900 mb-4">Confirm Deletion</h3>
                      <p className="text-gray-700 mb-6">
                        Are you sure you want to delete this property? This action cannot be undone.
                      </p>
                      <div className="flex justify-end gap-4">
                        <button
                          onClick={() => setPropertyToDelete(null)}
                          className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={handleDeletePropertyConfirm}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Leads Tab */}
            {activeTab === 'leads' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">My Leads</h2>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                {leads.length === 0 ? (
                  <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-gray-500">No leads yet. They will appear here when customers contact you about your properties.</div>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg shadow overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Property
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Customer
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Message
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Status
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Date
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {leads.map(lead => {
                            const property = properties.find(p => p.id === lead.propertyId);
                            
                            return (
                              <tr key={lead.id}>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm font-medium text-gray-900">
                                    {property ? property.title : 'Unknown Property'}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <div className="text-sm text-gray-900">
                                    {lead.customerName || 'Customer'}
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    ID: {lead.customerId}
                                  </div>
                                </td>
                                <td className="px-6 py-4">
                                  <div className="text-sm text-gray-900 max-w-xs truncate">
                                    {lead.message}
                                  </div>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap">
                                  <select
                                    value={lead.status || 'new'}
                                    onChange={(e) => handleUpdateLeadStatus(lead.id, e.target.value)}
                                    className="text-sm border border-gray-300 rounded-md shadow-sm py-1 px-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                                  >
                                    {leadStatuses.map(status => (
                                      <option key={status} value={status}>
                                        {status.charAt(0).toUpperCase() + status.slice(1).replace('-', ' ')}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                  {lead.createdAt ? new Date(lead.createdAt.seconds * 1000).toLocaleDateString() : 'Unknown'}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Add/Edit Property Tab */}
            {(activeTab === 'add-property' || isAddingProperty || editingProperty) && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">
                  {editingProperty ? 'Edit Property' : 'Add New Property'}
                </h2>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                <div className="bg-white rounded-lg shadow p-6">
                  <form onSubmit={handlePropertySubmit}>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Title */}
                      <div className="md:col-span-2">
                        <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                          Title
                        </label>
                        <input
                          type="text"
                          id="title"
                          name="title"
                          value={propertyFormData.title}
                          onChange={handlePropertyFormChange}
                          className={`w-full border ${
                            formErrors.title ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {formErrors.title && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.title}</p>
                        )}
                      </div>
                      
                      {/* Price */}
                      <div>
                        <label htmlFor="price" className="block text-sm font-medium text-gray-700 mb-1">
                          Price ($)
                        </label>
                        <input
                          type="number"
                          id="price"
                          name="price"
                          value={propertyFormData.price}
                          onChange={handlePropertyFormChange}
                          min="0"
                          step="1000"
                          className={`w-full border ${
                            formErrors.price ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {formErrors.price && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.price}</p>
                        )}
                      </div>
                      
                      {/* Location */}
                      <div>
                        <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
                          Location
                        </label>
                        <select
                          id="location"
                          name="location"
                          value={propertyFormData.location}
                          onChange={handlePropertyFormChange}
                          className={`w-full border ${
                            formErrors.location ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        >
                          <option value="">Select a location</option>
                          {locations.map(location => (
                            <option key={location} value={location}>{location}</option>
                          ))}
                        </select>
                        {formErrors.location && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.location}</p>
                        )}
                      </div>
                      
                      {/* Property Type */}
                      <div>
                        <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                          Property Type
                        </label>
                        <select
                          id="type"
                          name="type"
                          value={propertyFormData.type}
                          onChange={handlePropertyFormChange}
                          className={`w-full border ${
                            formErrors.type ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        >
                          {propertyTypes.map(type => (
                            <option key={type} value={type}>{type}</option>
                          ))}
                        </select>
                        {formErrors.type && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.type}</p>
                        )}
                      </div>
                      
                      {/* Bedrooms */}
                      <div>
                        <label htmlFor="bedrooms" className="block text-sm font-medium text-gray-700 mb-1">
                          Bedrooms
                        </label>
                        <input
                          type="number"
                          id="bedrooms"
                          name="bedrooms"
                          value={propertyFormData.bedrooms}
                          onChange={handlePropertyFormChange}
                          min="0"
                          className={`w-full border ${
                            formErrors.bedrooms ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {formErrors.bedrooms && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.bedrooms}</p>
                        )}
                      </div>
                      
                      {/* Bathrooms */}
                      <div>
                        <label htmlFor="bathrooms" className="block text-sm font-medium text-gray-700 mb-1">
                          Bathrooms
                        </label>
                        <input
                          type="number"
                          id="bathrooms"
                          name="bathrooms"
                          value={propertyFormData.bathrooms}
                          onChange={handlePropertyFormChange}
                          min="0"
                          step="0.5"
                          className={`w-full border ${
                            formErrors.bathrooms ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {formErrors.bathrooms && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.bathrooms}</p>
                        )}
                      </div>
                      
                      {/* Area */}
                      <div>
                        <label htmlFor="area" className="block text-sm font-medium text-gray-700 mb-1">
                          Area (sq ft)
                        </label>
                        <input
                          type="number"
                          id="area"
                          name="area"
                          value={propertyFormData.area}
                          onChange={handlePropertyFormChange}
                          min="0"
                          className={`w-full border ${
                            formErrors.area ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        />
                        {formErrors.area && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.area}</p>
                        )}
                      </div>
                      
                      {/* Description */}
                      <div className="md:col-span-2">
                        <label htmlFor="desc" className="block text-sm font-medium text-gray-700 mb-1">
                          Description
                        </label>
                        <textarea
                          id="desc"
                          name="desc"
                          value={propertyFormData.desc}
                          onChange={handlePropertyFormChange}
                          rows="4"
                          className={`w-full border ${
                            formErrors.desc ? 'border-red-300' : 'border-gray-300'
                          } rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500`}
                        ></textarea>
                        {formErrors.desc && (
                          <p className="mt-1 text-sm text-red-600">{formErrors.desc}</p>
                        )}
                      </div>
                      
                      {/* Image Upload */}
                      <div className="md:col-span-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Property Images
                        </label>
                        
                        {/* Existing Images */}
                        {propertyFormData.images.length > 0 && (
                          <div className="mb-4">
                            <h4 className="text-sm font-medium text-gray-700 mb-2">
                              {editingProperty ? 'Current Images' : 'Uploaded Images'}
                            </h4>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                              {propertyFormData.images.map((image, index) => (
                                <div key={index} className="relative">
                                  <img
                                    src={image}
                                    alt={`Property ${index + 1}`}
                                    className="h-24 w-full object-cover rounded"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newImages = [...propertyFormData.images];
                                      newImages.splice(index, 1);
                                      setPropertyFormData({
                                        ...propertyFormData,
                                        images: newImages
                                      });
                                    }}
                                    className="absolute top-0 right-0 bg-red-500 text-white rounded-full p-1 transform translate-x-1/2 -translate-y-1/2"
                                  >
                                    &times;
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Dropzone */}
                        <div>
                          <DropzoneUploader 
                            onUploadSuccess={handleUploadSuccess}
                            className="mt-2"
                          />
                          {formErrors.images && (
                            <p className="mt-1 text-sm text-red-600">{formErrors.images}</p>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    {/* Buttons */}
                    <div className="flex justify-end mt-8 space-x-4">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingProperty(false);
                          setEditingProperty(null);
                          setActiveTab('properties');
                        }}
                        className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={formSubmitting}
                        className={`px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 ${
                          formSubmitting ? 'opacity-70 cursor-not-allowed' : ''
                        }`}
                      >
                        {formSubmitting 
                          ? (editingProperty ? 'Saving...' : 'Adding...') 
                          : (editingProperty ? 'Save Changes' : 'Add Property')
                        }
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AgentDashboard;
