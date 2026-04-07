import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { FileText, LayoutDashboard, LogIn, LogOut, User, Zap } from "lucide-react";
import { auth, signInWithGoogle, logout } from "../firebase";
import { useAuthState } from "react-firebase-hooks/auth";
import { db } from "../firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { useState, useEffect } from "react";

const Navbar: React.FC = () => {
  const [user] = useAuthState(auth);
  const location = useLocation();
  const [credits, setCredits] = useState(0);

  useEffect(() => {
    if (user) {
      const unsub = onSnapshot(doc(db, 'users', user.uid), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          setCredits(data.credits || 0);
        }
      });
      return unsub;
    }
  }, [user]);

  const navItems = [
    { label: "Home", path: "/", icon: null },
    { label: "Dashboard", path: "/dashboard", icon: <LayoutDashboard className="w-4 h-4" />, protected: true },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-white/10 bg-black/50 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center group-hover:rotate-12 transition-transform">
            <FileText className="w-5 h-5 text-white" />
          </div>
          <span className="font-bold text-xl tracking-tight">
            Resume<span className="text-orange-500">AaaS</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <div className="hidden md:flex items-center gap-6">
            {navItems.map((item) => (
              (!item.protected || user) && (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`text-sm font-medium transition-colors hover:text-orange-500 flex items-center gap-1.5 ${
                    location.pathname === item.path ? "text-orange-500" : "text-white/70"
                  }`}
                >
                  {item.icon}
                  {item.label}
                </Link>
              )
            ))}
          </div>

          <div className="h-6 w-px bg-white/10 hidden md:block" />

          {user ? (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm font-medium text-white/70">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ""} className="w-8 h-8 rounded-full border border-white/10" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                )}
                <span className="hidden sm:inline">{user.displayName?.split(" ")[0]}</span>
              </div>

              {/* Credit Badge */}
              <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-orange-500/20 text-orange-400 text-sm font-medium">
                <Zap className="w-4 h-4" />
                <span>⚡ {credits} Credits</span>
              </div>

              <button
                onClick={logout}
                className="p-2 rounded-lg hover:bg-white/5 text-white/70 hover:text-red-400 transition-colors"
                title="Logout"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button
              onClick={signInWithGoogle}
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-medium text-sm flex items-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
