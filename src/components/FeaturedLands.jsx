import React from 'react';
import { Link } from 'react-router-dom';

const FeaturedLands = () => {
  // Dummy land data
  const dummyLands = [
    {
      id: 'land1',
      title: 'Lakefront Acreage',
      location: 'Lake Travis, Austin',
      price: 750000,
      area: 5.2,
      type: 'Land',
      description: 'Beautiful lakefront property with stunning views. Perfect for building your dream home.',
      image: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8bGFuZHNjYXBlJTIwbGFrZXxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60'
    },
    {
      id: 'land2',
      title: 'Mountain View Lot',
      location: 'Boulder, Colorado',
      price: 450000,
      area: 3.8,
      type: 'Land',
      description: 'Secluded mountain property with panoramic views and abundant wildlife.',
      image: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTB8fG1vdW50YWluJTIwbGFuZHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60'
    },
    {
      id: 'land3',
      title: 'Desert Ranch Land',
      location: 'Scottsdale, Arizona',
      price: 320000,
      area: 10.5,
      type: 'Land',
      description: 'Expansive desert property with stunning sunsets and native cacti. Zoned for residential development.',
      image: 'https://images.unsplash.com/photo-1509316785289-025f5b846b35?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8ZGVzZXJ0JTIwbGFuZHxlbnwwfHwwfHx8MA%3D%3D&auto=format&fit=crop&w=800&q=60'
    },
    {
      id: 'land4',
      title: 'Coastal Development Parcel',
      location: 'Malibu, California',
      price: 1950000,
      area: 2.3,
      type: 'Land',
      description: 'Prime coastal property with ocean views and easy beach access. Approved for residential construction.',
      image: 'https://images.unsplash.com/photo-1545641203-6f6d26304715?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NHx8Y29hc3RhbCUyMGxhbmR8ZW58MHx8MHx8fDA%3D&auto=format&fit=crop&w=800&q=60'
    }
  ];

  // Format price with commas
  const formatPrice = (price) => {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  return (
    <section className="py-12 bg-gray-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <h2 className="text-3xl font-bold text-gray-900">Featured Land Opportunities</h2>
          <Link to="/search?type=Land" className="text-blue-600 hover:text-blue-800 font-medium">
            View All
          </Link>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {dummyLands.map(land => (
            <div key={land.id} className="bg-white rounded-lg shadow-md overflow-hidden transition-transform duration-300 hover:-translate-y-1 hover:shadow-lg">
              <div className="relative h-48">
                <img 
                  src={land.image} 
                  alt={land.title} 
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-0 left-0 bg-blue-600 text-white px-3 py-1 m-2 rounded-md text-sm font-medium">
                  {land.type}
                </div>
              </div>
              
              <div className="p-4">
                <h3 className="text-xl font-semibold text-gray-900 mb-1">{land.title}</h3>
                <div className="flex items-center text-gray-600 mb-2">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span>{land.location}</span>
                </div>
                
                <div className="flex justify-between items-center mb-3">
                  <div className="text-blue-600 font-bold text-xl">${formatPrice(land.price)}</div>
                  <div className="text-gray-600 text-sm">{land.area} acres</div>
                </div>
                
                <p className="text-gray-600 text-sm mb-4 line-clamp-2">{land.description}</p>
                
                <Link 
                  to={`/property/${land.id}`} 
                  className="block w-full bg-blue-600 hover:bg-blue-700 text-white text-center py-2 rounded-md transition duration-300"
                >
                  View Details
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FeaturedLands;
