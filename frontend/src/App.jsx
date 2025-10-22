import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import './App.css'

// Import halaman (sementara dummy)
import Home from "./pages/Home";
import Events from "./pages/EventPage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Footer from "./components/Footer";

function App() {
  return (
    <Router>
      {/* Navbar selalu tampil di semua halaman */}
      <Navbar />

      {/* Isi halaman */}
      <main className="min-h-screen bg-gray-100 text-gray-800">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/events" element={<Events />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Routes>
      </main>

      {/* Footer opsional nanti */}
      <Footer/>

    </Router>
  );
}

export default App;
