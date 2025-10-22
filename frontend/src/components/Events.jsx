import React, { useState } from "react";
import EventCard from "./EventCard";
import { upcomingEvents, pastEvents } from "../data/eventData"; 

const Events = () => {
  const [showAll, setShowAll] = useState(false);

  const visiblePastEvents = showAll ? pastEvents : pastEvents.slice(0, 9);

  return (
    <div className="bg-gray-950 text-white min-h-screen">
      {/* Hero */}
      <section className="relative text-center py-24 bg-gradient-to-b from-blue-900/60 to-gray-900">
        <h1 className="text-5xl font-extrabold mb-4">Explore Our Events</h1>
        <p className="text-gray-300 text-lg max-w-2xl mx-auto">
          Discover upcoming and past events that bring innovation, collaboration,
          and inspiration together.
        </p>

        {/* Search bar */}
        <div className="mt-8">
          <input
            type="text"
            placeholder="Search events..."
            className="px-6 py-3 w-80 rounded-full text-white bg-gray-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
      </section>

      {/* Upcoming Events */}
      <section className="py-20 px-6 max-w-6xl mx-auto">
        <h2 className="text-3xl font-bold mb-8 border-l-4 border-blue-500 pl-4">
          Upcoming Events
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {upcomingEvents.map((event, index) => (
            <EventCard key={index} {...event} />
          ))}
        </div>
      </section>

      {/* Past Events */}
      <section className="py-20 px-6 max-w-6xl mx-auto bg-gray-900 rounded-3xl">
        <h2 className="text-3xl font-bold mb-8 border-l-4 border-gray-400 pl-4">
          Past Events
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {visiblePastEvents.map((event, index) => (
            <EventCard key={index} {...event} />
          ))}
        </div>

        {/* Show More / Show Less Button */}
        {pastEvents.length > 9 && (
          <div className="text-center mt-10">
            <button
              onClick={() => setShowAll(!showAll)}
              className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-full text-white font-semibold transition-all duration-300"
            >
              {showAll ? "Show Less" : "Show More"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default Events;
