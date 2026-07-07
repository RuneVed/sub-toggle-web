import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { bootstrapSession, useSession } from '@/auth/session';
import Login from '@/pages/Login';
import Home from '@/pages/Home';
import Add from '@/pages/Add';
import Edit from '@/pages/Edit';

function AuthGate() {
  const session = useSession();

  if (session === null) {
    return <Navigate to="/login" replace />;
  }
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/add" element={<Add />} />
      <Route path="/edit/:id" element={<Edit />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  const [bootstrapped, setBootstrapped] = useState(false);
  const session = useSession();

  useEffect(() => {
    void bootstrapSession().then(() => setBootstrapped(true));
  }, []);

  if (!bootstrapped) {
    return null;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={session ? <Navigate to="/" replace /> : <Login />}
        />
        <Route path="/*" element={<AuthGate />} />
      </Routes>
    </BrowserRouter>
  );
}
