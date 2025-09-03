import React, { useState, useEffect } from 'react';
import HeroSection from '../components/HeroSection';
import PropertyList from '../components/PropertyList';
import TestimonialsSection from '../components/TestimonialsSection';
import AgentShowcase from '../components/AgentShowcase';
import CallToAction from '../components/CallToAction';
import { initializeProperties } from '../services/firebase';

const HomePage = () => {
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const initialize = async () => {
      try {
        console.log("HomePage: Starting initialization");
        await initializeProperties();
        console.log("HomePage: Initialization complete");
      } catch (err) {
        console.error("HomePage: Error during initialization:", err);
      } finally {
        setInitializing(false);
      }
    };

    initialize();
  }, []);

  return (
    <div>
      <HeroSection />
      
      {initializing ? (
        <div className="container mx-auto py-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto"></div>
          <p className="mt-4">Preparing properties data...</p>
        </div>
      ) : (
        <>
          <PropertyList limit={3} showTitle={true} />
          <div className="py-8 bg-gray-50">
            <PropertyList limit={3} showTitle={false} />
          </div>
        </>
      )}
      
      <TestimonialsSection />
      <AgentShowcase />
      <CallToAction />
    </div>
  );
};


export default HomePage;
