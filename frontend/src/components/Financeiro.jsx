import React, { useState, useMemo, useEffect } from 'react';
import { 
  TrendingUp, TrendingDown, DollarSign, Wallet, PieChart, ArrowUpRight, 
  PlusCircle, Calendar, Filter, Trash2, CheckCircle2, Landmark, 
  ArrowDownCircle, ArrowUpCircle, Receipt
} from 'lucide-react';
import api from '../services/api';

export default function AnaliseFinanceira({ sessoes, refreshData }) {
  const [movimentos, setMovimentos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ tipo: 'DESPESA', valor: '', categoria: 'Aluguel', data: new Date().toISOString().split('T')[0] });

  const fetchFinanceiro = async () => {
    try {
      const res = await api.get('/financeiro');
      setMovimentos(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinanceiro();
  }, []);

  // Consolidação de Dados
  const financeStats = useMemo(() => {
    // Receitas das sessões PAGAS
    const receitaSessoes = sessoes
      .filter(s => s.status_pagamento === 'PAGA')
      .reduce((acc, s) => acc + (Number(s.valor) || 0), 0);

    // Movimentações manuais (Entradas/Saídas)
    const receitaDireta = movimentos
      .filter(m => m.tipo === 'RECEITA')
      .reduce((acc, m) => acc + (Number(m.valor) || 0), 0);

    const despesas = movimentos
      .filter(m => m.tipo === 'DESPESA')
      .reduce((acc, m) => acc + (Number(m.valor) || 0), 0);

    const receitaTotal = receitaSessoes + receitaDireta;
    const lucroLiquido = receitaTotal - despesas;
    const margem = receitaTotal > 0 ? (lucroLiquido / receitaTotal) * 100 : 0;

    return { total: receitaTotal, despesas, liquido: lucroLiquido, margem: Math.round(margem) };
  }, [sessoes, movimentos]);

  const handleAddMovimento = async (e) => {
    e.preventDefault();
    try {
      await api.post('/financeiro', formData);
      fetchFinanceiro();
      setShowModal(false);
    } catch (e) {
      alert("Erro ao salvar lançamento");
    }
  };

  const handleDeleteMovimento = async (id) => {
    if(window.confirm('Excluir este lançamento permanentemente?')) {
      try {
        await api.delete(`/financeiro/${id}`);
        fetchFinanceiro();
      } catch (e) {
        alert("Erro ao excluir");
      }
    }
  };

  const renderSimpleChart = (data, color, height = 180) => {
    if (data.length === 0) return <div style={{height, display:'flex', alignItems:'center', justifyContent:'center', color:'var(--text-muted)'}}>Sem dados para o gráfico</div>;
    
    const max = Math.max(...data, 100);
    const width = 800;
    const points = data.map((v, i) => `${(i * width) / (data.length - 1)},${height - (v * height) / max}`).join(' ');
    
    return (
      <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
        <defs>
          <linearGradient id="gradFinance" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.2" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`M ${points} V ${height} H 0 Z`} fill="url(#gradFinance)" />
        <path d={`M ${points}`} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  };

  return (
    <div className="reveal-anim" style={{ width: '100%', paddingBottom: '3rem' }}>
      
      {/* HEADER */}
      <header style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2.5rem' }}>
         <div>
            <h1 className="gradient-text" style={{ fontSize: '2.4rem', fontWeight: 800, margin: '0', letterSpacing:'-1px' }}>
                Inteligência Financeira
            </h1>
            <p style={{ color:'var(--text-muted)', fontSize:'0.9rem', marginTop:'0.3rem' }}>Análise profunda de capital, fluxo e rentabilidade clínica.</p>
         </div>
         <button className="primary-btn" onClick={() => setShowModal(true)} style={{ display:'flex', alignItems:'center', gap:'0.75rem', padding:'0.8rem 1.5rem', background:'var(--primary)' }}>
            <PlusCircle size={20} /> Novo Lançamento
         </button>
      </header>

      {/* KPI TOP GRID */}
      <div className="bento-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '1.5rem', marginBottom:'2rem' }}>
          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.2rem' }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'rgba(16, 185, 129, 0.1)', color:'#059669', display:'flex', alignItems:'center', justifyContent:'center' }}><ArrowUpCircle size={20} /></div>
                  <span className="trend-badge trend-positive">Ativo</span>
              </div>
              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Receita Total</span>
              <h2 className="stat-value" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--primary)' }}>R$ {financeStats.total.toLocaleString()}</h2>
          </div>

          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.2rem' }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'rgba(239, 68, 68, 0.1)', color:'#ef4444', display:'flex', alignItems:'center', justifyContent:'center' }}><ArrowDownCircle size={20} /></div>
                  <span style={{ color:'var(--danger)', fontWeight:800, fontSize:'0.7rem' }}>Expurgo</span>
              </div>
              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Despesa Total</span>
              <h2 className="stat-value" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--primary)' }}>R$ {financeStats.despesas.toLocaleString()}</h2>
          </div>

          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.2rem' }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'rgba(59, 130, 246, 0.1)', color:'#2563eb', display:'flex', alignItems:'center', justifyContent:'center' }}><Landmark size={20} /></div>
              </div>
              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Lucro Líquido</span>
              <h2 className="stat-value" style={{ fontSize:'1.8rem', fontWeight:820, color:'var(--success)' }}>R$ {financeStats.liquido.toLocaleString()}</h2>
          </div>

          <div className="glass-card" style={{ padding:'1.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:'1.2rem' }}>
                  <div style={{ width:40, height:40, borderRadius:12, background:'rgba(139, 92, 246, 0.1)', color:'#7c3aed', display:'flex', alignItems:'center', justifyContent:'center' }}><PieChart size={20} /></div>
              </div>
              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)', fontWeight:800, textTransform:'uppercase' }}>Margem de Lucro</span>
              <h2 className="stat-value" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--primary)' }}>{financeStats.margem}%</h2>
          </div>
      </div>

      <div className="bento-grid" style={{ gridTemplateColumns: '1.8fr 1fr', gap: '2rem' }}>
          
          {/* GRÁFICO DE SÉRIE TEMPORAL */}
          <div className="glass-card" style={{ padding:'2.5rem' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2.5rem' }}>
                  <div>
                      <h3 style={{ fontWeight:800, color:'var(--primary)' }}>Sazonalidade Financeira</h3>
                      <p style={{ fontSize:'0.85rem', color:'var(--text-muted)' }}>Métricas de oscilação de capital mensal.</p>
                  </div>
                  <div className="glass-card" style={{ padding:'0.5rem 1rem', display:'flex', gap:'1rem', fontSize:'0.75rem', fontWeight:700 }}>
                      <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}><div style={{width:8, height:8, borderRadius:'50%', background:'var(--accent)'}}></div> Receitas</div>
                      <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}><div style={{width:8, height:8, borderRadius:'50%', background:'var(--danger)'}}></div> Despesas</div>
                  </div>
              </div>
              {renderSimpleChart([5000, 7200, 6800, 9100, 8500, financeStats.total], '#3b82f6')}
          </div>

          {/* LISTA DE TRANSAÇÕES */}
          <div className="glass-card" style={{ display:'flex', flexDirection:'column' }}>
              <div style={{ padding:'1.5rem', borderBottom:'1px solid rgba(226, 232, 240, 0.5)', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <h3 style={{ fontWeight:800, color:'var(--primary)', fontSize:'1rem' }}>Fluxo Recente</h3>
                  <Filter size={18} color="var(--text-muted)" />
              </div>
              <div style={{ flex:1, overflowY:'auto', padding:'1rem', display:'flex', flexDirection:'column', gap:'0.75rem', maxHeight:'450px' }}>
                  {movimentos.map(mov => (
                      <div key={mov.id} className="reveal-anim" style={{ display:'flex', alignItems:'center', gap:'1rem', padding:'1rem', borderRadius:16, background:'rgba(248, 250, 252, 0.5)', border:'1px solid rgba(226, 232, 240, 0.3)' }}>
                          <div style={{ width:40, height:40, borderRadius:12, background: mov.tipo === 'RECEITA' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: mov.tipo === 'RECEITA' ? '#059669' : '#ef4444', display:'flex', alignItems:'center', justifyContent:'center' }}>
                              {mov.tipo === 'RECEITA' ? <ArrowUpRight size={18} /> : <TrendingDown size={18} />}
                          </div>
                          <div style={{ flex:1 }}>
                              <strong style={{ display:'block', fontSize:'0.85rem', color:'var(--primary)' }}>{mov.categoria}</strong>
                              <span style={{ fontSize:'0.7rem', color:'var(--text-muted)' }}>{new Date(mov.data).toLocaleDateString('pt-BR')}</span>
                          </div>
                          <div style={{ textAlign:'right' }}>
                              <div style={{ fontWeight:800, color: mov.tipo === 'RECEITA' ? '#059669' : 'var(--primary)' }}>
                                  {mov.tipo === 'RECEITA' ? '+' : '-'} R$ {Number(mov.valor).toFixed(2)}
                              </div>
                              <button onClick={() => handleDeleteMovimento(mov.id)} style={{ border:'none', background:'transparent', color:'#94a3b8', cursor:'pointer' }}><Trash2 size={12}/></button>
                          </div>
                      </div>
                  ))}
                  {movimentos.length === 0 && <p style={{textAlign:'center', padding:'2rem', color:'var(--text-muted)', fontSize:'0.85rem'}}>Nenhum lançamento manual detectado.</p>}
              </div>
          </div>
      </div>

      {/* MODAL DE NOVO LANÇAMENTO */}
      {showModal && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.4)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000 }}>
            <div className="glass-card reveal-anim" style={{ width:'400px', background:'white', padding:'2.5rem' }}>
                <h3 style={{ fontWeight:800, marginBottom:'1.5rem', color:'var(--primary)' }}>Novo Registro de Fluxo</h3>
                <form onSubmit={handleAddMovimento} style={{ display:'flex', flexDirection:'column', gap:'1.2rem' }}>
                    <div>
                        <label style={{ display:'block', fontSize:'0.7rem', fontWeight:800, color:'var(--text-muted)', marginBottom:'0.4rem' }}>TIPO DE MOVIMENTAÇÃO</label>
                        <select 
                            className="bento-input" 
                            value={formData.tipo}
                            onChange={(e) => setFormData({...formData, tipo: e.target.value})}
                        >
                            <option value="DESPESA">Saída (Despesa)</option>
                            <option value="RECEITA">Entrada (Receita Manual)</option>
                        </select>
                    </div>
                    <div>
                        <label style={{ display:'block', fontSize:'0.7rem', fontWeight:800, color:'var(--text-muted)', marginBottom:'0.4rem' }}>CATEGORIA</label>
                        <input 
                            className="bento-input" 
                            placeholder="Ex: Aluguel, Marketing, Impostos..."
                            value={formData.categoria}
                            onChange={(e) => setFormData({...formData, categoria: e.target.value})}
                        />
                    </div>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'1rem' }}>
                        <div>
                            <label style={{ display:'block', fontSize:'0.7rem', fontWeight:800, color:'var(--text-muted)', marginBottom:'0.4rem' }}>VALOR (R$)</label>
                            <input 
                                className="bento-input" 
                                type="number" 
                                placeholder="0,00"
                                value={formData.valor}
                                onChange={(e) => setFormData({...formData, valor: e.target.value})}
                            />
                        </div>
                        <div>
                            <label style={{ display:'block', fontSize:'0.7rem', fontWeight:800, color:'var(--text-muted)', marginBottom:'0.4rem' }}>DATA</label>
                            <input 
                                className="bento-input" 
                                type="date"
                                value={formData.data}
                                onChange={(e) => setFormData({...formData, data: e.target.value})}
                            />
                        </div>
                    </div>
                    <div style={{ display:'flex', gap:'1rem', marginTop:'1rem' }}>
                        <button type="button" onClick={() => setShowModal(false)} className="nav-btn" style={{ flex:1 }}>Cancelar</button>
                        <button type="submit" className="primary-btn" style={{ flex:2 }}>Salvar Lançamento</button>
                    </div>
                </form>
            </div>
        </div>
      )}

    </div>
  );
}
