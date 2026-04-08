import React from 'react';

export default function PendometroFiscal({ sessoes, onClick }) {
  // Lógica de contagem: Pago && Pendente Gov
  const pendentes = sessoes.filter(s => s.status_pagamento === 'Pago' && s.status_lancamento_gov === 'Pendente');
  const totalPendentes = pendentes.length;
  
  // Parâmetros do Círculo SVG
  const size = 120;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  
  // Cálculo do preenchimento (ex: se 20 é o limite visual do gráfico para estar "cheio", ou percentual)
  // Vamos assumir que 15 pendências é o "alerta máximo" visual
  const maxVisual = 15;
  const percentage = Math.min((totalPendentes / maxVisual) * 100, 100);
  const offset = circumference - (percentage / 100) * circumference;

  const isAlert = totalPendentes > 10;
  const labelColor = isAlert ? '#f97316' : 'var(--primary)';

  return (
    <div 
      className="bento-card" 
      onClick={onClick}
      style={{ 
        cursor: 'pointer', 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center',
        padding: '1.5rem',
        textAlign: 'center'
      }}
    >
      <div style={{ position: 'relative', width: size, height: size, marginBottom: '0.75rem' }}>
        {/* SVG DONUT CHART */}
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          {/* Fundo Neutro */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#f1f5f9"
            strokeWidth={strokeWidth}
          />
          {/* Anel de Progresso com Gradiente */}
          <defs>
            <linearGradient id="gradFiscal" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="100%" stopColor="#06b6d4" />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="url(#gradFiscal)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 0.8s ease-in-out' }}
          />
        </svg>

        {/* Texto Central */}
        <div style={{ 
          position: 'absolute', 
          top: '50%', 
          left: '50%', 
          transform: 'translate(-50%, -50%)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          <span style={{ 
            fontSize: '1.75rem', 
            fontWeight: 800, 
            color: labelColor,
            transition: 'color 0.3s ease'
          }}>
            {totalPendentes}
          </span>
        </div>
      </div>
      
      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        Pendentes no Gov
      </span>
    </div>
  );
}
