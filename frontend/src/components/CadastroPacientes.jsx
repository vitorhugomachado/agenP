import React, { useState } from 'react';
import { Plus, X, User, FolderOpen, ArrowLeft, Edit3, Trash2, CalendarIcon, FileText, Phone, CreditCard, Activity } from 'lucide-react';
import api from '../services/api';

const HOJE = new Date().toISOString().split('T')[0];

export default function CadastroPacientes({ pacientes, refreshPacientes }) {
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(false);

  const [modalPaciente, setModalPaciente] = useState(false);
  const [formPaciente, setFormPaciente] = useState({ id: null, nome: '', cpf: '', telefone: '' });

  const [modalNota, setModalNota] = useState(false);
  const [formNota, setFormNota] = useState({ id: null, data: HOJE, texto: '' });

  const abrirModalPaciente = (paciente = null) => {
    if (paciente) {
        setFormPaciente({ id: paciente.id, nome: paciente.nome, cpf: paciente.cpf, telefone: paciente.telefone });
    } else {
        setFormPaciente({ id: null, nome: '', cpf: '', telefone: '' });
    }
    setModalPaciente(true);
  };

  const salvarPaciente = async (e) => {
    e.preventDefault();
    if(!formPaciente.nome) return alert('O Nome é obrigatório!');
    setLoading(true);
    try {
        if (formPaciente.id) {
            await api.put(`/pacientes/${formPaciente.id}`, formPaciente);
        } else {
            await api.post('/pacientes', formPaciente);
        }
        refreshPacientes();
        setModalPaciente(false);
    } catch (err) {
        alert("Erro ao salvar paciente: " + err.message);
    } finally {
        setLoading(false);
    }
  };

  const deletarPaciente = async (e, id) => {
      e.stopPropagation();
      if(window.confirm('Tem certeza? Todo o histórico de agendamentos e prontuários desse paciente será apagado permanentemente na nuvem.')){
          try {
              await api.delete(`/pacientes/${id}`);
              refreshPacientes();
              if(selectedId === id) setSelectedId(null);
          } catch (err) {
              alert("Erro ao excluir: " + err.message);
          }
      }
  };

  const abrirModalNota = (nota = null) => {
    if (nota) {
        setFormNota({ id: nota.id, data: nota.data, texto: nota.texto });
    } else {
        setFormNota({ id: null, data: HOJE, texto: '' });
    }
    setModalNota(true);
  };

  const salvarNota = async (e) => {
      e.preventDefault();
      if(!formNota.texto || !formNota.data) return alert('Campos obrigatórios!');
      setLoading(true);
      try {
          if (formNota.id) {
              await api.put(`/prontuarios/${formNota.id}`, { data: formNota.data, texto: formNota.texto });
          } else {
              await api.post('/prontuarios', { paciente_id: selectedId, data: formNota.data, texto: formNota.texto });
          }
          refreshPacientes();
          setModalNota(false);
      } catch (err) {
          alert("Erro ao salvar prontuário: " + err.message);
      } finally {
          setLoading(false);
      }
  };

  const deletarNota = async (idNota) => {
      if(window.confirm('Excluir relato permanentemente?')){
          try {
              await api.delete(`/prontuarios/${idNota}`);
              refreshPacientes();
          } catch (err) {
              alert("Erro ao excluir relato: " + err.message);
          }
      }
  };

  const pacienteFocado = pacientes.find(p => p.id === selectedId);

  return (
    <div style={{ width: '100%', height: '100%', paddingBottom: '2rem' }}>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ color: 'var(--primary)', fontWeight: 700 }}>{selectedId ? 'Pasta Clínica' : 'Fichário Digital'}</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {selectedId ? `Sessão de histórico de atendimento.` : 'Sincronizado com PostgreSQL na nuvem.'}
          </p>
        </div>
        
        {!selectedId ? (
            <button className="primary-btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--accent)', borderRadius: '12px' }} onClick={() => abrirModalPaciente()}>
              <Plus size={18} /> Novo Paciente
            </button>
        ) : (
            <button className="primary-btn" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--primary)', borderRadius: '12px' }} onClick={() => setSelectedId(null)}>
              <ArrowLeft size={18} /> Voltar ao Fichário
            </button>
        )}
      </div>

      {/* VISÃO 1: FICHÁRIO */}
      {!selectedId && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem' }}>
            {pacientes.map(pac => (
              <div key={pac.id} className="bento-card" style={{ padding: '1.5rem', display:'flex', flexDirection:'column', gap:'1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
                            <User size={22} color="var(--primary)" />
                        </div>
                        <div>
                            <strong style={{ color: 'var(--primary)', fontSize: '1.15rem', display: 'block', fontWeight: 700 }}>{pac.nome}</strong>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>ID: {pac.id.substring(0,8)} &bull; {pac.prontuarios?.length || 0} Relatos</span>
                        </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                        <button className="icon-action-btn edit" onClick={() => abrirModalPaciente(pac)}><Edit3 size={16}/></button>
                        <button className="icon-action-btn delete" onClick={(e) => deletarPaciente(e, pac.id)}><Trash2 size={16}/></button>
                    </div>
                </div>

                <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                   <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', fontSize:'0.85rem', color:'var(--text-main)' }}>
                      <Phone size={14} color="var(--text-muted)"/> <span>{pac.telefone || 'N/I'}</span>
                   </div>
                   <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', fontSize:'0.85rem', color:'var(--text-main)' }}>
                      <CreditCard size={14} color="var(--text-muted)"/> <span>CPF: {pac.cpf}</span>
                   </div>
                </div>

                <button 
                   style={{ marginTop: '0.5rem', width: '100%', padding: '0.8rem', borderRadius: '12px', border: 'none', background: 'rgba(71, 85, 105, 0.05)', color: 'var(--primary)', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', transition: 'all 0.2s' }}
                   onClick={() => setSelectedId(pac.id)}
                   className="open-folder-btn-bento"
                >
                    <FolderOpen size={18} /> Abrir Pasta Clínica
                </button>
              </div>
            ))}
          </div>
      )}

      {/* VISÃO 2: PASTA CLÍNICA */}
      {selectedId && pacienteFocado && (
          <div className="bento-grid" style={{ gridTemplateColumns: 'minmax(0, 1fr) 350px' }}>
              <div className="bento-card" style={{ padding: '0' }}>
                  <div style={{ padding: '1.5rem', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                     <div style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
                        <FileText size={20} color="var(--accent)"/>
                        <h3 style={{ fontSize: '1.1rem', color: 'var(--primary)', fontWeight: 700 }}>Evoluções do Paciente</h3>
                     </div>
                     <button className="primary-btn" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem', borderRadius: '10px' }} onClick={() => abrirModalNota()}>
                        <Plus size={16} /> Nova Evolução
                     </button>
                  </div>

                  <div style={{ padding: '2rem' }}>
                      <div className="prontuario-timeline" style={{ position: 'relative', paddingLeft: '0.5rem' }}>
                          {(pacienteFocado.prontuarios || []).map((nota) => (
                              <div key={nota.id} style={{ position: 'relative', paddingBottom: '2.5rem', display:'flex', gap:'1.5rem' }}>
                                  <div style={{ width: '2px', background: '#e2e8f0', position: 'absolute', left: '-5px', top: '15px', bottom: '0' }}></div>
                                  <div style={{ width: '12px', height: '12px', borderRadius: '50%', background: 'var(--accent)', border: '3px solid white', position: 'absolute', left: '-10px', top: '5px', boxShadow: '0 0 0 1px #e2e8f0' }}></div>
                                  
                                  <div className="bento-card" style={{ flex: 1, padding: '1.25rem', background: '#f8fafc', border: '1px solid rgba(0,0,0,0.03)', boxShadow: 'none' }}>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                                         <strong style={{ fontSize: '0.8rem', color: 'var(--primary)', display:'flex', alignItems:'center', gap:'0.4rem', fontWeight: 700 }}>
                                            <CalendarIcon size={14} color="var(--text-muted)"/> {nota.data.split('-').reverse().join('/')}
                                         </strong>
                                         <div style={{ display: 'flex', gap: '0.3rem' }}>
                                            <button className="icon-action-btn edit" onClick={() => abrirModalNota(nota)}><Edit3 size={14}/></button>
                                            <button className="icon-action-btn delete" onClick={() => deletarNota(nota.id)}><Trash2 size={14}/></button>
                                         </div>
                                      </div>
                                      <p style={{ fontSize: '0.95rem', color: 'var(--text-main)', whiteSpace: 'pre-wrap', lineHeight: '1.6' }}>
                                          {nota.texto}
                                      </p>
                                  </div>
                              </div>
                          ))}
                          {!pacienteFocado.prontuarios?.length && <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', textAlign:'center', padding:'2rem' }}>Pasta vazia.</div>}
                      </div>
                  </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  <div className="bento-card" style={{ background: 'linear-gradient(135deg, white 0%, #f8fafc 100%)' }}>
                     <div style={{ display:'flex', alignItems:'center', gap:'0.75rem', marginBottom: '1.5rem' }}>
                        <div style={{ background: 'var(--primary)', color: 'white', padding: '0.6rem', borderRadius: '12px' }}>
                            <User size={24}/>
                        </div>
                        <div>
                            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--primary)' }}>{pacienteFocado.nome}</h2>
                            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700 }}>ID: {pacienteFocado.id.substring(0,8)}</span>
                        </div>
                     </div>
                     <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ display:'flex', justifyContent:'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>CPF</span>
                            <strong style={{ fontSize: '0.85rem' }}>{pacienteFocado.cpf}</strong>
                        </div>
                        <div style={{ display:'flex', justifyContent:'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Celular</span>
                            <strong style={{ fontSize: '0.85rem' }}>{pacienteFocado.telefone || 'N/I'}</strong>
                        </div>
                        <div style={{ display:'flex', justifyContent:'space-between', paddingTop: '0.5rem', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Status</span>
                            <span className="trend-badge trend-positive" style={{fontSize:'0.7rem'}}>ATIVO</span>
                        </div>
                     </div>
                  </div>
              </div>
          </div>
      )}

      {/* MODAIS */}
      {modalPaciente && (
          <div className="modal-overlay">
              <div className="modal-content" style={{ borderRadius: '24px', padding: '2.5rem' }}>
                  <button className="modal-close-btn" onClick={() => setModalPaciente(false)}><X size={24}/></button>
                  <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>{formPaciente.id ? 'Editar Cadastro' : 'Novo Paciente'}</h2>
                  <form onSubmit={salvarPaciente} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div className="form-group">
                          <label>Nome Completo</label>
                          <input type="text" className="minimal-input" value={formPaciente.nome} onChange={e => setFormPaciente({...formPaciente, nome: e.target.value})} autoFocus/>
                      </div>
                      <div className="form-group">
                          <label>CPF</label>
                          <input type="text" className="minimal-input" value={formPaciente.cpf} onChange={e => setFormPaciente({...formPaciente, cpf: e.target.value})}/>
                      </div>
                      <div className="form-group">
                          <label>Telefone</label>
                          <input type="text" className="minimal-input" value={formPaciente.telefone} onChange={e => setFormPaciente({...formPaciente, telefone: e.target.value})}/>
                      </div>
                      <button type="submit" className="primary-btn" style={{ marginTop: '1rem' }} disabled={loading}>{loading ? 'Salvando...' : 'Salvar no Fichário'}</button>
                  </form>
              </div>
          </div>
      )}

      {modalNota && (
          <div className="modal-overlay">
              <div className="modal-content" style={{ borderRadius: '24px', padding: '2.5rem', maxWidth: '600px' }}>
                  <button className="modal-close-btn" onClick={() => setModalNota(false)}><X size={24}/></button>
                  <h2 style={{ color: 'var(--primary)', marginBottom: '1.5rem' }}>{formNota.id ? 'Editar Relato' : 'Nova Evolução Clínica'}</h2>
                  <form onSubmit={salvarNota} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div className="form-group">
                          <label>Data</label>
                          <input type="date" className="minimal-input" value={formNota.data} onChange={e => setFormNota({...formNota, data: e.target.value})}/>
                      </div>
                      <div className="form-group">
                          <label>Relato da Sessão</label>
                          <textarea className="minimal-input" style={{ minHeight: '200px', paddingTop: '1rem' }} value={formNota.texto} onChange={e => setFormNota({...formNota, texto: e.target.value})} placeholder="Escreva aqui o relato técnico da sessão..."/>
                      </div>
                      <button type="submit" className="primary-btn" style={{ marginTop: '1rem' }} disabled={loading}>{loading ? 'Gravando Relato...' : 'Salvar Evolução'}</button>
                  </form>
              </div>
          </div>
      )}

    </div>
  );
}
