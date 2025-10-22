import React from "react";

const OurPartner = () => {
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

  return (
    <section className="bg-gray-100 py-16 overflow-hidden">
      <div className="container mx-auto text-center mb-8">
        <h2 className="text-3xl font-bold text-black mb-4">Our Partners</h2>
        <p className="text-gray-700">
          Kami berkolaborasi dengan berbagai perusahaan teknologi dan inovasi
          global.
        </p>
      </div>

      {/* Marquee */}
      <div className="relative pt-24 pb-12 w-full overflow-hidden">
        <div className="flex animate-marquee whitespace-nowrap">
          {partners.concat(partners).map((logo, index) => (
            <img
              key={index}
              src={logo}
              alt={`Partner ${index + 1}`}
              className="h-16 mx-10 object-contain opacity-80 hover:opacity-100 transition"
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default OurPartner;
