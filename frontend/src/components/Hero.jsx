import React, { useEffect, useState } from "react";

const images = [
  "https://images.unsplash.com/photo-1503424886300-4a8ca4b828b5?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1515165562835-c4c6b62e3a43?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1506784365847-bbad939e9335?auto=format&fit=crop&w=1600&q=80",
];

const Hero = () => {
  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % images.length);
    }, 4000); // Ganti setiap 4 detik
    return () => clearInterval(interval);
  }, []);

  return (
    <section
      className="relative h-[80vh] flex items-center justify-center text-center text-white transition-all duration-700"
      style={{
        backgroundImage: `url(${images[currentImage]})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-black bg-opacity-50"></div>
      <div className="relative z-10 max-w-2xl">
        <h1 className="text-5xl font-bold mb-4">Welcome to CERT 2025</h1>
        <p className="text-lg text-gray-200">
          Celebrate innovation, collaboration, and creativity with us. Explore the
          upcoming events and be part of something amazing!
        </p>
      </div>
    </section>
  );
};

export default Hero;
