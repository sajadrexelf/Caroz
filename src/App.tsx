import { RouterProvider, useRouter } from './lib/router.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { Header } from './components/Header.tsx';
import { Footer } from './components/Footer.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { VehiclesPage } from './pages/VehiclesPage.tsx';
import { VehicleDetailPage } from './pages/VehicleDetailPage.tsx';
import { DealershipsPage } from './pages/DealershipsPage.tsx';
import { DealershipDetailPage } from './pages/DealershipDetailPage.tsx';
import { ShowroomPage } from './pages/ShowroomPage.tsx';
import { AboutPage, ContactPage } from './pages/AboutContactPages.tsx';
import { AuthPage } from './pages/AuthPages.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';

function AppRoutes() {
  const { pathname } = useRouter();

  const renderPage = () => {
    if (pathname === '/') return <HomePage />;
    if (pathname === '/vehicles') return <VehiclesPage />;
    if (pathname.startsWith('/vehicles/')) {
      const id = pathname.slice('/vehicles/'.length).split('/')[0];
      return <VehicleDetailPage vehicleId={id} />;
    }
    if (pathname === '/dealerships') return <DealershipsPage />;
    if (pathname.startsWith('/dealerships/')) {
      const id = pathname.slice('/dealerships/'.length).split('/')[0];
      return <DealershipDetailPage dealershipId={id} />;
    }
    if (pathname === '/showroom') return <ShowroomPage />;
    if (pathname === '/about') return <AboutPage />;
    if (pathname === '/contact') return <ContactPage />;
    if (pathname === '/auth/login') return <AuthPage mode="login" />;
    if (pathname === '/auth/register') return <AuthPage mode="register" />;
    if (pathname === '/dashboard' || pathname.startsWith('/dashboard/')) return <DashboardPage />;
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return <AdminPage />;
    return <HomePage />;
  };

  const hideFooter = pathname === '/showroom';

  return (
    <div className="flex min-h-screen flex-col bg-[#18191A] text-white">
      <Header />
      <main className="flex-1">{renderPage()}</main>
      {!hideFooter && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </RouterProvider>
  );
}
