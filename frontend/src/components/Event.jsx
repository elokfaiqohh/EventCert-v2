import React, { useRef } from "react";
import EventCard from "./EventCard";
import { ChevronLeft, ChevronRight } from "lucide-react";

const eventList = [
  {
    title: "Hackathon Innovate 2025",
    date: "10–12 November 2025",
    location: "Jakarta Convention Center",
    image:
      "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Tech Research Expo",
    date: "25 November 2025",
    location: "Surabaya Tech Park",
    image:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Startup Pitch Battle",
    date: "5 Desember 2025",
    location: "Bandung Digital Valley",
    image:
      "https://images.unsplash.com/photo-1532619187608-e5375cab36aa?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "AI & Robotics Conference",
    date: "12 Januari 2026",
    location: "Bali International Center",
    image:
      "https://images.unsplash.com/photo-1581090700227-1e37b190418e?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Digital Future Summit",
    date: "20 Februari 2026",
    location: "Yogyakarta Expo Center",
    image:
      "https://images.unsplash.com/photo-1522199710521-72d69614c702?auto=format&fit=crop&w=800&q=80",
  },
];

const Event = () => {
  const scrollRef = useRef(null);

  const scrollLeft = () => {
    scrollRef.current.scrollBy({ left: -400, behavior: "smooth" });
  };

  const scrollRight = () => {
    scrollRef.current.scrollBy({ left: 400, behavior: "smooth" });
  };

  return (
    <section className="bg-gray-900 text-white py-20 px-6 relative">
      <div className="container mx-auto max-w-[90%] text-center">
        <h2 className="text-4xl font-bold mb-10">Upcoming Events</h2>

        {/* Tombol panah kiri */}
        <button
          onClick={scrollLeft}
          className="absolute left-6 top-1/2 -translate-y-1/2 bg-gray-700 hover:bg-gray-600 p-3 rounded-full"
        >
          <ChevronLeft size={24} />
        </button>

        {/* Container scrollable */}
        <div
          ref={scrollRef}
          className="flex gap-8 overflow-x-auto scroll-smooth px-2 py-8 no-scrollbar"
        >
          {eventList.map((event, index) => (
            <div key={index} className="flex-shrink-0 w-[350px]">
              <EventCard {...event} />
            </div>
          ))}
        </div>

        {/* Tombol panah kanan */}
        <button
          onClick={scrollRight}
          className="absolute right-6 top-1/2 -translate-y-1/2 bg-gray-700 hover:bg-gray-600 p-3 rounded-full"
        >
          <ChevronRight size={24} />
        </button>
      </div>
    </section>
  );
};

export default Event;
