import React, { useState } from "react";
import Hero from "../components/Hero";
import EventCard from "../components/EventCard";
import { upcomingEvents, pastEvents } from "../data/eventData";

const EventPage = () => {
  const [showAll, setShowAll] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Filter events by search term
  const filteredUpcoming = upcomingEvents.filter((event) =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const filteredPast = pastEvents.filter((event) =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const visiblePastEvents = showAll ? filteredPast : filteredPast.slice(0, 9);

  return (
    <div className="text-white bg-gray-950">
      {/* HERO SECTION */}
      <Hero
        title="Explore Exciting Webinars"
        subtitle="Discover open webinars you can join instantly. Simple registration, seamless experience."
        height="70vh"
      />

      {/* SEARCH BAR BELOW HERO */}
      <div className="relative z-20 flex justify-center -mt-40 mb-30">
        <input
          type="text"
          placeholder="Search events..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="px-6 py-3 text-white placeholder-gray-400 rounded-full shadow-lg w-110 bg-gray-800/80 focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      {/* UPCOMING EVENTS */}
      <section className="max-w-6xl px-6 py-20 mx-auto">
        <h2 className="pl-4 mb-8 text-3xl font-bold border-l-4 border-blue-500">
          Upcoming Events
        </h2>
        <div className="grid gap-8 md:grid-cols-3">
          {filteredUpcoming.map((event, index) => (
            <EventCard key={index} {...event} />
          ))}
        </div>
      </section>

      {/* PAST EVENTS */}
      <section className="max-w-6xl px-6 py-20 mx-auto">
        <h2 className="pl-4 mb-8 text-3xl font-bold border-l-4 border-gray-400">
          Past Events
        </h2>
        <div className="max-w-6xl px-6 py-10 mx-auto bg-gray-900 rounded-3xl">
          <div className="grid gap-8 md:grid-cols-3">
            {visiblePastEvents.map((event, index) => (
              <EventCard key={index} {...event} />
            ))}
          </div>
        </div>

        {/* Show More / Show Less Button */}
        {pastEvents.length > 9 && (
          <div className="mt-10 text-center">
            <button
              onClick={() => setShowAll(!showAll)}
              className="px-6 py-3 font-semibold text-white transition-all duration-300 bg-blue-600 rounded-full hover:bg-blue-700"
            >
              {showAll ? "Show Less" : "Show More"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default EventPage;
