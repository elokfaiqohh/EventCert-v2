import React from "react";

const EventCard = ({ title, date, location, image }) => {
  return (
    <div className="bg-gray-800 rounded-xl shadow-lg overflow-hidden transform hover:scale-105 transition duration-300">
      <img src={image} alt={title} className="w-100 h-55 object-cover" />
      <div className="p-5 text-white">
        <h3 className="text-xl font-semibold mb-2">{title}</h3>
        <p className="text-gray-400 text-sm mb-1">📅 {date}</p>
        <p className="text-gray-400 text-sm mb-3">📍 {location}</p>
        <button className="mt-5 bg-blue-600 hover:bg-blue-700 text-white px-4 py-1 rounded-lg">
          View Details
        </button>
      </div>
    </div>
  );
};

export default EventCard;
