import React from 'react';
import { motion } from 'motion/react';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-4"
        >
          <h1 className="text-4xl font-black tracking-tight">Privacy Policy</h1>
          <p className="text-xl text-gray-400">Last updated: April 7, 2026</p>
        </motion.div>

        {/* Content */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Information We Collect</h2>
            <p className="text-gray-400 leading-relaxed">
              We collect information you provide directly to us, such as when you create an account,
              build a resume, or contact support. This includes:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>Personal information: name, email address, phone number</li>
              <li>Account information: password (hashed), preferences, settings</li>
              <li>Resume data: all information you input into your resume builder</li>
              <li>Payment information: we do not store full payment details; this is handled by Razorpay</li>
              <li>Usage data: how you interact with our service</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">How We Use Your Information</h2>
            <p className="text-gray-400 leading-relaxed">
              We use your information to:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>Provide, maintain, and improve our resume building service</li>
              <li>Process payments and manage your account</li>
              <li>Send you technical notices, updates, and security alerts</li>
              <li>Respond to your comments, questions, and provide customer support</li>
              <li>Analyze usage trends and preferences</li>
              <li>Detect, prevent, and address technical issues</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Information Sharing and Disclosure</h2>
            <p className="text-gray-400 leading-relaxed">
              We do not sell your personal information. We may share information in the following circumstances:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>With service providers who help us operate our business</li>
              <li>When required by law, regulation, or legal process</li>
              <li>To protect the rights, property, or safety of ResumeAaaS, our users, or others</li>
              <li>In connection with a merger, acquisition, or sale of assets</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Data Security</h2>
            <p className="text-gray-400 leading-relaxed">
              We implement reasonable security measures to protect your information from unauthorized access,
              alteration, disclosure, or destruction. These include:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>Encryption of data in transit using HTTPS/TLS</li>
              <li>Secure storage of data with Firebase</li>
              <li>Regular security assessments and monitoring</li>
              <li>Access controls and authentication mechanisms</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Your Rights and Choices</h2>
            <p className="text-gray-400 leading-relaxed">
              You have the right to:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>Access, update, or delete your personal information</li>
              <li>Opt-out of marketing communications</li>
              <li>Request a copy of your data in a portable format</li>
              <li>Withdraw consent where we rely on it for processing your data</li>
            </ul>
            <p className="mt-4 text-gray-400">
              To exercise these rights, please contact us at privacy@resumeaaas.vercel.app
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Changes to This Privacy Policy</h2>
            <p className="text-gray-400 leading-relaxed">
              We may update our privacy policy from time to time. We will notify you of any changes
              by posting the new privacy policy on this page and updating the "Last updated" date.
            </p>
          </motion.div>
        </div>

        {/* Footer Links */}
        <div className="text-center mt-12">
          <motion.a
            href="/"
            initial={{ scale: 0.95 }}
            animate={{ scale: 1 }}
            whileHover={{ scale: 1.05 }}
            className="text-gray-400 hover:text-white transition-transform"
          >
            ← Back to Home
          </motion.a>
        </div>
      </div>
    </div>
  );
}