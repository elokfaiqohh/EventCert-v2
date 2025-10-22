import React from "react";
import { Link, NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";

const Navbar = () => {
  const linkClass = ({ isActive }) =>
    `mr-5 hover:text-white ${
      isActive
        ? "text-white font-semibold border-b-2 border-blue-500"
        : "text-gray-400"
    }`;

  return (
    <header className="text-gray-400 bg-gray-900 body-font">
      <div className="container mx-auto flex flex-wrap p-5 flex-col md:flex-row items-center">
        <NavLink
          to="/"
          className="flex title-font font-medium items-center text-white mb-4 md:mb-0"
        >
          <span className="ml-3 text-xl">EventCert</span>
        </NavLink>

        <nav className="md:ml-auto flex flex-wrap items-center text-base justify-center">
          <NavLink to="/" className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={linkClass}>
            Event
          </NavLink>
        </nav>

        <Link
          to="/login"
          className="mr-3 inline-flex items-center bg-gray-800 border-0 py-1 px-3 focus:outline-none hover:bg-gray-700 rounded text-base mt-4 md:mt-0"
        >
          Login
        </Link>
        <Link
          to="/register"
          className="inline-flex items-center bg-gray-800 border-0 py-1 px-3 focus:outline-none hover:bg-gray-700 rounded text-base mt-4 md:mt-0"
        >
          Register
        </Link>
      </div>
    </header>
  );
};

export default Navbar;
