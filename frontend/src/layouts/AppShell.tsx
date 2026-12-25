import { useEffect, useRef, type FC } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export const AppShell: FC = () => {
  const drawerRef = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const closeDrawer = () => drawerRef.current?.close();

  useEffect(() => {
    closeDrawer();
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <dialog
        ref={drawerRef}
        aria-label="Menu"
        onClick={(e) => e.target === e.currentTarget && closeDrawer()}
        className="m-0 h-dvh max-h-none w-72 max-w-[85vw] text-ink backdrop:bg-black/45"
      >
        <Sidebar onCloseMobile={closeDrawer} />
      </dialog>

      <div className="fixed inset-y-0 left-0 hidden w-60 lg:block print:hidden">
        <Sidebar />
      </div>

      <div className="lg:pl-60 print:pl-0">
        <Header onMenuOpen={() => drawerRef.current?.showModal()} />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto max-w-7xl px-4 py-6 outline-none sm:px-6 lg:px-8 lg:py-8 print:max-w-none print:p-0"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
};
