import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../config/firebase/firebaseconfig';

const Navbar = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');
  const location = useLocation();
  const navigate = useNavigate();

  // Check if the user is logged in
  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setIsLoggedIn(!!user); // if user exists, set isLoggedIn to true
    });
    return () => unsubscribe();
  }, []);

  // Update DOM when theme changes
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  function LogOut() {
    signOut(auth)
      .then(() => {
        console.log('Sign-out successful.');
        navigate('/login');
      })
      .catch((error) => {
        console.error('Sign-out error:', error);
      });
  }

  return (
    <div className="navbar bg-primary text-primary-content shadow-lg px-4 md:px-8 transition-colors duration-300">
      <div className="navbar-start">
        <div className="dropdown">
          <div tabIndex={0} role="button" className="btn btn-ghost lg:hidden">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M4 6h16M4 12h8m-8 6h16"
              />
            </svg>
          </div>
          {/* Conditionally render the dropdown links */}
          {isLoggedIn && (
            <ul
              tabIndex={0}
              className="menu menu-sm dropdown-content bg-base-100 text-base-content rounded-box z-[5] mt-3 w-52 p-2 shadow-2xl border border-base-200"
            >
              <li>
                <Link to="home" className="py-2">Home</Link>
              </li>
              <li>
                <Link to="dashboard" className="py-2">Dashboard</Link>
              </li>
              <li>
                <Link to="profile" className="py-2">Profile</Link>
              </li>
            </ul>
          )}
        </div>
        <Link to="home" className="btn btn-ghost text-xl font-bold tracking-tight font-serif text-white hover:bg-white/10">
          ✍️ BlogSpace
        </Link>
      </div>

      <div className="navbar-center hidden lg:flex">
        {/* Conditionally render the navigation links */}
        {isLoggedIn && (
          <ul className="menu menu-horizontal px-1 text-[1rem] gap-2 font-semibold">
            <li>
              <Link to="home" className="rounded-lg hover:bg-white/10 text-white py-2 px-4 transition-colors">Home</Link>
            </li>
            <li>
              <Link to="dashboard" className="rounded-lg hover:bg-white/10 text-white py-2 px-4 transition-colors">Dashboard</Link>
            </li>
            <li>
              <Link to="profile" className="rounded-lg hover:bg-white/10 text-white py-2 px-4 transition-colors">Profile</Link>
            </li>
          </ul>
        )}
      </div>

      <div className="navbar-end gap-2">
        {/* Theme Switcher Button */}
        <button
          onClick={toggleTheme}
          className="btn btn-ghost btn-circle text-white hover:bg-white/10 transition-transform duration-300 hover:rotate-12"
          aria-label="Toggle Theme"
        >
          {theme === 'light' ? (
            // Moon icon (for dark mode selection)
            <svg className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path d="M21.64,13a1,1,0,0,0-1.05-.14,8.05,8.05,0,0,1-3.37.73A8.15,8.15,0,0,1,9.08,5.49a8.59,8.59,0,0,1,.25-2A1,1,0,0,0,8,2.36,10.14,10.14,0,1,0,22,10.5A1,1,0,0,0,21.64,13Z"/>
            </svg>
          ) : (
            // Sun icon (for light mode selection)
            <svg className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
              <path d="M12,7a5,5,0,1,0,5,5A5,5,0,0,0,12,7Zm0,8a3,3,0,1,1,3-3A3,3,0,0,1,12,15Zm0-11a1,1,0,0,0,1-1V3a1,1,0,0,0-2,0V4A1,1,0,0,0,12,4Zm0,16a1,1,0,0,0-1,1v1a1,1,0,0,0,2,0V21A1,1,0,0,0,12,20ZM5.64,7.05a1,1,0,0,0,.7.29,1,1,0,0,0,.71-.29,1,1,0,0,0,0-1.41l-.71-.71A1,1,0,0,0,4.93,6.34Zm12.72,9.9a1,1,0,0,0,.7.29,1,1,0,0,0,.71-.29,1,1,0,0,0,0-1.41l-.71-.71a1,1,0,0,0-1.41,1.41ZM5,12a1,1,0,0,0-1-1H3a1,1,0,0,0,0,2H4A1,1,0,0,0,5,12Zm15-1H19a1,1,0,0,0,0,2h1a1,1,0,0,0,0-2Zm-1.8-5.66a1,1,0,0,0,0,1.41l.71.71a1,1,0,0,0,1.41,0,1,1,0,0,0,0-1.41l-.71-.71A1,1,0,0,0,17.2,4.34ZM6.34,19.07a1,1,0,0,0,.7.29,1,1,0,0,0,.71-.29,1,1,0,0,0,0-1.41l-.71-.71a1,1,0,0,0-1.41,1.41Z"/>
            </svg>
          )}
        </button>

        {isLoggedIn ? (
          <button onClick={LogOut} className="btn btn-ghost text-white font-semibold hover:bg-white/10 rounded-lg">
            Log Out
          </button>
        ) : location.pathname === '/register' ? (
          <Link to="/login" className="btn btn-ghost text-white font-semibold hover:bg-white/10 rounded-lg">
            Login
          </Link>
        ) : location.pathname === '/login' ? (
          <Link to="/register" className="btn btn-ghost text-white font-semibold hover:bg-white/10 rounded-lg">
            Signup
          </Link>
        ) : (
          <Link to="/register" className="btn btn-ghost text-white font-semibold hover:bg-white/10 rounded-lg">
            Signup
          </Link>
        )}
      </div>
    </div>
  );
};

export default Navbar;