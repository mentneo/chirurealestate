import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { 
  getChatById, 
  sendMessage, 
  getMessages, 
  markChatAsRead,
  getPropertyById
} from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';

const ChatPage = () => {
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const messagesEndRef = useRef(null);
  
  // Chat states
  const [chat, setChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [property, setProperty] = useState(null);
  
  // Loading and error states
  const [loading, setLoading] = useState(true);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [error, setError] = useState(null);
  
  // Fetch chat data and messages
  useEffect(() => {
    const fetchChatData = async () => {
      try {
        setLoading(true);
        
        // Fetch chat details
        const chatResult = await getChatById(chatId);
        
        if (!chatResult.success) {
          setError('Chat not found');
          setLoading(false);
          return;
        }
        
        const chatData = chatResult.data;
        setChat(chatData);
        
        // Check if user is a participant
        const isParticipant = 
          chatData.customerId === currentUser.uid || 
          chatData.agentId === currentUser.uid;
        
        if (!isParticipant) {
          setError('You do not have permission to view this chat');
          setLoading(false);
          return;
        }
        
        // Fetch property details
        if (chatData.propertyId) {
          const propertyResult = await getPropertyById(chatData.propertyId);
          if (propertyResult.success) {
            setProperty(propertyResult.data);
          }
        }
        
        // Fetch messages
        const messagesResult = await getMessages(chatId);
        if (messagesResult.success) {
          setMessages(messagesResult.data);
        }
        
        // Mark chat as read if user is the recipient
        if (
          (currentUser.uid === chatData.customerId && chatData.customerUnread > 0) ||
          (currentUser.uid === chatData.agentId && chatData.agentUnread > 0)
        ) {
          await markChatAsRead(chatId, currentUser.uid);
        }
        
        setLoading(false);
      } catch (err) {
        setError('Failed to load chat');
        console.error('Error loading chat data:', err);
        setLoading(false);
      }
    };

    if (chatId && currentUser) {
      fetchChatData();
    }
  }, [chatId, currentUser]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle sending a new message
  const handleSendMessage = async (e) => {
    e.preventDefault();
    
    if (!newMessage.trim()) return;
    
    try {
      setSendingMessage(true);
      
      const result = await sendMessage(chatId, {
        text: newMessage.trim(),
        senderId: currentUser.uid,
        senderName: currentUser.fullName || currentUser.email,
        timestamp: new Date()
      });
      
      if (result.success) {
        // Clear input field
        setNewMessage('');
        
        // Add new message to state (optimistic update)
        const newMsg = {
          id: result.id,
          text: newMessage.trim(),
          senderId: currentUser.uid,
          senderName: currentUser.fullName || currentUser.email,
          timestamp: { seconds: Math.floor(Date.now() / 1000) },
          isRead: false
        };
        
        setMessages([...messages, newMsg]);
      } else {
        setError('Failed to send message');
      }
      
      setSendingMessage(false);
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Error sending message:', err);
      setSendingMessage(false);
    }
  };

  // Format timestamp
  const formatMessageTime = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp.seconds * 1000);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Format date for message groups
  const formatMessageDate = (timestamp) => {
    if (!timestamp) return '';
    
    const date = new Date(timestamp.seconds * 1000);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  // Group messages by date
  const getMessageGroups = () => {
    const groups = [];
    let currentDate = null;
    let currentGroup = null;
    
    messages.forEach(message => {
      const messageDate = formatMessageDate(message.timestamp);
      
      if (messageDate !== currentDate) {
        currentDate = messageDate;
        currentGroup = {
          date: currentDate,
          messages: []
        };
        groups.push(currentGroup);
      }
      
      currentGroup.messages.push(message);
    });
    
    return groups;
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto">
          <div className="bg-white shadow rounded-lg p-6">
            <div className="text-red-600 mb-4">{error}</div>
            <button
              onClick={() => navigate(-1)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-300"
            >
              Go Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Check if chat exists
  if (!chat) {
    return (
      <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto">
          <div className="bg-white shadow rounded-lg p-6 text-center">
            <div className="text-gray-600 mb-4">Chat not found</div>
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition duration-300"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isAgent = currentUser.uid === chat.agentId;
  const otherPersonName = isAgent ? chat.customerName : chat.agentName;
  const messageGroups = getMessageGroups();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Chat Header */}
          <div className="bg-white shadow rounded-t-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <button
                  onClick={() => navigate(-1)}
                  className="mr-4 text-gray-600 hover:text-gray-900"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                  </svg>
                </button>
                <div className="flex-shrink-0">
                  <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-semibold">
                    {otherPersonName ? otherPersonName.charAt(0).toUpperCase() : '?'}
                  </div>
                </div>
                <div className="ml-3">
                  <div className="text-lg font-medium text-gray-900">
                    {otherPersonName || (isAgent ? 'Customer' : 'Agent')}
                  </div>
                  <div className="text-sm text-gray-500">
                    {isAgent ? 'Customer' : 'Real Estate Agent'}
                  </div>
                </div>
              </div>
              
              {property && (
                <Link 
                  to={`/property/${property.id}`} 
                  className="flex items-center bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-lg"
                >
                  <div className="h-8 w-8 flex-shrink-0 mr-2">
                    <img 
                      src={property.images && property.images.length > 0 
                        ? property.images[0] 
                        : 'https://res.cloudinary.com/dp8bfdbab/image/upload/v1632924835/real_estate/default-property_xqsrzl.jpg'
                      } 
                      alt={property.title}
                      className="h-full w-full object-cover rounded"
                    />
                  </div>
                  <div className="text-sm text-gray-900 truncate max-w-[150px]">
                    {property.title}
                  </div>
                </Link>
              )}
            </div>
          </div>
          
          {/* Chat Messages */}
          <div className="bg-gray-100 h-[500px] overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-gray-500 text-center">
                  <p>No messages yet</p>
                  <p className="text-sm mt-1">Start the conversation by sending a message</p>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {messageGroups.map((group, groupIndex) => (
                  <div key={groupIndex} className="space-y-4">
                    <div className="flex justify-center">
                      <div className="bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded-full">
                        {group.date}
                      </div>
                    </div>
                    
                    {group.messages.map(message => {
                      const isOwnMessage = message.senderId === currentUser.uid;
                      
                      return (
                        <div 
                          key={message.id} 
                          className={`flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`}
                        >
                          <div 
                            className={`max-w-[75%] rounded-lg px-4 py-2 ${
                              isOwnMessage 
                                ? 'bg-blue-600 text-white' 
                                : 'bg-white text-gray-800'
                            }`}
                          >
                            <div className="text-sm mb-1">
                              {message.text}
                            </div>
                            <div 
                              className={`text-xs flex justify-between items-center ${
                                isOwnMessage ? 'text-blue-200' : 'text-gray-500'
                              }`}
                            >
                              <span>{formatMessageTime(message.timestamp)}</span>
                              {isOwnMessage && (
                                <span className="ml-2">
                                  {message.isRead ? (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                    </svg>
                                  ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                  )}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>
          
          {/* Message Input */}
          <div className="bg-white shadow rounded-b-lg p-4">
            <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 border border-gray-300 rounded-full py-2 px-4 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                disabled={sendingMessage}
              />
              <button
                type="submit"
                disabled={sendingMessage || !newMessage.trim()}
                className={`bg-blue-600 text-white rounded-full p-2 ${
                  sendingMessage || !newMessage.trim() 
                    ? 'opacity-50 cursor-not-allowed' 
                    : 'hover:bg-blue-700'
                }`}
              >
                {sendingMessage ? (
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                  </svg>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
