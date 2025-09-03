import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { 
  collection, 
  getDocs, 
  query, 
  orderBy, 
  limit, 
  onSnapshot,
  where,
  doc,
  getDoc,
  FirestoreError
} from 'firebase/firestore';
import { app, auth, db, mockData } from '../services/firebase';

// Rest of the component remains the same since mockData is now properly exported
const AdminDashboard = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  
  // State for dashboard data
  const [properties, setProperties] = useState([]);
  const [users, setUsers] = useState([]);
  const [leads, setLeads] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [indexCreationUrls, setIndexCreationUrls] = useState([]);
  const [useMockData, setUseMockData] = useState(false);
  
  // Fetch user role
  useEffect(() => {
    const fetchUserRole = async () => {
      if (currentUser) {
        try {
          // Try to get user role from Firestore
          const userDocRef = doc(db, 'users', currentUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            setUserRole(userData.role || 'customer');
          } else {
            // For demo/development, assume the current user is an admin if doc doesn't exist
            console.warn("User document not found. Using mock data with admin role.");
            setUserRole('admin');
            setUseMockData(true);
          }
        } catch (err) {
          console.error('Error fetching user role:', err);
          setError('Failed to verify user permissions. Using demo mode.');
          // Fall back to mock data for demo purposes
          setUserRole('admin');
          setUseMockData(true);
        }
      }
    };
    
    fetchUserRole();
  }, [currentUser]);
  
  // Fetch dashboard data
  useEffect(() => {
    if (!userRole) return; // Wait until we have the user role
    
    setLoading(true);
    setError(null);
    setIndexCreationUrls([]);
    
    // Check if user has admin or agent permissions
    if (userRole !== 'admin' && userRole !== 'agent') {
      setError('You do not have permission to access this dashboard.');
      setLoading(false);
      return;
    }
    
    // If using mock data (for demo or when Firestore has issues)
    if (useMockData) {
      console.log("Using mock data for dashboard");
      
      // Filter properties for agents
      const filteredProperties = userRole === 'admin' 
        ? mockData.properties 
        : mockData.properties.filter(prop => prop.agentId === currentUser.uid);
      
      setProperties(filteredProperties);
      
      // Only admins can see users
      setUsers(userRole === 'admin' ? mockData.users : []);
      
      // Filter leads for agents
      const filteredLeads = userRole === 'admin'
        ? mockData.leads
        : mockData.leads.filter(lead => lead.agentId === currentUser.uid);
      
      setLeads(filteredLeads);
      
      setLoading(false);
      return;
    }
    
    // Regular Firestore data fetching
    const fetchProperties = async () => {
      try {
        let propertiesData = [];
        
        if (userRole === 'admin') {
          // For admin, get all properties with simpler query to avoid index issues
          const propertiesQuery = query(
            collection(db, 'properties'),
            limit(20)
          );
          const snapshot = await getDocs(propertiesQuery);
          propertiesData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          
          // Sort client-side instead of in query
          propertiesData.sort((a, b) => {
            if (a.createdAt && b.createdAt) {
              return b.createdAt.seconds - a.createdAt.seconds;
            }
            return 0;
          });
        } else {
          try {
            // For agents, simple query by agent ID
            const propertiesQuery = query(
              collection(db, 'properties'),
              where('agentId', '==', currentUser.uid),
              limit(20)
            );
            const snapshot = await getDocs(propertiesQuery);
            propertiesData = snapshot.docs.map(doc => ({
              id: doc.id,
              ...doc.data()
            }));
            
            // Sort client-side
            propertiesData.sort((a, b) => {
              if (a.createdAt && b.createdAt) {
                return b.createdAt.seconds - a.createdAt.seconds;
              }
              return 0;
            });
          } catch (err) {
            console.error("Error fetching agent properties:", err);
            
            // Fallback attempt with even simpler query
            try {
              const fallbackQuery = query(
                collection(db, 'properties')
              );
              const allPropertiesSnapshot = await getDocs(fallbackQuery);
              // Filter agent properties on client side
              propertiesData = allPropertiesSnapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() }))
                .filter(prop => prop.agentId === currentUser.uid);
              
              console.log("Retrieved properties using fallback method");
            } catch (fallbackErr) {
              console.error("Fallback property fetch also failed:", fallbackErr);
              throw fallbackErr; // Re-throw to trigger the outer catch
            }
          }
        }
        
        setProperties(propertiesData);
      } catch (err) {
        console.error("Error in fetchProperties:", err);
        setError("Failed to load property data. Using demo data instead.");
        
        // Fallback to mock data
        const filteredProperties = userRole === 'admin' 
          ? mockData.properties 
          : mockData.properties.filter(prop => prop.agentId === currentUser.uid);
        setProperties(filteredProperties);
      }
    };
    
    const fetchUsers = async () => {
      if (userRole === 'admin') {
        try {
          // Simple query without complex ordering for admins
          const usersQuery = query(collection(db, 'users'), limit(20));
          const snapshot = await getDocs(usersQuery);
          setUsers(snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })));
        } catch (err) {
          console.error("Error fetching users:", err);
        }
      } else {
        // Agents don't need user data
        setUsers([]);
      }
    };
    
    const fetchLeads = async () => {
      try {
        // Different query based on role
        if (userRole === 'admin') {
          const leadsQuery = query(collection(db, 'leads'), limit(20));
          const snapshot = await getDocs(leadsQuery);
          setLeads(snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          })));
        } else {
          // For agents, just get their leads without ordering
          const leadsQuery = query(
            collection(db, 'leads'),
            where('agentId', '==', currentUser.uid)
          );
          const snapshot = await getDocs(leadsQuery);
          
          // Sort client-side
          const leadsData = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
          
          // Sort by creation date if it exists
          leadsData.sort((a, b) => {
            if (a.createdAt && b.createdAt) {
              return b.createdAt.seconds - a.createdAt.seconds;
            }
            return 0;
          });
          
          setLeads(leadsData);
        }
      } catch (err) {
        console.error("Error fetching leads:", err);
        
        // Check for index error
        if (err.message && err.message.includes('index')) {
          const match = err.message.match(/https:\/\/console\.firebase\.google\.com[^\s]+/);
          if (match) {
            setIndexCreationUrls(prev => [...prev, {
              type: 'leads',
              url: match[0]
            }]);
          }
        }
        
        // Set empty leads as fallback
        setLeads([]);
      }
    };
    
    // Execute all fetches and handle completion
    Promise.allSettled([
      fetchProperties(),
      fetchUsers(),
      fetchLeads()
    ]).then(results => {
      // Check if any promises were rejected
      const rejectedPromises = results.filter(result => result.status === 'rejected');
      if (rejectedPromises.length > 0) {
        console.error("Some data fetching operations failed:", rejectedPromises);
        
        // If all operations failed, use mock data
        if (rejectedPromises.length === 3) {
          console.warn("All data fetching failed. Switching to mock data.");
          setUseMockData(true);
          
          // Load mock data
          const filteredProperties = userRole === 'admin' 
            ? mockData.properties 
            : mockData.properties.filter(prop => prop.agentId === currentUser.uid);
          
          setProperties(filteredProperties);
          setUsers(userRole === 'admin' ? mockData.users : []);
          
          const filteredLeads = userRole === 'admin'
            ? mockData.leads
            : mockData.leads.filter(lead => lead.agentId === currentUser.uid);
          
          setLeads(filteredLeads);
          
          setError("Using demo data due to database connection issues.");
        }
      }
    }).finally(() => {
      setLoading(false);
    });
    
  }, [userRole, currentUser, useMockData]);
  
  // Format date safely - works with both Firestore timestamps and mock data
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
      
      return 'Invalid date';
    } catch (error) {
      console.error("Error formatting date:", error);
      return 'Unknown';
    }
  };

  // Add demo data button for development/testing
  const loadDemoData = () => {
    setUseMockData(true);
    setProperties(userRole === 'admin' ? mockData.properties : mockData.properties.filter(p => p.agentId === currentUser.uid));
    setUsers(userRole === 'admin' ? mockData.users : []);
    setLeads(userRole === 'admin' ? mockData.leads : mockData.leads.filter(l => l.agentId === currentUser.uid));
    setError("Using demo data. This is for demonstration purposes only.");
  };
  
  // Handle logout
  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (err) {
      console.error('Error logging out:', err);
      setError('Failed to log out. Please try again.');
    }
  };
  
  // If user doesn't have permission, show an error message
  if (userRole && userRole !== 'admin' && userRole !== 'agent') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-md w-full">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h2>
          <p className="text-gray-700 mb-6">
            You do not have permission to access the admin dashboard.
          </p>
          <div className="flex justify-between">
            <button
              onClick={() => navigate('/home')}
              className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300"
            >
              Go to Homepage
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    );
  }
  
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
        {/* Error Message */}
        {error && (
          <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
            <p>{error}</p>
            {!useMockData && (
              <button 
                onClick={loadDemoData}
                className="mt-2 bg-blue-100 text-blue-800 px-3 py-1 rounded text-sm font-medium"
              >
                Load Demo Data Instead
              </button>
            )}
          </div>
        )}
        
        {/* Demo Mode Indicator */}
        {useMockData && (
          <div className="bg-yellow-50 text-yellow-800 p-4 rounded-md mb-6">
            <p className="font-medium">Demo Mode Active</p>
            <p className="text-sm">Using sample data for demonstration. Database connection not required.</p>
          </div>
        )}
        
        <div className="flex flex-col md:flex-row gap-6">
          {/* Sidebar */}
          <div className="w-full md:w-64 bg-white shadow rounded-lg p-4">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-gray-800">
                {userRole === 'admin' ? 'Admin Dashboard' : 'Agent Dashboard'}
              </h2>
              <p className="text-sm text-gray-600 mt-1">
                Welcome, {currentUser?.displayName || currentUser?.email}
                <span className="block text-xs mt-1">Role: {userRole || 'Unknown'}</span>
              </p>
            </div>
            
            <nav className="space-y-1">
              <button
                onClick={() => setActiveTab('overview')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'overview' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
                Overview
              </button>
              
              <button
                onClick={() => setActiveTab('properties')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'properties' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
                Properties
              </button>
              
              <button
                onClick={() => setActiveTab('users')}
                className={`w-full flex items-center px-4 py-2 text-sm rounded-md ${
                  activeTab === 'users' 
                    ? 'bg-blue-50 text-blue-700' 
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                Users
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
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Inquiries
              </button>
              
              <Link
                to="/home"
                className="w-full flex items-center px-4 py-2 text-sm rounded-md text-gray-700 hover:bg-gray-100"
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                </svg>
                View Website
              </Link>
              
              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="w-full flex items-center px-4 py-2 text-sm rounded-md text-red-600 hover:bg-red-50"
              >
                <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>
            </nav>
          </div>
          
          {/* Main Content */}
          <div className="flex-1">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">Dashboard Overview</h2>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                      <div className="p-3 rounded-full bg-blue-100 text-blue-600">
                        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                        </svg>
                      </div>
                      <div className="ml-4">
                        <h3 className="text-lg font-semibold text-gray-700">Properties</h3>
                        <p className="text-3xl font-bold text-gray-900">{properties.length}</p>
                      </div>
                    </div>
                  </div>
                  
                  {userRole === 'admin' && (
                    <div className="bg-white rounded-lg shadow p-6">
                      <div className="flex items-center">
                        <div className="p-3 rounded-full bg-green-100 text-green-600">
                          <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                          </svg>
                        </div>
                        <div className="ml-4">
                          <h3 className="text-lg font-semibold text-gray-700">Users</h3>
                          <p className="text-3xl font-bold text-gray-900">{users.length}</p>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div className="bg-white rounded-lg shadow p-6">
                    <div className="flex items-center">
                      <div className="p-3 rounded-full bg-purple-100 text-purple-600">
                        <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div className="ml-4">
                        <h3 className="text-lg font-semibold text-gray-700">Inquiries</h3>
                        <p className="text-3xl font-bold text-gray-900">{leads.length}</p>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg shadow overflow-hidden">
                    <div className="px-4 py-5 border-b border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-900">Recent Properties</h3>
                    </div>
                    {properties.length > 0 ? (
                      <ul className="divide-y divide-gray-200 max-h-80 overflow-y-auto">
                        {properties.slice(0, 5).map(property => (
                          <li key={property.id} className="px-4 py-3 hover:bg-gray-50">
                            <Link to={`/property/${property.id}`} className="flex justify-between items-center">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{property.title}</p>
                                <p className="text-sm text-gray-500">{property.city}, {property.state}</p>
                              </div>
                              <span className="text-sm text-gray-500">{formatDate(property.createdAt)}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="p-4 text-center text-gray-500">
                        No properties found. Add a new property to get started.
                      </div>
                    )}
                  </div>
                  
                  <div className="bg-white rounded-lg shadow overflow-hidden">
                    <div className="px-4 py-5 border-b border-gray-200">
                      <h3 className="text-lg font-semibold text-gray-900">Recent Inquiries</h3>
                    </div>
                    {leads.length > 0 ? (
                      <ul className="divide-y divide-gray-200 max-h-80 overflow-y-auto">
                        {leads.slice(0, 5).map(lead => (
                          <li key={lead.id} className="px-4 py-3 hover:bg-gray-50">
                            <div className="flex justify-between items-center">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{lead.propertyTitle || 'Property Inquiry'}</p>
                                <p className="text-sm text-gray-500">From: {lead.customerName || lead.customerEmail || 'Customer'}</p>
                              </div>
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                lead.status === 'new' ? 'bg-blue-100 text-blue-800' : 
                                lead.status === 'contacted' ? 'bg-yellow-100 text-yellow-800' : 
                                'bg-green-100 text-green-800'
                              }`}>
                                {lead.status}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="p-4 text-center text-gray-500">
                        No inquiries found.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* Properties Tab */}
            {activeTab === 'properties' && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-800">All Properties</h2>
                  <Link 
                    to="/property/add" 
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition duration-200"
                  >
                    Add New Property
                  </Link>
                </div>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                <div className="bg-white shadow overflow-hidden rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Property
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Location
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Type
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Price
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {properties.map(property => (
                        <tr key={property.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center">
                              <div className="h-10 w-10 flex-shrink-0 bg-gray-200 rounded-md overflow-hidden">
                                {property.images && property.images.length > 0 ? (
                                  <img 
                                    src={property.images[0]} 
                                    alt={property.title} 
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center text-gray-500">
                                    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                  </div>
                                )}
                              </div>
                              <div className="ml-4">
                                <div className="text-sm font-medium text-gray-900">{property.title}</div>
                                <div className="text-sm text-gray-500">ID: {property.id.slice(0, 8)}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{property.city}, {property.state}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">{property.type}</div>
                            <div className="text-sm text-gray-500">{property.listingType === 'rent' ? 'For Rent' : 'For Sale'}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            ${property.price?.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              Active
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <Link to={`/property/${property.id}`} className="text-blue-600 hover:text-blue-900 mr-4">
                              View
                            </Link>
                            <Link to={`/property/edit/${property.id}`} className="text-indigo-600 hover:text-indigo-900 mr-4">
                              Edit
                            </Link>
                            <button className="text-red-600 hover:text-red-900">
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            
            {/* Users Tab - Only show to admins */}
            {activeTab === 'users' && userRole === 'admin' && (
              <>
                <div>
                  <h2 className="text-2xl font-bold text-gray-800 mb-6">All Users</h2>
                  
                  {error && (
                    <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                      {error}
                    </div>
                  )}
                  
                  <div className="bg-white shadow overflow-hidden rounded-lg">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            User
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Email
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Role
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Joined
                          </th>
                          <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {users.map(user => (
                          <tr key={user.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <div className="h-10 w-10 rounded-full bg-gray-200 flex items-center justify-center">
                                  {user.photoURL ? (
                                    <img 
                                      src={user.photoURL} 
                                      alt={user.displayName} 
                                      className="h-10 w-10 rounded-full"
                                    />
                                  ) : (
                                    <span className="text-gray-700 font-medium text-lg">
                                      {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                                    </span>
                                  )}
                                </div>
                                <div className="ml-4">
                                  <div className="text-sm font-medium text-gray-900">
                                    {user.displayName || 'No Name'}
                                  </div>
                                  <div className="text-sm text-gray-500">ID: {user.id.slice(0, 8)}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="text-sm text-gray-900">{user.email}</div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                ${user.role === 'admin' ? 'bg-purple-100 text-purple-800' : 
                                  user.role === 'agent' ? 'bg-green-100 text-green-800' : 
                                  'bg-gray-100 text-gray-800'}`}>
                                {user.role || 'customer'}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {formatDate(user.createdAt)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                              <Link to={`/admin/users/${user.id}`} className="text-indigo-600 hover:text-indigo-900 mr-4">
                                View
                              </Link>
                              <button 
                                onClick={() => setEditingUser(user)}
                                className="text-blue-600 hover:text-blue-900 mr-4"
                              >
                                Edit
                              </button>
                              <button className="text-red-600 hover:text-red-900">
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                
                {/* Edit User Modal */}
                {editingUser && (
                  <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 w-full max-w-md">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">Edit User</h3>
                      <form>
                        <div className="mb-4">
                          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="name">
                            Name
                          </label>
                          <input
                            id="name"
                            type="text"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            defaultValue={editingUser.displayName}
                          />
                        </div>
                        <div className="mb-4">
                          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="email">
                            Email
                          </label>
                          <input
                            id="email"
                            type="email"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            defaultValue={editingUser.email}
                            disabled
                          />
                        </div>
                        <div className="mb-4">
                          <label className="block text-gray-700 text-sm font-bold mb-2" htmlFor="role">
                            Role
                          </label>
                          <select
                            id="role"
                            className="shadow appearance-none border rounded w-full py-2 px-3 text-gray-700 leading-tight focus:outline-none focus:shadow-outline"
                            defaultValue={editingUser.role}
                          >
                            <option value="customer">Customer</option>
                            <option value="agent">Agent</option>
                            <option value="admin">Admin</option>
                          </select>
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded mr-2"
                            onClick={() => setEditingUser(null)}
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
                          >
                            Save Changes
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}
              </>
            )}
            
            {/* Users Tab - Show message for agents */}
            {activeTab === 'users' && userRole === 'agent' && (
              <div className="bg-yellow-50 text-yellow-800 p-4 rounded-md">
                <h2 className="text-lg font-bold mb-2">Access Restricted</h2>
                <p>Only administrators can access the user management features.</p>
              </div>
            )}
            
            {/* Leads Tab */}
            {activeTab === 'leads' && (
              <div>
                <h2 className="text-2xl font-bold text-gray-800 mb-6">All Inquiries</h2>
                
                {error && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-md mb-6">
                    {error}
                  </div>
                )}
                
                <div className="bg-white shadow overflow-hidden rounded-lg">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Property
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Customer
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Agent
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Date
                        </th>
                        <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {leads.map(lead => (
                        <tr key={lead.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">
                              {lead.propertyTitle || 'Property'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">
                              {lead.customerName || 'Customer'}
                            </div>
                            <div className="text-sm text-gray-500">
                              {lead.customerEmail}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm text-gray-900">
                              {lead.agentName || 'Agent'}
                            </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                              ${lead.status === 'new' ? 'bg-blue-100 text-blue-800' : 
                                lead.status === 'contacted' ? 'bg-yellow-100 text-yellow-800' : 
                                lead.status === 'viewing-scheduled' ? 'bg-purple-100 text-purple-800' : 
                                lead.status === 'offer-made' ? 'bg-green-100 text-green-800' : 
                                lead.status === 'closed' ? 'bg-gray-100 text-gray-800' : 
                                'bg-red-100 text-red-800'}`}>
                              {lead.status?.charAt(0).toUpperCase() + lead.status?.slice(1).replace('-', ' ') || 'Unknown'}
                            </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDate(lead.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                            <Link to={`/admin/leads/${lead.id}`} className="text-indigo-600 hover:text-indigo-900 mr-4">
                              View
                            </Link>
                            <button className="text-red-600 hover:text-red-900">
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
