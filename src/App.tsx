import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AcessoPage } from './pages/AcessoPage';
import { AgendamentosPage } from './pages/AgendamentosPage';
import { ConsultasPage } from './pages/ConsultasPage';
import { CorpoClinicoPage } from './pages/CorpoClinicoPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExamesCatalogoPage } from './pages/ExamesCatalogoPage';
import { LoginPage } from './pages/LoginPage';
import { PacientesPage } from './pages/PacientesPage';
import { ProntuarioPage } from './pages/ProntuarioPage';

export const AppRoutes: React.FC = () => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm font-medium">
        Carregando sistema...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="pacientes" element={<PacientesPage />} />
        <Route path="pacientes/:id/prontuario" element={<ProntuarioPage />} />
        <Route path="agendamentos" element={<AgendamentosPage />} />
        <Route path="consultas" element={<ConsultasPage />} />
        <Route path="corpo-clinico" element={<CorpoClinicoPage />} />
        <Route path="exames" element={<ExamesCatalogoPage />} />
        <Route path="acesso" element={<AcessoPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
};

export const App: React.FC = () => (
  <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
