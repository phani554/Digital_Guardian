"use client";

import React, { useState } from 'react';
import Image from 'next/image';

const projects = [
  {
    title: "Modern Villa in the Suburbs",
    description: "A stunning modern villa featuring clean lines, large glass windows, and a spacious open-plan living area.",
    imageUrl: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?q=80&w=2070&auto=format&fit=crop",
    category: "Residential"
  },
  {
    title: "Downtown Office Complex",
    description: "A state-of-the-art office complex with sustainable design features, providing a productive and inspiring work environment.",
    imageUrl: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2070&auto=format&fit=crop",
    category: "Commercial"
  },
  {
    title: "Luxury Apartment Building",
    description: "An exclusive apartment building offering luxury living with premium amenities and breathtaking city views.",
    imageUrl: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?q=80&w=1974&auto=format&fit=crop",
    category: "Residential"
  },
  {
    title: "Modern Kitchen Renovation",
    description: "A complete kitchen remodel featuring custom cabinetry, quartz countertops, and high-end appliances.",
    imageUrl: "https://images.unsplash.com/photo-1556912173-3bb406ef7e77?q=80&w=2070&auto=format&fit=crop",
    category: "Renovation"
  },
  {
    title: "Corporate Headquarters",
    description: "A landmark corporate headquarters designed to inspire innovation and collaboration among employees.",
    imageUrl: "https://images.unsplash.com/photo-1560439514-4e9645039924?q=80&w=1974&auto=format&fit=crop",
    category: "Commercial"
  },
  {
    title: "Historic Home Restoration",
    description: "Painstaking restoration of a historic property, preserving its classic charm while updating it for modern living.",
    imageUrl: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2070&auto=format&fit=crop",
    category: "Renovation"
  }
];

const categories = ["All", "Residential", "Commercial", "Renovation"];

export default function PortfolioPage() {
  const [filter, setFilter] = useState('All');

  const filteredProjects = projects.filter(project => 
    filter === 'All' || project.category === filter
  );

  return (
    <div className="bg-white py-12">
      <div className="container mx-auto px-6">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">Our Portfolio</h1>
          <p className="text-lg text-gray-600">Explore a selection of our finest work across various sectors.</p>
        </div>

        {/* Filter Buttons */}
        <div className="flex justify-center space-x-2 md:space-x-4 mb-12">
          {categories.map(category => (
            <button
              key={category}
              onClick={() => setFilter(category)}
              className={`px-4 py-2 text-sm md:text-base font-semibold rounded-full transition-colors duration-300 ${
                filter === category 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {category}
            </button>
          ))}
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredProjects.map((project, index) => (
            <div key={index} className="bg-gray-50 rounded-lg shadow-lg overflow-hidden group transform transition-transform duration-300 hover:-translate-y-2">
              <div className="relative h-64 w-full">
                <Image 
                  src={project.imageUrl} 
                  alt={project.title} 
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
              <div className="p-6">
                <h3 className="text-xl font-bold text-gray-800 mb-2">{project.title}</h3>
                <p className="text-gray-600 leading-relaxed">{project.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
