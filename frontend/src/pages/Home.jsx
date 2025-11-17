import React, { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Hero from "../components/Hero";
import EventCard from "../components/EventCard";

const HomePage = () => {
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

  const partners = [
    "https://upload.wikimedia.org/wikipedia/commons/4/44/Microsoft_logo.svg",
    "https://upload.wikimedia.org/wikipedia/commons/a/a9/Amazon_logo.svg",
    "https://upload.wikimedia.org/wikipedia/commons/5/51/IBM_logo.svg",
    "https://upload.wikimedia.org/wikipedia/commons/5/50/Oracle_logo.svg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Google_%22G%22_logo.svg/768px-Google_%22G%22_logo.svg.png",
    "https://upload.wikimedia.org/wikipedia/commons/f/fa/Apple_logo_black.svg",
    "https://upload.wikimedia.org/wikipedia/sco/2/21/Nvidia_logo.svg",
    "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Meta_Platforms_Inc._logo.svg/1280px-Meta_Platforms_Inc._logo.svg.png",
  ];

  const scrollRef = useRef(null);

  const scrollLeft = () => {
    scrollRef.current.scrollBy({ left: -400, behavior: "smooth" });
  };

  const scrollRight = () => {
    scrollRef.current.scrollBy({ left: 400, behavior: "smooth" });
  };
  return (
    <>
      <Hero
        title="Welcome to CERT 2025"
        subtitle="Explore upcoming events and be part of something amazing!"
      />

      {/* ========================  ABOUT ====================== */}
      <section className="px-6 text-white bg-gray-900 py-28">
        <div className="container flex flex-col items-center max-w-6xl gap-10 mx-auto md:flex-row">
          {/* Kiri: Teks */}
          <div className="text-left md:w-1/2">
            <h2 className="mb-6 text-4xl font-bold">About EventCert</h2>
            <p className="text-lg leading-relaxed text-gray-400">
              EventCert (Creative Event & Research Technology) adalah platform
              yang mempertemukan para inovator, kreator, dan peneliti muda dalam
              satu panggung kolaborasi. Kami menghadirkan berbagai kegiatan
              seperti kompetisi, seminar, dan workshop teknologi terkini,
              mendorong lahirnya ide-ide baru yang berdampak bagi masa depan.
            </p>
          </div>

          {/* Kanan: Foto */}
          <div className="flex justify-center md:w-1/2">
            <img
              src="https://images.unsplash.com/photo-1522199710521-72d69614c702?auto=format&fit=crop&w=800&q=80"
              alt="Event Collaboration"
              className="object-cover w-full max-w-md shadow-lg rounded-2xl"
            />
          </div>
        </div>
      </section>

      {/* ========================  UPCOMING EVENT ====================== */}
      <section className="relative px-6 py-20 text-black bg-gray-200">
        <div className="container mx-auto max-w-[90%] text-center">
          <h3 className="mb-10 text-3xl font-bold">Upcoming Events</h3>

          {/* Tombol panah kiri */}
          <button
            onClick={scrollLeft}
            className="absolute p-3 -translate-y-1/2 bg-gray-700 rounded-full left-6 top-1/2 hover:bg-gray-600"
          >
            <ChevronLeft size={24} />
          </button>

          {/* Container scrollable */}
          <div
            ref={scrollRef}
            className="flex gap-8 px-2 py-8 overflow-x-auto scroll-smooth no-scrollbar"
          >
            {eventList.map((event, index) => (
              <div key={index} className="shrink-0 w-[350px]">
                <EventCard {...event} />
              </div>
            ))}
          </div>

          {/* Tombol panah kanan */}
          <button
            onClick={scrollRight}
            className="absolute p-3 -translate-y-1/2 bg-gray-700 rounded-full right-6 top-1/2 hover:bg-gray-600"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      </section>

      {/* ========================  OUR PARTNERS ====================== */}
      <section className="py-16 overflow-hidden bg-gray-200">
        <div className="container mx-auto mb-8 text-center">
          <h2 className="mb-4 text-3xl font-bold text-black">Our Partners</h2>
          <p className="text-gray-700">
            Kami berkolaborasi dengan berbagai perusahaan teknologi dan inovasi
            global.
          </p>
        </div>

        {/* Marquee */}
        <div className="relative w-full pt-24 pb-12 overflow-hidden">
          <div className="flex animate-marquee whitespace-nowrap">
            {partners.concat(partners).map((logo, index) => (
              <img
                key={index}
                src={logo}
                alt={`Partner ${index + 1}`}
                className="object-contain h-16 mx-10 transition opacity-80 hover:opacity-100"
              />
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default HomePage;
