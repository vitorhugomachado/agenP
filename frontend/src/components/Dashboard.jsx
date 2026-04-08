import React, { useState, useMemo } from 'react';
import { 
  DollarSign, Clock, CalendarDays, Wallet, TrendingUp, TrendingDown, 
  ChevronRight, Activity, ArrowUpRight, RefreshCw, CheckCircle, Circle,
  LayoutDashboard, Users, CreditCard, Sparkles, Target, Zap
} from 'lucide-react';
import PendometroFiscal from './PendometroFiscal';
import api from '../services/api';

const HOJE = new Date().toISOString().split('T')[0];

export default function Dashboard({ sessoes, pacientes, onPendometroClick, refreshData }) {
  const [filtroTempo, setFiltroTempo] = useState('30d');
  const [loadingId, setLoadingId] = useState(null);

  const saudacao = useMemo(() => {
    const hora = new Date().getHours();
    if (hora < 12) return "Bom dia";
    if (hora < 18) return "Boa tarde";
    return "Boa noite";
  }, []);

  const stats = useMemo(() => {
    let filtradas = [];
    const agora = new Date();
    
    if (filtroTempo === 'hoje') {
      filtradas = sessoes.filter(s => s.data === HOJE);
    } else if (filtroTempo === '7d') {
      const seteDiasAtras = new Date();
      seteDiasAtras.setDate(agora.getDate() - 7);
      filtradas = sessoes.filter(s => new Date(s.data) >= seteDiasAtras && new Date(s.data) <= agora);
    } else if (filtroTempo === '30d') {
      const trintaDiasAtras = new Date();
      trintaDiasAtras.setDate(agora.getDate() - 30);
      filtradas = sessoes.filter(s => new Date(s.data) >= trintaDiasAtras && new Date(s.data) <= agora);
    }

    const recebido = filtradas.reduce((acc, s) => {
        if (s.status_pagamento === 'PAGA') return acc + (Number(s.valor) || 0);
        return acc;
    }, 0);

    const projetado = filtradas.reduce((acc, s) => acc + (Number(s.valor) || 0), 0);
    const pendentePagamento = projetado - recebido;
    
    const metaValor = 20000;
    const metaPerc = Math.min(Math.round((recebido / metaValor) * 100), 100);

    const sparklineData = Array.from({length: 12}).map((_, i) => {
        const d = new Date();
        d.setDate(agora.getDate() - (11 - i));
        const dateStr = d.toISOString().split('T')[0];
        const dayTotal = sessoes
            .filter(s => s.data === dateStr && s.status_pagamento === 'PAGA')
            .reduce((acc, s) => acc + (Number(s.valor) || 0), 0);
        return dayTotal;
    });

    return {
      recebido,
      projetado,
      pendentePagamento,
      consultas: filtradas.length,
      metaPerc: metaPerc || 0,
      sparkline: sparklineData
    };
  }, [sessoes, filtroTempo]);

  const handleConfirmarPagamento = async (id) => {
      setLoadingId(id);
      try {
          await api.put(`/sessoes/${id}`, { status_pagamento: 'PAGA' });
          refreshData();
      } catch (err) {
          console.error(err);
      } finally {
          setLoadingId(null);
      }
  };

  const sessoesDoDia = sessoes.filter(s => s.data === HOJE).sort((a,b) => a.hora.localeCompare(b.hora));

  const renderSparkline = (data, color) => {
    const max = Math.max(...data, 10);
    const width = 120;
    const height = 40;
    const points = data.map((v, i) => `${(i * width) / (data.length - 1)},${height - (v * height) / max}`).join(' ');
    
    return (
        <svg width={width} height={height} style={{ overflow: 'visible' }}>
            <path d={`M ${points}`} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M ${points} V ${height} H 0 Z`} fill={`url(#grad-${color.replace('#','')})`} opacity="0.15" />
            <defs>
                <linearGradient id={`grad-${color.replace('#','')}`} x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor={color} />
                    <stop offset="100%" stopColor="transparent" />
                </linearGradient>
            </defs>
        </svg>
    );
  };

  return (
    <div className="reveal-anim" style={{ width: '100%', padding: '1rem 0 3rem 0' }}>
      
      {/* HEADER PREMIUM */}
      <header style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', marginBottom:'2.5rem' }}>
         <div>
            <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', color:'var(--accent)', marginBottom:'0.5rem' }}>
                <Sparkles size={16} />
                <span style={{ fontSize:'0.75rem', fontWeight:800, textTransform:'uppercase', letterSpacing:'1px' }}>Dashboard Analítico</span>
            </div>
            <h1 className="gradient-text" style={{ fontSize: '2.4rem', fontWeight: 800, margin: '0', letterSpacing:'-1px' }}>
                {saudacao}, Dr(a). Vitor
            </h1>
            <p style={{ color:'var(--text-muted)', fontSize:'0.9rem', marginTop:'0.3rem' }}>Aqui está o panorama da sua clínica hoje.</p>
         </div>

         <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <div className="glass-card" style={{ padding: '0.4rem', borderRadius: '16px', display: 'flex', gap: '0.2rem' }}>
                {['hoje', '7d', '30d'].map(f => (
                    <button 
                        key={f}
                        className={`filter-pill ${filtroTempo === f ? 'active' : ''}`} 
                        onClick={() => setFiltroTempo(f)}
                        style={{ padding: '0.5rem 1rem', fontSize:'0.75rem' }}
                    >
                        {f === 'hoje' ? 'Hoje' : f === '7d' ? '7 Dias' : '30 Dias'}
                    </button>
                ))}
            </div>
            <button className="glass-card" style={{ padding: '0.8rem', borderRadius: '16px', color:'var(--primary)' }} onClick={() => refreshData()}>
                <RefreshCw size={18} />
            </button>
         </div>
      </header>

      <div className="bento-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1.5rem', marginBottom:'2rem' }}>
          
          {/* KPI 1: RECEITA */}
          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.5rem' }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'rgba(16, 185, 129, 0.1)', color:'#059669', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Wallet size={20} />
                  </div>
                  {renderSparkline(stats.sparkline, '#10B981')}
              </div>
              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Recebido Líquido</span>
              <h2 className="stat-value" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--primary)', margin:'0.2rem 0' }}>
                  R$ {stats.recebido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
              <div style={{ display:'flex', alignItems:'center', gap:'0.3rem', color:'#059669', fontSize:'0.75rem', fontWeight:700 }}>
                  <TrendingUp size={14} /> +8.4% <span style={{ color:'var(--text-muted)', fontWeight:500 }}>vs período anterior</span>
              </div>
          </div>

          {/* KPI 2: PROJEÇÃO */}
          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.5rem' }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'rgba(59, 130, 246, 0.1)', color:'#2563eb', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Target size={20} />
                  </div>
                  {renderSparkline([5, 15, 8, 20, 12, 25, 18, 30, 22, 35, 28, 40], '#3b82f6')}
              </div>
              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Projeção Mensal</span>
              <h2 className="stat-value" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--primary)', margin:'0.2rem 0' }}>
                  R$ {stats.projetado.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </h2>
              <div style={{ display:'flex', alignItems:'center', gap:'0.3rem', color:'#3b82f6', fontSize:'0.75rem', fontWeight:700 }}>
                  <Zap size={14} /> Em evolução
              </div>
          </div>

          {/* KPI 3: PACIENTES */}
          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.5rem' }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'rgba(139, 92, 246, 0.1)', color:'#7c3aed', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <Users size={20} />
                  </div>
              </div>
              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Pacientes Ativos</span>
              <h2 className="stat-value" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--primary)', margin:'0.2rem 0' }}>
                  {pacientes.length}
              </h2>
              <p style={{ fontSize:'0.75rem', color:'var(--text-muted)', fontWeight:500 }}>Base de dados atualizada</p>
          </div>

          {/* KPI 4: META */}
          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1rem' }}>
                  <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Meta do Mês</span>
                  <span style={{ color:'var(--accent)', fontWeight:800, fontSize:'0.85rem' }}>{stats.metaPerc}%</span>
              </div>
              <div className="progress-track" style={{ height: '8px', marginBottom:'1rem', borderRadius:10 }}>
                  <div className="progress-fill" style={{ width: `${stats.metaPerc}%`, borderRadius:10 }}></div>
              </div>
              <p style={{ fontSize:'0.75rem', color:'var(--text-muted)', fontWeight:500 }}>Faltam R$ {(20000 - stats.recebido).toLocaleString('pt-BR')} para o objetivo.</p>
          </div>
      </div>

      <div className="bento-grid" style={{ gridTemplateColumns: 'minmax(0, 1.8fr) 1fr', gap: '2rem' }}>
          
          {/* LANÇAMENTOS E TIMELINE */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              
              {/* TIMELINE DE HOJE */}
              <div className="glass-card" style={{ padding:'2rem' }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2rem' }}>
                      <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
                          <div style={{ width:8, height:8, borderRadius:'50%', background:'var(--accent)' }}></div>
                          <h3 style={{ fontWeight:800, color:'var(--primary)' }}>Agenda do Dia</h3>
                      </div>
                      <span style={{ fontSize:'0.8rem', color:'var(--text-muted)', fontWeight:600 }}>{sessoesDoDia.length} sessões hoje</span>
                  </div>

                  <div style={{ display:'flex', flexDirection:'column', gap:'1.2rem' }}>
                      {sessoesDoDia.length > 0 ? sessoesDoDia.map(sessao => (
                          <div key={sessao.id} style={{ display:'flex', gap:'1.5rem', alignItems:'center', padding:'1rem', borderRadius:20, background:'rgba(248, 250, 252, 0.5)', border:'1px solid rgba(226, 232, 240, 0.5)' }}>
                              <div style={{ textAlign:'center', minWidth:60 }}>
                                  <span style={{ fontSize:'0.9rem', fontWeight:800, color:'var(--primary)' }}>{sessao.hora}</span>
                              </div>
                              <div style={{ flex:1 }}>
                                  <strong style={{ display:'block', fontSize:'1rem', color:'var(--primary)', fontWeight:700 }}>{sessao.paciente}</strong>
                                  <span style={{ fontSize:'0.75rem', color:'var(--text-muted)', fontWeight:600 }}>{sessao.tipo}</span>
                              </div>
                              <div style={{ textAlign:'right' }}>
                                  <div style={{ fontSize:'0.9rem', fontWeight:800, color:'var(--primary)', marginBottom:'0.3rem' }}>R$ {Number(sessao.valor).toFixed(2)}</div>
                                  {sessao.status_pagamento === 'PAGA' ? (
                                      <div style={{ display:'flex', alignItems:'center', gap:'0.3rem', color:'#059669', fontSize:'0.65rem', fontWeight:800, background:'#ecfdf5', padding:'0.2rem 0.5rem', borderRadius:6 }}>
                                          <CheckCircle size={12} /> PAGO
                                      </div>
                                  ) : (
                                      <button 
                                        onClick={() => handleConfirmarPagamento(sessao.id)}
                                        disabled={loadingId === sessao.id}
                                        style={{ border:'none', background:'var(--accent)', color:'white', fontSize:'0.65rem', fontWeight:800, padding:'0.3rem 0.8rem', borderRadius:8, cursor:'pointer' }}
                                      >
                                          CONFERIR
                                      </button>
                                  )}
                              </div>
                          </div>
                      )) : (
                          <div style={{ textAlign:'center', padding:'4rem 0', color:'var(--text-muted)' }}>
                              <Activity size={32} opacity="0.1" style={{ marginBottom:'1rem' }}/>
                              <p style={{ fontSize:'0.85rem' }}>Tudo calmo por aqui hoje.</p>
                          </div>
                      )}
                  </div>
              </div>
          </div>

          {/* COLUNA DIREITA: FISCAL & TOOLS */}
          <div style={{ display:'flex', flexDirection:'column', gap:'2rem' }}>
              <PendometroFiscal sessoes={sessoes} onClick={onPendometroClick} />

              <div className="glass-card" style={{ padding:'1.5rem', background:'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color:'white' }}>
                  <h4 style={{ fontWeight:800, marginBottom:'0.5rem' }}>Insights Clínicos</h4>
                  <p style={{ fontSize:'0.8rem', opacity:0.7, marginBottom:'1.5rem' }}>Seu faturamento cresceu 12% este mês. Considere abrir novos horários na terça-feira.</p>
                  <button className="primary-btn" style={{ width:'100%', background:'var(--accent)', color:'white', border:'none', padding:'0.8rem', fontSize:'0.8rem' }}>
                      Ver Relatório Completo
                  </button>
              </div>
          </div>

      </div>

    </div>
  );
}
