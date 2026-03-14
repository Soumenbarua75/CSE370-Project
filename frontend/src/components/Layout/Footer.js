import React from 'react';
import { Link } from 'react-router-dom';

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-white border-t border-gray-200">
      <div className="max-w-7xl mx-auto py-12 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-1 gap-8">
          {/* Brand */}
          <div className="col-span-1">
            <h3 className="text-lg font-bold gradient-text mb-4">
              The Student Market
            </h3>
            <p className="text-gray-600 mb-4 max-w-md">
              Your trusted student marketplace for buying and selling textbooks, electronics, 
              furniture, and everything you need for university life.
            </p>
            <p className="text-sm text-gray-500">
              Safe, secure, and designed specifically for students.
            </p>
          </div>
        </div>

        {/* Bottom section */}
        <div className="mt-8 pt-8 border-t border-gray-200">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-500">
              &copy; {currentYear} The Student Market made by Group VI. All rights reserved.
            </p>
            
            <div className="mt-4 md:mt-0 flex space-x-6">
              <a 
                href="/privacy" 
                className="text-sm text-gray-500 hover:text-gray-900 transition-colors duration-200"
              >
                Privacy Policy
              </a>
              <a 
                href="/terms" 
                className="text-sm text-gray-500 hover:text-gray-900 transition-colors duration-200"
              >
                Terms of Service
              </a>
              <a 
                href="/contact" 
                className="text-sm text-gray-500 hover:text-gray-900 transition-colors duration-200"
              >
                Contact Us
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
