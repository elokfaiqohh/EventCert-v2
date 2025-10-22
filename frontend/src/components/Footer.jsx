import React from "react";
import { Link } from "react-router-dom";

const Footer = () => {
  return (
    <footer className="text-white body-font bg-gray-900">
      <div className="container py-12 mx-auto px-6 md:px-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Logo & Deskripsi */}
        <div className="flex flex-col space-y-4">
          <div className="flex items-center space-x-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              className="w-10 h-10 text-white p-2 bg-blue-500 rounded-full"
              viewBox="0 0 24 24"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"></path>
            </svg>
            <span className="text-2xl font-semibold">EventCert</span>
          </div>
          <p className="text-sm text-gray-400 leading-relaxed">
            Platform modern untuk manajemen event dan sertifikat digital secara
            efisien dan aman.
          </p>
        </div>

        {/* Quick Links */}
        <div className="ml-8">
          <h3 className="text-lg font-bold mb-4">Quick Links</h3>
          <ul className="space-y-2 text-gray-400">
            <li>
              <Link to="/" className="hover:text-white transition">
                Home
              </Link>
            </li>
            <li>
              <Link to="/events" className="hover:text-white transition">
                Event
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-white transition">
                About
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-white transition">
                Contact
              </Link>
            </li>
          </ul>
        </div>

        {/* Contact Info */}
        <div>
          <h3 className="text-lg font-bold mb-4">Contact</h3>
          <ul className="space-y-2 text-gray-400">
            <li>
              <span className="font-semibold text-white">Email:</span>{" "}
              support@eventcert.id
            </li>
            <li>
              <span className="font-semibold text-white">Phone:</span> +62 812
              3456 7890
            </li>
            <li>
              <span className="font-semibold text-white">Location:</span>{" "}
              Surabaya, Indonesia
            </li>
          </ul>
        </div>

        {/* Follow Us */}
        <div>
          <h3 className="text-lg font-bold mb-4">Follow Us</h3>
          <div className="flex space-x-4 mb-4">
            <a href="#">
              <img
                src="/images/ig.png"
                alt="Instagram"
                className="h-6 w-6 hover:opacity-80"
              />
            </a>
            <a href="#">
              <img
                src="/images/youtube.png"
                alt="YouTube"
                className="h-6 w-6 hover:opacity-80"
              />
            </a>
            <a href="#">
              <img
                src="/images/tiktok.png"
                alt="TikTok"
                className="h-6 w-6 hover:opacity-80"
              />
            </a>
            <a href="#">
              <img
                src="/images/x.png"
                alt="X"
                className="h-6 w-6 hover:opacity-80"
              />
            </a>
            <a href="#">
              <img
                src="/images/linkedin.png"
                alt="LinkedIn"
                className="h-6 w-6 hover:opacity-80"
              />
            </a>
          </div>
          <div className="flex space-x-4 mt-2">
            <a href="#">
              <img
                src="/images/playstore.png"
                alt="Play Store"
                className="h-10 hover:opacity-80"
              />
            </a>
            <a href="#">
              <img
                src="/images/appstore.png"
                alt="App Store"
                className="h-10 hover:opacity-80"
              />
            </a>
          </div>
        </div>
      </div>

      {/* Copyright */}
      <div className="border-t border-gray-700 py-4">
        <p className="text-gray-400 text-sm text-center">
          © 2025 EventCert. All rights reserved.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
