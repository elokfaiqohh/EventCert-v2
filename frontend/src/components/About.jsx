import React from "react";

const About = () => {
  return (
    <section className="bg-gray-900 text-white py-28 px-6">
      <div className="container mx-auto max-w-6xl flex flex-col md:flex-row items-center gap-10">
        {/* Kiri: Teks */}
        <div className="md:w-1/2 text-left">
          <h2 className="text-4xl font-bold mb-6">About EventCert</h2>
          <p className="text-gray-400 leading-relaxed text-lg">
            EventCert (Creative Event & Research Technology) adalah platform
            yang mempertemukan para inovator, kreator, dan peneliti muda dalam
            satu panggung kolaborasi. Kami menghadirkan berbagai kegiatan seperti
            kompetisi, seminar, dan workshop teknologi terkini, mendorong lahirnya
            ide-ide baru yang berdampak bagi masa depan.
          </p>
        </div>

        {/* Kanan: Foto */}
        <div className="md:w-1/2 flex justify-center">
          <img
            src="https://images.unsplash.com/photo-1522199710521-72d69614c702?auto=format&fit=crop&w=800&q=80"
            alt="Event Collaboration"
            className="rounded-2xl shadow-lg w-full max-w-md object-cover"
          />
        </div>
      </div>
    </section>
  );
};

export default About;
