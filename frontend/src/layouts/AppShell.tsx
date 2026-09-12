import { useState, type FC } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export const AppShell: FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas-root text-champagne flex">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] transform transition-transform duration-300 ease-in-out lg:hidden shadow-2xl ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
      </div>

      {/* Desktop Fixed Sidebar */}
      <div className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:z-30 print:hidden">
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 min-h-screen print:pl-0 print:m-0 print:min-h-0 print:w-full">
        <div className="print:hidden">
          <Header onMenuToggle={() => setMobileMenuOpen((prev) => !prev)} />
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 print:p-0 print:m-0 print:w-full">
          <div className="max-w-7xl mx-auto print:max-w-none print:w-full">
            <Outlet />
          </div>
        </main>

        {/* Global Footer */}
        <footer className="border-t border-maroon/50 bg-canvas-surface/80 py-3 px-6 text-center text-xs text-champagne-muted print:hidden">
          Student Information Management System (SIMS) &bull; Academic Year 2024–2025
        </footer>
      </div>
    </div>
  );
};
