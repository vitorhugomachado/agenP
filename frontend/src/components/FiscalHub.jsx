import React, { useState, useMemo } from 'react';
import { Copy, Check, ExternalLink, FileCheck, History, Landmark, CheckCircle2, AlertCircle, PlayCircle, BookOpen, ShieldCheck } from 'lucide-react';
import api from '../services/api';

export default function FiscalHub({ sessoes, refreshSessoes }) {
  const [copiedData, setCopiedData] = useState(null);
  const [loadingId, setLoadingId] = useState(null);

  // Fila de Pendências: Pagas mas não transmitidas
  const sessoesPendentes = useMemo(() => {
    return sessoes.filter(s => s.status_pagamento === 'PAGA' && s.status_lancamento_gov === 'PENDENTE');
  }, [sessoes]);

  // Histórico: Transmissões já realizadas
  const sessoesTransmitidas = useMemo(() => {
    return sessoes.filter(s => s.status_lancamento_gov === 'LANCADO')
                  .sort((a,b) => new Date(b.data_transmissao).getTime() - new Date(a.data_transmissao).getTime());
  }, [sessoes]);

  const copyToClipboard = (text, type, id) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedData(`${id}-${type}`);
      setTimeout(() => setCopiedData(null), 2000);
    });
  };

  const marcarComoLancado = async (id) => {
      if(window.confirm('Confirma que este lançamento foi concluído com sucesso no e-CAC?')) {
          setLoadingId(id);
          try {
              await api.put(`/sessoes/${id}`, { status_lancamento_gov: 'LANCADO' });
              refreshSessoes();
          } catch (err) {
              alert("Erro: " + err.message);
          } finally {
              setLoadingId(null);
          }
      }
  };

  const abrirEcac = () => {
      window.open('https://cav.receita.fazenda.gov.br/autenticacao/login', '_blank');
  };

  return (
    <div className="bento-grid" style={{ gridTemplateColumns: '1.2fr 1fr', gap: '2rem', height: 'calc(100vh - 120px)' }}>
      
      {/* COLUNA ESQUERDA: FILA DE LANÇAMENTO */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto' }}>
        <div className="bento-card" style={{ borderLeft: '4px solid var(--accent)' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                <div>
                    <h2 style={{ color: 'var(--primary)', fontWeight: 800 }}>Fila de Lançamento</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sessões pagas aguardando registro manual no Carnê-Leão.</p>
                </div>
                <div style={{ background: '#f1f5f9', padding: '0.5rem 1rem', borderRadius: '12px', fontWeight: 800, color: 'var(--accent)' }}>
                    {sessoesPendentes.length} pendentes
                </div>
            </div>
        </div>

        {sessoesPendentes.map(sessao => (
            <div key={sessao.id} className="bento-card" style={{ padding: '1.5rem', border: '1px solid #e2e8f0' }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                  <div>
                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Paciente</span>
                    <h3 style={{ color: 'var(--primary)', fontWeight: 800, fontSize: '1.2rem' }}>{sessao.paciente}</h3>
                  </div>
                  <button 
                    onClick={() => marcarComoLancado(sessao.id)}
                    className="primary-btn"
                    style={{ background: '#ecfdf5', color: '#059669', border: '1px solid #10b981', padding: '0.6rem 1rem', fontSize: '0.8rem' }}
                    disabled={loadingId === sessao.id}
                  >
                    <FileCheck size={16} style={{marginRight: '0.5rem'}}/> {loadingId === sessao.id ? 'Gravando...' : 'Confirmar Lançamento'}
                  </button>
               </div>

               <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                   <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', position: 'relative' }}>
                        <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b' }}>CPF DO PACIENTE</span>
                        <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '0.2rem' }}>{sessao.cpf}</div>
                        <button 
                            className="copy-btn" 
                            style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'white' }}
                            onClick={() => copyToClipboard(sessao.cpf, 'cpf', sessao.id)}
                        >
                            {copiedData === `${sessao.id}-cpf` ? <Check size={18} color="#10b981" /> : <Copy size={18} />}
                        </button>
                   </div>
                   <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', position: 'relative' }}>
                        <span style={{ fontSize: '0.65rem', fontWeight: 800, color: '#64748b' }}>VALOR DA SESSÃO</span>
                        <div style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '0.2rem', color: 'var(--accent)' }}>R$ {Number(sessao.valor).toFixed(2)}</div>
                        <button 
                            className="copy-btn" 
                            style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'white' }}
                            onClick={() => copyToClipboard(sessao.valor.toString(), 'valor', sessao.id)}
                        >
                            {copiedData === `${sessao.id}-valor` ? <Check size={18} color="#10b981" /> : <Copy size={18} />}
                        </button>
                   </div>
               </div>
               
               <div style={{ marginTop: '1rem', display: 'flex', gap: '1rem', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    <PlayCircle size={14}/> Realizado em: {new Date(sessao.data + 'T12:00:00').toLocaleDateString('pt-BR')}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem', color: '#059669', fontWeight: 800 }}>
                    <ShieldCheck size={14}/> Pronto para e-CAC
                  </div>
               </div>
            </div>
        ))}

        {sessoesPendentes.length === 0 && (
            <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'white', borderRadius: '24px', border: '2px dashed #e2e8f0' }}>
               <CheckCircle2 size={48} color="#10b981" style={{ marginBottom: '1rem' }}/>
               <h3 style={{ fontWeight: 800, color: 'var(--primary)' }}>Tudo em Ordem!</h3>
               <p style={{ color: 'var(--text-muted)' }}>Não há sessões pendentes de lançamento hoje.</p>
            </div>
        )}
      </div>

      {/* COLUNA DIREITA: GUIA E HISTÓRICO */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', overflowY: 'auto' }}>
        
        {/* LAUNCH PAD */}
        <div className="bento-card" style={{ background: 'linear-gradient(135deg, var(--primary) 0%, #1e293b 100%)', color: 'white' }}>
            <h2 style={{ fontWeight: 800, marginBottom: '0.5rem' }}>Acesso ao e-CAC</h2>
            <p style={{ fontSize: '0.85rem', opacity: 0.8, marginBottom: '1.5rem' }}>Utilize o link abaixo para abrir o portal do governo em uma nova aba de forma segura.</p>
            <button onClick={abrirEcac} className="primary-btn" style={{ background: 'var(--accent)', color: 'white', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', fontSize: '1rem', padding: '1rem' }}>
                <ExternalLink size={20}/> Abrir Portal em Nova Aba
            </button>
        </div>

        {/* GUIA RÁPIDO */}
        <div className="bento-card">
            <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginBottom:'1rem' }}>
                <BookOpen size={18} color="var(--accent)"/>
                <span style={{ fontWeight: 800, color: 'var(--primary)' }}>Guia de Lançamento</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                {[
                    "Acesse com sua conta Gov.br (Prata ou Ouro).",
                    "No menu, vá em 'Pagamentos e Parcelamentos'.",
                    "Selecione 'Acessar Carnê-Leão' (Imposto de Renda).",
                    "Copie o CPF e Valor do AgenP e cole no portal.",
                    "Após salvar no e-CAC, confirme no AgenP para o histórico."
                ].map((step, idx) => (
                    <div key={idx} style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                        <div style={{ minWidth: '20px', height: '20px', borderRadius: '50%', background: '#f1f5f9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.7rem', fontWeight: 900, color: 'var(--primary)' }}>{idx + 1}</div>
                        <p style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 500 }}>{step}</p>
                    </div>
                ))}
            </div>
        </div>

        {/* HISTÓRICO COMPACTO */}
        <div style={{ marginTop: 'auto' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'0.5rem', marginBottom:'1rem', paddingLeft: '0.5rem' }}>
                <History size={18} color="var(--text-muted)"/>
                <h3 style={{ color: 'var(--primary)', fontWeight: 800, fontSize: '1rem' }}>Últimas Transmissões</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {sessoesTransmitidas.slice(0, 5).map(sessao => (
                    <div key={sessao.id} style={{ background: '#f8fafc', padding: '1rem', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' }}>
                            <strong style={{ fontSize: '0.85rem' }}>{sessao.paciente}</strong>
                            <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669' }}>R$ {Number(sessao.valor).toFixed(2)}</span>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            <Landmark size={10} style={{marginRight:4}}/>
                            Transmitido em {new Date(sessao.data_transmissao).toLocaleDateString('pt-BR')} às {new Date(sessao.data_transmissao).toLocaleTimeString('pt-BR', {hour:'2-digit', minute:'2-digit'})}
                        </div>
                    </div>
                ))}
            </div>
        </div>

      </div>

    </div>
  );
}
