import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Calendar, Users, Building2, TrendingUp } from 'lucide-react';
import FiscalHub from './components/FiscalHub';
import AgendaInterativa from './components/AgendaInterativa';
import CadastroPacientes from './components/CadastroPacientes';
import Dashboard from './components/Dashboard';
import AnaliseFinanceira from './components/Financeiro';
import api from './services/api';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // ESTADOS GLOBAIS (Consumindo do Banco Real agora)
  const [sessoes, setSessoes] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [filtroFiscalAtivo, setFiltroFiscalAtivo] = useState(false);

  // Lógica de Carregamento Inicial
  const fetchData = async () => {
    try {
        const [resSessoes, resPacientes] = await Promise.all([
            api.get('/sessoes'),
            api.get('/pacientes')
        ]);
        setSessoes(resSessoes.data);
        setPacientes(resPacientes.data);
    } catch (e) {
        console.error("Erro ao carregar dados do Railway:", e);
    } finally {
        setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const irParaFiscalComFiltro = () => {
    setFiltroFiscalAtivo(true);
    setActiveTab('fiscal');
  };

  const navItems = [
    { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'agenda', icon: Calendar, label: 'Agenda' },
    { id: 'pacientes', icon: Users, label: 'Prontuários' },
    { id: 'finance', icon: TrendingUp, label: 'Análise Financeira' },
    { id: 'fiscal', icon: Building2, label: 'Hub Fiscal Gov' }
  ];

  if (loading) {
      return (
          <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-base)' }}>
              <div style={{ textAlign: 'center' }}>
                  <div className="trend-badge trend-positive" style={{ padding: '2rem', borderRadius: '50%', marginBottom: '1rem', display: 'inline-block' }}>
                      <LayoutDashboard size={40} className="spin-slow" />
                  </div>
                  <h2 style={{ color: 'var(--primary)', fontWeight: 700 }}>Conectando ao Railway...</h2>
                  <p style={{ color: 'var(--text-muted)' }}>Sincronizando seu consultório na nuvem.</p>
              </div>
          </div>
      );
  }

  return (
    <div className="app-container">
      {/* Sidebar Desktop */}
      <aside className="sidebar">
        <h1>AgenP</h1>
        <nav>
          {navItems.map(item => (
            <button 
              key={item.id}
              className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'fiscal') setFiltroFiscalAtivo(false);
              }}
            >
              <item.icon size={20} />
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Container */}
      <main className="main-content" style={{ overflowY: 'auto' }}>
        {activeTab === 'dashboard' && (
          <Dashboard 
            sessoes={sessoes} 
            pacientes={pacientes} 
            refreshData={fetchData}
            onPendometroClick={irParaFiscalComFiltro}
            setActiveTab={setActiveTab}
          />
        )}
        {activeTab === 'agenda' && (
            <AgendaInterativa 
                sessoes={sessoes} 
                refreshSessoes={fetchData} 
                pacientes={pacientes} 
                setPacientes={setPacientes}
            />
        )}
        {activeTab === 'pacientes' && (
            <CadastroPacientes 
                pacientes={pacientes} 
                refreshPacientes={fetchData}
            />
        )}
        {activeTab === 'finance' && (
            <AnaliseFinanceira 
                sessoes={sessoes} 
                refreshData={fetchData}
            />
        )}
        {activeTab === 'fiscal' && (
            <FiscalHub 
                sessoes={sessoes} 
                refreshSessoes={fetchData} 
                filtroSomentePendentes={filtroFiscalAtivo} 
            />
        )}
      </main>

      {/* Bottom Nav Mobile */}
      <nav className="bottom-bar">
        {navItems.map(item => (
          <button 
            key={item.id}
            className={`nav-btn ${activeTab === item.id ? 'active' : ''}`}
            onClick={() => {
                setActiveTab(item.id);
                if (item.id !== 'fiscal') setFiltroFiscalAtivo(false);
            }}
          >
            <item.icon size={24} />
            <span style={{ fontSize: '10px' }}>{item.label.split(' ')[0]}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default App;
