import React, { useState, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import { logout, me } from "../utils/services/AuthService";

const Navbar = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    // cek token di localStorage dan ambil info user
    const token = localStorage.getItem("token");
    if (token) {
      me()
        .then((data) => setUser(data))
        .catch(() => {
          localStorage.removeItem("token");
          setUser(null);
        });
    }
  }, []);

  const handleLogout = () => {
    logout();
    setUser(null);
    navigate("/");
    window.location.reload();
  };

  const linkClass = ({ isActive }) =>
    `mr-5 hover:text-white ${
      isActive
        ? "text-white font-semibold border-b-2 border-blue-500"
        : "text-gray-400"
    }`;

  return (
    <header className="text-gray-400 bg-gray-900 body-font">
      <div className="container flex flex-col flex-wrap items-center p-5 mx-auto md:flex-row">
        <NavLink
          to="/"
          className="flex items-center mb-4 font-medium text-white title-font md:mb-0"
        >
          <span className="ml-3 text-xl">EventCert</span>
        </NavLink>

        <nav className="flex flex-wrap items-center justify-center text-base md:ml-auto">
          <NavLink to="/" className={linkClass}>
            Home
          </NavLink>
          <NavLink to="/events" className={linkClass}>
            Event
          </NavLink>
        </nav>

        {/* Jika user belum login */}
        {!user && (
          <>
            <Link
              to="/login"
              className="inline-flex items-center px-3 py-1 mt-4 mr-3 text-base bg-gray-800 border-0 rounded focus:outline-none hover:bg-gray-700 md:mt-0"
            >
              Login
            </Link>
            <Link
              to="/register"
              className="inline-flex items-center px-3 py-1 mt-4 text-base bg-gray-800 border-0 rounded focus:outline-none hover:bg-gray-700 md:mt-0"
            >
              Register
            </Link>
          </>
        )}

        {/* Jika user sudah login */}
        {user && (
          <div className="relative ml-3">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center px-3 py-1 mt-4 text-base bg-gray-800 border-0 rounded focus:outline-none hover:bg-gray-700 md:mt-0"
            >
              {user.nama || user.name} {/* tampilkan nama */}
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 z-20 w-48 py-1 mt-2 bg-gray-800 rounded-md shadow-lg">
                <Link
                  to="/profile"
                  className="block px-4 py-2 text-sm text-gray-200 hover:bg-gray-700"
                  onClick={() => setDropdownOpen(false)}
                >
                  Profil
                </Link>
                <Link
                  to="/my-events"
                  className="block px-4 py-2 text-sm text-gray-200 hover:bg-gray-700"
                  onClick={() => setDropdownOpen(false)}
                >
                  My Event
                </Link>
                <Link
                  to="/history"
                  className="block px-4 py-2 text-sm text-gray-200 hover:bg-gray-700"
                  onClick={() => setDropdownOpen(false)}
                >
                  History
                </Link>
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full gap-1 px-4 py-2 text-sm text-left text-red-400 hover:bg-gray-700"
                >
                  <LogOut size={16} /> Logout
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
