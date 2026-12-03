import { Toaster } from 'react-hot-toast';
import Navbar from './components/common/Navbar.jsx';
import AppRoutes from './routes/AppRoutes.jsx';

export default function App() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <AppRoutes />
      </main>
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
    </div>
  );
}
