import React from 'react';
import { motion } from 'motion/react';

export default function TermsAndConditions() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-4"
        >
          <h1 className="text-4xl font-black tracking-tight">Terms and Conditions</h1>
          <p className="text-xl text-gray-400">Last updated: April 7, 2026</p>
        </motion.div>

        {/* Content */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Acceptance of Terms</h2>
            <p className="text-gray-400 leading-relaxed">
              By accessing or using the ResumeAaaS website and services, you agree to be bound by these
              Terms and Conditions. If you do not agree with any part of these terms, you must not use our service.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Description of Service</h2>
            <p className="text-gray-400 leading-relaxed">
              ResumeAaaS provides an AI-powered resume builder platform that allows users to:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>Create, edit, and optimize resumes using AI technology</li>
              <li>Choose from multiple professional resume templates</li>
              <li>Export resumes in PDF and DOCX formats</li>
              <li>Purchase credits for resume downloads (1 credit = 1 download)</li>
              <li>Access AI analysis including ATS scoring and plagiarism detection</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">User Accounts</h2>
            <p className="text-gray-400 leading-relaxed">
              To access certain features, you must create an account. You agree to:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain and promptly update your account information</li>
              <li>Be responsible for all activities that occur under your account</li>
              <li>Keep your password secure and confidential</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Credits and Payments</h2>
            <p className="text-gray-400 leading-relaxed">
              Our service operates on a credit-based system:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>New users receive 1 free credit upon signup</li>
              <li>1 credit allows export/download of 1 resume</li>
              <li>Additional credits can be purchased for ₹99 each</li>
              <li>Editing resumes is always free; charges apply only for downloads/exports</li>
              <li>All payments are processed securely through Razorpay</li>
              <li>We do not store full payment card details on our servers</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Intellectual Property</h2>
            <p className="text-gray-400 leading-relaxed">
              The ResumeAaaS service, including all content, features, and functionality, is owned by
              ResumeAaaS and is protected by international copyright, trademark, patent, trade secret, and other
              intellectual property laws.
            </p>
            <p className="mt-4 text-gray-400">
              You retain all rights to any resumes you create using our service. However, by using our service,
              you grant us a worldwide, royalty-free license to host, store, and process your resume data
              solely for the purpose of providing our service to you.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Disclaimer of Warranties</h2>
            <p className="text-gray-400 leading-relaxed">
              The service is provided on an "AS IS" and "AS AVAILABLE" basis. ResumeAaaS expressly disclaims
              all warranties of any kind, whether express or implied, including but not limited to the implied
              warranties of merchantability, fitness for a particular purpose, and non-infringement.
            </p>
            <p className="mt-4 text-gray-400">
              We make no warranty that the service will be uninterrupted, timely, secure, or error-free.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Limitation of Liability</h2>
            <p className="text-gray-400 leading-relaxed">
              To the maximum extent permitted by law, in no event shall ResumeAaaS, its affiliates, officers,
              employees, agents, suppliers, or licensors be liable for any indirect, incidental, special,
              consequential, or punitive damages, or any loss of profits or revenues, whether incurred directly
              or indirectly, or any loss of data, use, goodwill, or other intangible losses, resulting from:
            </p>
            <ul className="list-disc list-inside space-y-2 mt-4 text-gray-400">
              <li>Your access to or use of or inability to access or use the service</li>
              <li>Any conduct or content of any third party on the service</li>
              <li>Any content obtained from the service</li>
              <li>Unauthorized access, alteration, or use of the service or your data</li>
            </ul>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Governing Law and Jurisdiction</h2>
            <p className="text-gray-400 leading-relaxed">
              These Terms shall be governed and construed in accordance with the laws of India, without regard to
              its conflict of law provisions. Any disputes arising under these terms shall be subject to the
              exclusive jurisdiction of the courts located in Chennai, Tamil Nadu, India.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Changes to Terms</h2>
            <p className="text-gray-400 leading-relaxed">
              We reserve the right, at our sole discretion, to modify or replace these Terms at any time.
              If a revision is material, we will provide at least 30 days' notice prior to any new terms taking effect.
              What constitutes a material change will be determined at our sole discretion.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/5 p-6 rounded-xl border border-white/10"
          >
            <h2 className="text-2xl font-black mb-4">Contact Us</h2>
            <p className="text-gray-400 leading-relaxed">
              If you have any questions about these Terms, please contact us at:
            </p>
            <p className="mt-4 font-medium text-white">legal@resumeaaas.vercel.app</p>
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