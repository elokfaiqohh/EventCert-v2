import React, { useEffect, useState } from "react";

const Hero = ({ title, subtitle, height = "100vh"  }) => {
  // FIXED IMAGES (tetap, tidak berubah)
  const images = [
    "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
    "https://images.unsplash.com/photo-1532619187608-e5375cab36aa?auto=format&fit=crop&w=800&q=80",
  ];

  const [currentImage, setCurrentImage] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImage((prev) => (prev + 1) % images.length);
    }, 2000);

    return () => clearInterval(interval);
  }, [images.length]);

  return (
    <section
      className={`relative flex items-center justify-center text-center text-white transition-all duration-700 ${height}`}
      style={{
        height: height,
        backgroundImage: `url(${images[currentImage]})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-black/60"></div>

      <div className="relative z-10 max-w-2xl px-4">
        <h1 className="mb-4 text-5xl font-bold">{title}</h1>
        <p className="text-lg text-gray-200">{subtitle}</p>
      </div>
    </section>
  );
};

export default Hero;
