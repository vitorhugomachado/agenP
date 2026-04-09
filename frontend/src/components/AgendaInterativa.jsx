import React, { useState, useEffect, useMemo } from 'react';
import { Plus, X, Trash2, Clock, CalendarIcon, CalendarDays, Wallet, Activity, ArrowUpRight, CheckCircle, CreditCard, ChevronLeft, ChevronRight, LayoutGrid, LayoutList, Calendar } from 'lucide-react';
import api from '../services/api';

const HOJE = new Date().toISOString().split('T')[0];

const WORKING_HOURS = [
  '08:00', '09:00', '10:00', '11:00', '12:00', 
  '13:00', '14:00', '15:00', '16:00', '17:00', 
  '18:00', '19:00', '20:00', '21:00', '22:00'
];

const FORM_DEFAULT = {
  id: null,
  modo: 'Avulsa',
  paciente: '',
  cpf: '',
  telefone: '',
  tipo: 'Particular',
  valor: '',
  dataBase: HOJE,
  horaBase: '',
  status_pagamento: 'PENDENTE',
  qtdSessoes: 2,
  pacoteList: []
};

export default function AgendaInterativa({ sessoes, refreshSessoes, pacientes }) {
  const [modalAberto, setModalAberto] = useState(false);
  const [viewMode, setViewMode] = useState('diario'); // diario, semanal, mensal
  const [currentDate, setCurrentDate] = useState(HOJE);
  const [form, setForm] = useState(FORM_DEFAULT);
  const [saving, setSaving] = useState(false);

  // --- HELPERS DE DATA ---
  
  const getStartOfWeek = (d) => {
    const date = new Date(d + 'T12:00:00');
    const day = date.getDay(); // 0 (Sun) to 6 (Sat)
    const diff = date.getDate() - day + (day === 0 ? -6 : 1); // Adjust to Monday
    const monday = new Date(date.setDate(diff));
    return monday.toISOString().split('T')[0];
  };

  const shiftDate = (amount, unit) => {
     const d = new Date(currentDate + 'T12:00:00');
     if (unit === 'day') d.setDate(d.getDate() + amount);
     if (unit === 'week') d.setDate(d.getDate() + (amount * 7));
     if (unit === 'month') d.setMonth(d.getMonth() + amount);
     setCurrentDate(d.toISOString().split('T')[0]);
  };

  const getDaysInMonth = (d) => {
     const date = new Date(d + 'T12:00:00');
     const year = date.getFullYear();
     const month = date.getMonth();
     const firstDay = new Date(year, month, 1).getDay();
     const daysInMonth = new Date(year, month + 1, 0).getDate();
     
     const days = [];
     // Fill blanks for prev month
     const prevMonthLastDay = new Date(year, month, 0).getDate();
     for (let i = firstDay - 1; i >= 0; i--) {
        days.push({ day: prevMonthLastDay - i, month: 'prev', fullDate: '' });
     }
     // Current month
     for (let i = 1; i <= daysInMonth; i++) {
        const fullDate = `${year}-${String(month+1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
        days.push({ day: i, month: 'curr', fullDate });
     }
     // Fill blanks next month (to 42 cells)
     const remaining = 42 - days.length;
     for (let i = 1; i <= remaining; i++) {
        days.push({ day: i, month: 'next', fullDate: '' });
     }
     return days;
  };

  // --- LÓGICA DE NEGÓCIO ---

  const handleDeletar = async (e, id) => {
    e.stopPropagation();
    if (window.confirm('Excluir sessão permanentemente?')) {
      try { await api.delete(`/sessoes/${id}`); refreshSessoes(); } catch (err) { alert(err.message); }
    }
  };

  const abrirModalNovaSessao = (data = currentDate, hora = '08:00') => {
    setForm({ 
        ...FORM_DEFAULT, 
        dataBase: data, 
        horaBase: hora,
        pacoteList: [{data, hora}, {data: '', hora}] 
    });
    setModalAberto(true);
  };

  const abrirModalParaEdicao = (sessao) => {
    setForm({
      ...FORM_DEFAULT,
      id: sessao.id,
      modo: 'Avulsa',
      paciente: sessao.paciente,
      cpf: sessao.cpf,
      telefone: sessao.telefone,
      tipo: sessao.tipo,
      valor: sessao.valor,
      dataBase: sessao.data,
      horaBase: sessao.hora,
      status_pagamento: sessao.status_pagamento || 'PENDENTE'
    });
    setModalAberto(true);
  };

  const handleAdicionarOuEditar = async (e) => {
    e.preventDefault();
    const erros = [];
    if (!form.paciente?.trim()) erros.push("Nome");
    if (form.valor === "") erros.push("Valor");
    if (erros.length > 0) return alert(`Campos obrigatórios: ${erros.join(", ")}`);

    setSaving(true);
    try {
        if (form.id) {
           await api.put(`/sessoes/${form.id}`, { data: form.dataBase, hora: form.horaBase, valor: parseFloat(form.valor), status_pagamento: form.status_pagamento });
        } else {
           if (form.modo === 'Avulsa') {
               await api.post('/sessoes', { data: form.dataBase, hora: form.horaBase, paciente_nome: form.paciente, cpf: form.cpf, telefone: form.telefone, valor: parseFloat(form.valor), status_pagamento: form.status_pagamento });
           } else {
               const promessas = form.pacoteList.map((item, idx) => api.post('/sessoes', { data: item.data, hora: item.hora, paciente_nome: form.paciente + ` (${idx+1}/${form.qtdSessoes})`, cpf: form.cpf, telefone: form.telefone, valor: parseFloat(form.valor), status_pagamento: form.status_pagamento }));
               await Promise.all(promessas);
           }
        }
        refreshSessoes();
        setModalAberto(false);
    } catch (err) { alert("Erro: " + err.message); } finally { setSaving(false); }
  };

  const handleCpfChange = (val) => {
     setForm(prev => {
        const found = (pacientes || []).find(p => p.cpf === val);
        if (found) return { ...prev, cpf: val, paciente: found.nome, telefone: found.telefone };
        return { ...prev, cpf: val };
     });
  };

  const updatePacoteItem = (idx, field, value) => {
      setForm(prev => {
          const newList = [...prev.pacoteList];
          newList[idx][field] = value;
          return { ...prev, pacoteList: newList };
      });
  };

  // --- RENDERERS ---

  const renderDiario = () => (
    <div className="bento-card" style={{ padding: 0 }}>
        <div style={{ padding: '1.25rem 1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Clock size={18} color="var(--primary)" />
            <span style={{ fontWeight: 700, color: 'var(--primary)' }}>{new Date(currentDate + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}</span>
        </div>
        <div className="timeline-container" style={{ padding: '2rem' }}>
        {WORKING_HOURS.map(horario => {
            const sessao = sessoes.find(s => s.data === currentDate && s.hora.startsWith(horario.split(':')[0]));
            return (
            <div key={horario} className="timeline-row">
                <div className="time-label">{horario}</div>
                <div className="timeline-content">
                <div className="timeline-line"></div>
                {sessao ? (
                    <div className={`agenda-slot-daily ${sessao.status_pagamento === 'PAGA' ? 'paid-slot' : (sessao.tipo === 'Particular' ? 'slot-part' : 'slot-conv')}`} onClick={() => abrirModalParaEdicao(sessao)}>
                        <div style={{ flex: 1 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:'0.5rem' }}>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 700 }}>{sessao.hora}</span>
                            {sessao.status_pagamento === 'PAGA' && <CheckCircle size={12} color="#059669" />}
                        </div>
                        <strong style={{ color: 'var(--primary)', fontSize: '1.1rem', display: 'block' }}>{sessao.paciente}</strong>
                        </div>
                        <button onClick={(e) => handleDeletar(e, sessao.id)} className="delete-sessao-btn"><Trash2 size={16} /></button>
                    </div>
                ) : (
                    <div className="empty-slot" onClick={() => abrirModalNovaSessao(currentDate, horario)}>
                    <Plus size={14} /> <span style={{fontSize:'0.8rem'}}>Disponível</span>
                    </div>
                )}
                </div>
            </div>
            );
        })}
        </div>
    </div>
  );

  const renderSemanal = () => {
    const startOfWeek = getStartOfWeek(currentDate);
    const days = Array.from({length: 7}).map((_, i) => {
        const d = new Date(startOfWeek + 'T12:00:00');
        d.setDate(d.getDate() + i);
        return d.toISOString().split('T')[0];
    });

    return (
        <div className="bento-card" style={{ padding: 0, overflowX: 'auto' }}>
            <div className="weekly-container">
                {days.map(d => (
                    <div key={d} className="weekly-column">
                        <div className={`weekly-header-cell ${d === HOJE ? 'today' : ''}`} style={{ background: d === HOJE ? '#f0f9ff' : '' }}>
                            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{new Date(d + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'short' })}</div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: d === HOJE ? 'var(--accent)' : 'var(--primary)' }}>{new Date(d + 'T12:00:00').getDate()}</div>
                        </div>
                        <div style={{ padding: '0.5rem', display:'flex', flexDirection:'column', gap:'0.5rem' }}>
                           {WORKING_HOURS.filter((_, idx) => idx % 2 === 0).map(h => {
                               const sessao = sessoes.find(s => s.data === d && s.hora.startsWith(h.split(':')[0]));
                               return (
                                   <div key={h} onClick={() => sessao ? abrirModalParaEdicao(sessao) : abrirModalNovaSessao(d, h)} style={{ 
                                       minHeight: '60px', borderRadius: '8px', padding: '0.4rem', 
                                       background: sessao ? (sessao.status_pagamento === 'PAGA' ? 'var(--slot-paid)' : '#f8fafc') : 'rgba(0,0,0,0.02)',
                                       border: sessao ? `1px solid ${sessao.status_pagamento === 'PAGA' ? 'var(--slot-paid-border)' : '#e2e8f0'}` : '1px dashed #e2e8f0',
                                       cursor: 'pointer'
                                    }}>
                                       {sessao ? (
                                           <div style={{ overflow: 'hidden' }}>
                                               <div style={{ fontSize:'0.55rem', fontWeight:800, color: 'var(--text-muted)' }}>{sessao.hora}</div>
                                               <div style={{ fontSize:'0.75rem', fontWeight:700, color: 'var(--primary)', whiteSpace:'nowrap', textOverflow:'ellipsis', overflow:'hidden' }}>{sessao.paciente.split(' ')[0]}</div>
                                           </div>
                                       ) : <span style={{fontSize:'0.6rem', color:'#cbd5e1'}}>{h}</span>}
                                   </div>
                               );
                           })}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
  };

  const renderMensal = () => {
    const days = getDaysInMonth(currentDate);
    const monthsNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    const currentMonthLabel = monthsNames[new Date(currentDate + 'T12:00:00').getMonth()];
    
    return (
        <div className="bento-card" style={{ padding: 0 }}>
             <div style={{ padding: '1rem 1.5rem', borderBottom: '1px solid #f1f5f9', fontWeight: 800, color: 'var(--primary)' }}>{currentMonthLabel} {new Date(currentDate).getFullYear()}</div>
             <div className="monthly-grid">
                {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(d => (
                    <div key={d} style={{ padding: '0.75rem', textAlign:'center', fontSize:'0.7rem', fontWeight:900, color:'#94a3b8', background:'#f8fafc' }}>{d}</div>
                ))}
                {days.map((d, i) => {
                    const sessaoNoDia = d.fullDate ? sessoes.filter(s => s.data === d.fullDate) : [];
                    return (
                        <div key={i} className={`monthly-day ${d.month !== 'curr' ? 'other-month' : ''} ${d.fullDate === HOJE ? 'today' : ''}`} onClick={() => {
                            if (d.fullDate) { setCurrentDate(d.fullDate); setViewMode('diario'); }
                        }}>
                            <span className="monthly-day-number">{d.day}</span>
                            <div className="monthly-indicators">
                                {sessaoNoDia.map(s => (
                                    <div key={s.id} className="indicator-dot" style={{ background: s.status_pagamento === 'PAGA' ? '#10B981' : 'var(--accent)' }}></div>
                                ))}
                            </div>
                        </div>
                    );
                })}
             </div>
        </div>
    );
  };

  return (
    <div style={{ width: '100%', height: '100%', paddingBottom: '2rem' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ color: 'var(--primary)', fontWeight: 700 }}>Agenda Master</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Controle multimodal inteligente.</p>
        </div>
        
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          {/* View Toggle Pill */}
          <div style={{ background: 'white', padding: '0.3rem', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', display: 'flex' }}>
              <button className={`filter-pill ${viewMode === 'diario' ? 'active' : ''}`} onClick={() => setViewMode('diario')}><LayoutList size={16}/></button>
              <button className={`filter-pill ${viewMode === 'semanal' ? 'active' : ''}`} onClick={() => setViewMode('semanal')}><LayoutGrid size={16}/></button>
              <button className={`filter-pill ${viewMode === 'mensal' ? 'active' : ''}`} onClick={() => setViewMode('mensal')}><Calendar size={16}/></button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'white', padding: '0.5rem', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
              <button className="icon-action-btn" onClick={() => shiftDate(-1, viewMode === 'diario' ? 'day' : viewMode === 'semanal' ? 'week' : 'month')}><ChevronLeft size={20}/></button>
              <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--primary)', minWidth:'80px', textAlign:'center' }}>
                  {viewMode === 'diario' ? 'Hoje' : viewMode === 'semanal' ? 'Semana' : 'Mês'}
              </span>
              <button className="icon-action-btn" onClick={() => shiftDate(1, viewMode === 'diario' ? 'day' : viewMode === 'semanal' ? 'week' : 'month')}><ChevronRight size={20}/></button>
          </div>

          <button className="primary-btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--accent)', borderRadius: '12px' }} onClick={() => abrirModalNovaSessao()} disabled={saving}>
            <Plus size={18} /> {saving ? '...' : 'Novo'}
          </button>
        </div>
      </div>

      <div className="bento-grid" style={{ gridTemplateColumns: viewMode === 'mensal' ? '1fr' : 'minmax(0, 1fr) 350px' }}>
        
        <div style={{ display:'flex', flexDirection:'column', gap:'1rem' }}>
            {viewMode === 'diario' && renderDiario()}
            {viewMode === 'semanal' && renderSemanal()}
            {viewMode === 'mensal' && renderMensal()}
        </div>

        {viewMode !== 'mensal' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                <div className="bento-card" style={{ background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)' }}>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Faturamento</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                    <div style={{ background: '#ecfdf5', color: '#059669', padding: '0.5rem', borderRadius: '10px' }}><Wallet size={20}/></div>
                    <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--primary)' }}>R$ {sessoes.filter(s => s.data === currentDate).reduce((acc,s) => acc + (Number(s.valor)||0), 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</h2>
                </div>
                </div>
                <div className="bento-card">
                   <div style={{ display:'flex', justifyContent:'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase' }}>Principais Atendimentos</span>
                        <Activity size={18} color="var(--accent)"/>
                   </div>
                   <div style={{ display:'flex', flexDirection:'column', gap:'0.8rem' }}>
                        {sessoes.filter(s => s.data === currentDate).slice(0, 3).map(s => (
                            <div key={s.id} style={{ borderLeft: '3px solid var(--accent)', paddingLeft: '0.8rem' }}>
                                <div style={{ fontSize:'0.85rem', fontWeight:700 }}>{s.paciente}</div>
                                <div style={{ fontSize:'0.7rem', color:'var(--text-muted)' }}>{s.hora} • {s.tipo}</div>
                            </div>
                        ))}
                   </div>
                </div>
            </div>
        )}
      </div>

      {modalAberto && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ borderRadius: '24px', padding: '2.5rem' }}>
            <button className="modal-close-btn" onClick={() => setModalAberto(false)}><X size={24} /></button>
            <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>Agendamento Premium</h2>
            <form onSubmit={handleAdicionarOuEditar} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
              
              <div style={{ display: 'flex', background: '#f1f5f9', padding: '0.3rem', borderRadius: '10px', gap: '0.2rem' }}>
                  <div className="form-group" style={{ flex: 1 }}>
                    <div style={{ display: 'flex', gap: '0.5rem', padding: '0.2rem' }}>
                        <button type="button" className={`filter-pill ${form.status_pagamento === 'PENDENTE' ? 'active' : ''}`} style={{flex:1}} onClick={() => setForm({...form, status_pagamento: 'PENDENTE'})}>Pendente</button>
                        <button type="button" className={`filter-pill ${form.status_pagamento === 'PAGA' ? 'active' : ''}`} style={{flex:1, color: form.status_pagamento === 'PAGA' ? '#059669' : ''}} onClick={() => setForm({...form, status_pagamento: 'PAGA'})}><CheckCircle size={14} style={{marginRight:4}}/> Pago</button>
                    </div>
                  </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label>CPF</label><input type="text" className="minimal-input" value={form.cpf} onChange={e => handleCpfChange(e.target.value)}/></div>
                <div className="form-group"><label>Valor (R$)</label><input type="number" className="minimal-input" value={form.valor} onChange={e => setForm(prev => ({...prev, valor: e.target.value}))}/></div>
              </div>
              <div className="form-group"><label>Paciente</label><input type="text" className="minimal-input" value={form.paciente} onChange={e => setForm(prev => ({...prev, paciente: e.target.value}))}/></div>
              
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group"><label>Data</label><input type="date" className="minimal-input" value={form.dataBase} onChange={e => setForm(prev => ({...prev, dataBase: e.target.value}))}/></div>
                <div className="form-group"><label>Hora</label><input type="time" className="minimal-input" value={form.horaBase} onChange={e => setForm(prev => ({...prev, horaBase: e.target.value}))}/></div>
              </div>

              <button type="submit" className="primary-btn" style={{ background: form.status_pagamento === 'PAGA' ? '#059669' : 'var(--primary)' }} disabled={saving}>
                {saving ? 'Gravando...' : (form.id ? 'Salvar Alterações' : 'Confirmar Todo Agendamento')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
