import React from "react";
import { Link } from "react-router-dom";
import { FileText, Github, Twitter, Linkedin } from "lucide-react";

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/10 bg-black/50 backdrop-blur-md py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12">
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold text-xl tracking-tight">
                Resume<span className="text-orange-500">AaaS</span>
              </span>
            </Link>
            <p className="text-white/50 max-w-sm leading-relaxed">
              Empowering college students and job seekers with AI-driven resume analysis, optimization, and professional templates.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-sm uppercase tracking-widest text-white/30 mb-6">Product</h4>
            <ul className="space-y-4">
              <li><Link to="/" className="text-white/70 hover:text-orange-500 transition-colors">Features</Link></li>
              <li><Link to="/" className="text-white/70 hover:text-orange-500 transition-colors">Templates</Link></li>
              <li><Link to="/" className="text-white/70 hover:text-orange-500 transition-colors">Pricing</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-sm uppercase tracking-widest text-white/30 mb-6">Connect</h4>
            <div className="flex items-center gap-4">
              <a href="#" className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-orange-500/20 hover:text-orange-500 transition-all">
                <Github className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-orange-500/20 hover:text-orange-500 transition-all">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="#" className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center hover:bg-orange-500/20 hover:text-orange-500 transition-all">
                <Linkedin className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-6">
          <p className="text-white/30 text-sm">
            &copy; {new Date().getFullYear()} ResumeAaaS. All rights reserved.
          </p>
          <div className="flex items-center gap-8">
            <a href="#" className="text-white/30 hover:text-white transition-colors text-sm">Privacy Policy</a>
            <a href="#" className="text-white/30 hover:text-white transition-colors text-sm">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
