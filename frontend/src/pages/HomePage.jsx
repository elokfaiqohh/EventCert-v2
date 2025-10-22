import React from "react";
import Hero from "../components/Hero"
import About from "../components/About";
import Event from "../components/Event";
import OurPartner from "../components/OurPartner";

const HomePage = () => {
  return (
    <>
      <Hero/>
      <About/>
      <Event/>
      <OurPartner/>
    </>
  );
};

export default HomePage;
