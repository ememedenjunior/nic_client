import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useLocation } from "react-router-dom";

export const NicmauriceLogo = () => (
  <svg
    width="36"
    height="36"
    viewBox="0 0 36 36"
    fill="none"
    className="flex-shrink-0"
  >
    <defs>
      <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="50%" stopColor="#8b5cf6" />
        <stop offset="100%" stopColor="#ec4899" />
      </linearGradient>
    </defs>
    <rect width="36" height="36" rx="10" fill="url(#logoGradient)" />
    <path
      d="M10 14 L18 9 L26 14 L26 22 L18 27 L10 22 Z"
      fill="white"
      opacity="0.95"
    />
    <circle cx="18" cy="18" r="3" fill="white" opacity="0.9" />
    <path
      d="M15 20 L18 23 L21 20"
      stroke="white"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    />
  </svg>
);

const NAV = [
  { label: "Home", to: "/academy" },
  { label: "Specializations", to: "/academy/specializations" },
  { label: "Admissions", to: "/academy/admissions" },
  { label: "About", to: "/academy/about" },
];

export const Header = () => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const isActive = (to) => pathname.replace(/\/+$/, "") === to;
  useEffect(() => setOpen(false), [pathname]);

  return (
    <nav className="px-4 sm:px-6 py-4 sticky top-0 bg-white/90 backdrop-blur-lg z-50 border-b border-blue-100">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <Link to="/academy" className="flex items-center space-x-3 group">
          <NicmauriceLogo />
          <div>
            <div className="text-base sm:text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
              Nicmaurice Nursing Academy
            </div>
            <div className="text-xs text-gray-500 -mt-1">Excellence in Nursing Education</div>
          </div>
        </Link>

        <div className="hidden lg:flex space-x-8">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isActive(item.to) ? "page" : undefined}
              className={`text-sm font-medium transition-colors duration-200 hover:text-blue-600 ${isActive(item.to) ? "text-blue-600" : "text-gray-700"}`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center space-x-4">
          <Link to="/academy/login" className="text-gray-700 hover:text-blue-600 transition-colors text-sm font-medium hidden sm:block">
            Student Portal
          </Link>
          <Link to="/academy/enroll">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 sm:px-5 py-2.5 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 text-sm font-medium shadow-md hover:shadow-lg"
            >
              Apply Now
            </motion.button>
          </Link>
          <button
            type="button"
            className="lg:hidden p-2 text-gray-700"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden max-w-7xl mx-auto mt-3 pt-3 border-t border-blue-100 flex flex-col">
          {[...NAV, { label: "Student Portal", to: "/academy/login" }].map((item) => (
            <Link key={item.to} to={item.to} className={`py-3 text-sm font-medium ${isActive(item.to) ? "text-blue-600" : "text-gray-700"}`}>
              {item.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
};
