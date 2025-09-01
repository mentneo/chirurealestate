import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  getFavoriteProperties, 
  getPropertyById, 
  toggleFavorite, 
  getUserLeads, 
  getChatsByUser
} from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';

const UserDashboard = () => {
  const { currentUser } = useAuth();
  
  // Tabs
  const [activeTab, setActiveTab] = useState('favorites');
  
  // Data states
  const [favorites, setFavorites] = useState([]);
  const [leads, setLeads] = useState([]);
  const [chats, setChats] = useState([]);
  
  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  
  // Search state
  const [searchTerm, setSearchTerm] = useState('');
  
  // Fetch user data
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        setLoading(true);
        
        // Initialize empty arrays for data
        let userFavorites = [];
        let userLeads = [];
        let userChats = [];
        
        // Fetch favorites with error handling
        try {
          const favoritesResult = await getFavoriteProperties(currentUser.uid);
          
          if (favoritesResult.success && favoritesResult.data.length > 0) {
            // Fetch full property details for each favorite
            const favoriteProperties = await Promise.all(
              favoritesResult.data.map(async (fav) => {
                try {
                  const propertyResult = await getPropertyById(fav.propertyId);
                  if (propertyResult.success) {
                    return {
                      ...propertyResult.data,
                      favoriteId: fav.id
                    };
                  }
                  return null;
                } catch (err) {
                  console.error(`Error fetching property ${fav.propertyId}:`, err);
                  return null;
                }
              })
            );
            
            // Filter out any nulls from failed fetches
            userFavorites = favoriteProperties.filter(Boolean);
          }
        } catch (err) {
          console.error('Error fetching favorites:', err);
        }
        
        // Fetch leads/inquiries with error handling
        try {
          const leadsResult = await getUserLeads(currentUser.uid);
          if (leadsResult.success) {
            userLeads = leadsResult.data;
          }
        } catch (err) {
          console.error('Error fetching leads:', err);
        }
        
        // Fetch chats with error handling
        try {
          const chatsResult = await getChatsByUser(currentUser.uid);
          if (chatsResult.success) {
            userChats = chatsResult.data;
          }
        } catch (err) {
          console.error('Error fetching chats:', err);
        }
        
        // Update state with fetched data
        setFavorites(userFavorites);
        setLeads(userLeads);
        setChats(userChats);
        
        setLoading(false);
      } catch (err) {
        setError('Failed to load user data');
        console.error('Error loading user data:', err);
        setLoading(false);
      }
    };

    if (currentUser?.uid) {
      fetchUserData();
    }
  }, [currentUser?.uid]);

  // Handle remove from favorites
  const handleRemoveFavorite = async (favoriteId) => {
    try {
      const result = await toggleFavorite(favoriteId, currentUser.uid);
      
      if (result.success) {
        // Update local state
        setFavorites(favorites.filter(fav => fav.favoriteId !== favoriteId));
      } else {
        setError('Failed to remove from favorites');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Error removing favorite:', err);
    }
  };

  // Format price with commas
  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  // Format date
  const formatDate = (timestamp) => {
    if (!timestamp) return 'Unknown';
    return new Date(timestamp.seconds * 1000).toLocaleDateString();
  };

  // Filter properties based on search term
  const filteredFavorites = favorites.filter(property => 
    property.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.location?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.address?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    property.city?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <div className="w-full md:w-64 bg-white shadow rounded-lg p-4">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-800">My Dashboard</h2>
              <p className="text-sm text-gray-600 mt-1">Welcome, {currentUser?.fullName}</p>
            </div>
            
            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab('favorites')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'favorites' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
                My Favorites
              </button>
              
              <button
                onClick={() => setActiveTab('inquiries')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'inquiries' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                My Inquiries
              </button>
              
              <button
                onClick={() => setActiveTab('messages')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'messages' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                My Messages
              </button>
              
              <Link
                to="/properties"
                className="w-full flex items-center px-4 py-2 text-sm rounded-md text-gray-700 hover:bg-gray-100"
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14v6m-3-3h6M6 10h2a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2zm10 0h2a2 2 0 002-2V6a2 2 0 00-2-2h-2a2 2 0 00-2 2v2a2 2 0 002 2zM6 20h2a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2z" />
                </svg>
                Browse Properties
              </Link>
            </nav>
          </div>
          
          {/* Main Content */}
          <div className="flex-1">
            {/* Favorites Tab */}
            {activeTab === 'favorites' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">My Favorite Properties</h2>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                <div className="mb-6">
                  <input
                    type="text"
                    placeholder="Search properties by title or location..."
                    className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                
                {filteredFavorites.length === 0 ? (
                  <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-gray-500 mb-4">You haven't saved any favorites yet.</div>
                    <Link
                      to="/properties"
                      className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-300"
                    >
                      Browse Properties
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredFavorites.map(property => (
                      <div key={property.id} className="bg-white rounded-lg shadow overflow-hidden hover:shadow-lg transition-shadow duration-300">
                        {/* Property Image */}
                        <div className="relative h-48">
                          <img 
                            src={property.images && property.images.length > 0 
                              ? property.images[0] 
                              : 'https://res.cloudinary.com/dp8bfdbab/image/upload/v1632924835/real_estate/default-property_xqsrzl.jpg'
                            } 
                            alt={property.title}
                            className="w-full h-full object-cover"
                          />
                          <button
                            onClick={() => handleRemoveFavorite(property.favoriteId)}
                            className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow hover:bg-gray-100 text-red-500"
                            aria-label="Remove from favorites"
                          >
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                              <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                            </svg>
                          </button>
                        </div>
                        
                        {/* Property Details */}
                        <div className="p-4">
                          <div className="flex justify-between items-center mb-2">
                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full">
                              {property.type}
                            </span>
                            <span className="text-gray-600 text-sm">
                              {formatDate(property.createdAt)}
                            </span>
                          </div>
                          
                          <h3 className="text-lg font-semibold text-gray-900 mb-1">{property.title}</h3>
                          
                          <div className="flex items-center text-gray-600 text-sm mb-2">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            <span>{property.location}</span>
                          </div>
                          
                          <div className="flex flex-wrap gap-2 mb-3">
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
                          
                          <div className="flex justify-between items-center mt-4">
                            <span className="text-xl font-bold text-blue-600">${formatPrice(property.price)}</span>
                            <Link 
                              to={`/property/${property.id}`} 
                              className="text-blue-600 hover:text-blue-800 text-sm font-medium"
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
            )}
            
            {/* Inquiries Tab */}
            {activeTab === 'inquiries' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">My Inquiries</h2>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                {leads.length === 0 ? (
                  <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-gray-500">You haven't made any inquiries yet.</div>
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
                              Agent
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
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {leads.map(lead => (
                            <tr key={lead.id}>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm font-medium text-gray-900">
                                  {lead.propertyTitle || 'Property'}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <div className="text-sm text-gray-900">
                                  {lead.agentName || 'Agent'}
                                </div>
                              </td>
                              <td className="px-6 py-4">
                                <div className="text-sm text-gray-900 max-w-xs truncate">
                                  {lead.message}
                                </div>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                  ${lead.status === 'new' ? 'bg-blue-100 text-blue-800' : 
                                    lead.status === 'contacted' ? 'bg-yellow-100 text-yellow-800' : 
                                    lead.status === 'viewing-scheduled' ? 'bg-purple-100 text-purple-800' : 
                                    lead.status === 'offer-made' ? 'bg-green-100 text-green-800' : 
                                    lead.status === 'closed' ? 'bg-gray-100 text-gray-800' : 
                                    'bg-red-100 text-red-800'}
                                `}>
                                  {lead.status?.charAt(0).toUpperCase() + lead.status?.slice(1).replace('-', ' ') || 'Unknown'}
                                </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                {formatDate(lead.createdAt)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <Link 
                                  to={`/property/${lead.propertyId}`} 
                                  className="text-blue-600 hover:text-blue-800"
                                >
                                  View Property
                                </Link>
                                {lead.chatId && (
                                  <Link 
                                    to={`/chat/${lead.chatId}`} 
                                    className="text-blue-600 hover:text-blue-800 ml-4"
                                  >
                                    Message Agent
                                  </Link>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* Messages Tab */}
            {activeTab === 'messages' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">My Messages</h2>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                {chats.length === 0 ? (
                  <div className="bg-white rounded-lg shadow p-6 text-center">
                    <div className="text-gray-500">You don't have any message threads yet.</div>
                  </div>
                ) : (
                  <div className="bg-white rounded-lg shadow overflow-hidden">
                    <ul className="divide-y divide-gray-200">
                      {chats.map(chat => (
                        <li key={chat.id}>
                          <Link 
                            to={`/chat/${chat.id}`} 
                            className="block hover:bg-gray-50"
                          >
                            <div className="px-6 py-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center">
                                  <div className="flex-shrink-0">
                                    <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center text-gray-600">
                                      {chat.agentName ? chat.agentName.charAt(0).toUpperCase() : 'A'}
                                    </div>
                                  </div>
                                  <div className="ml-4">
                                    <div className="text-sm font-medium text-gray-900">
                                      {chat.agentName || 'Agent'}
                                    </div>
                                    <div className="text-sm text-gray-500">
                                      {chat.propertyTitle || 'Property Inquiry'}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center">
                                  <div className="text-xs text-gray-500">
                                    {chat.lastMessageAt ? formatDate(chat.lastMessageAt) : formatDate(chat.createdAt)}
                                  </div>
                                  {chat.unreadCount > 0 && (
                                    <div className="ml-2 bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                                      {chat.unreadCount}
                                    </div>
                                  )}
                                  <svg className="ml-2 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                  </svg>
                                </div>
                              </div>
                              {chat.lastMessage && (
                                <div className="mt-2">
                                  <p className="text-sm text-gray-600 truncate">
                                    {chat.lastMessage}
                                  </p>
                                </div>
                              )}
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
