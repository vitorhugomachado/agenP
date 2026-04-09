import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { encrypt, decrypt } from './crypto';
import dotenv from 'dotenv';

dotenv.config();
const prisma = new PrismaClient();
const app = express();

app.use(cors());
app.use(express.json());

const DEFAULT_PSI_ID = "main-psicologo-id";

async function seedDefaultPsi() {
    try {
        const psi = await prisma.psicologo.findUnique({ where: { cpf: "000.000.000-00" } });
        if (!psi) {
            await prisma.psicologo.create({
                data: {
                    id: DEFAULT_PSI_ID,
                    nome: "Psicólogo Senior",
                    crp: "06/12345",
                    cpf: "000.000.000-00",
                    email_gov: "contato@agenp.com"
                }
            });
            console.log("Psicólogo padrão criado.");
        }
    } catch(e) { console.error("Erro ao iniciar DB:", e); }
}
seedDefaultPsi();

// --- PACIENTES ---

app.get('/api/pacientes', async (req, res) => {
    try {
        const pacientes = await prisma.paciente.findMany({
            include: { prontuarios: { orderBy: { data: 'desc' } } },
            orderBy: { nome: 'asc' }
        });
        
        const decrypted = pacientes.map(p => ({
            ...p,
            prontuarios: (p.prontuarios || []).map(nt => ({
                ...nt,
                data: nt.data.toISOString().split('T')[0],
                texto: nt.texto ? decrypt(nt.texto) : ''
            }))
        }));

        res.json(decrypted);
    } catch(e) {
        res.status(500).json({ error: String(e) });
    }
});

app.post('/api/pacientes', async (req, res) => {
    const { nome, cpf, telefone } = req.body;
    try {
        const pac = await prisma.paciente.create({
            data: { nome, cpf, telefone, psicologo_id: DEFAULT_PSI_ID },
            include: { prontuarios: true }
        });
        res.json({ ...pac, prontuarios: [] });
    } catch(e) {
        res.status(400).json({ error: String(e) });
    }
});

app.delete('/api/pacientes/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.prontuario.deleteMany({ where: { paciente_id: id } });
        await prisma.agendaSessao.deleteMany({ where: { paciente_id: id } });
        await prisma.paciente.delete({ where: { id } });
        res.json({ success: true });
    } catch(e) {
        res.status(400).json({ error: String(e) });
    }
});

// --- PRONTUÁRIOS ---

app.post('/api/prontuarios', async (req, res) => {
    const { paciente_id, data, texto } = req.body;
    try {
        const novo = await prisma.prontuario.create({
            data: {
                paciente_id,
                data: new Date(`${data}T12:00:00`),
                texto: encrypt(texto)
            }
        });
        res.json({ ...novo, texto: decrypt(novo.texto) });
    } catch(e) {
        res.status(400).json({ error: String(e) });
    }
});

app.put('/api/prontuarios/:id', async (req, res) => {
    const { id } = req.params;
    const { data, texto } = req.body;
    try {
        const up = await prisma.prontuario.update({
            where: { id },
            data: {
                data: data ? new Date(`${data}T12:00:00`) : undefined,
                texto: texto ? encrypt(texto) : undefined
            }
        });
        res.json({ ...up, texto: decrypt(up.texto) });
    } catch(e) {
        res.status(400).json({ error: String(e) });
    }
});

app.delete('/api/prontuarios/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.prontuario.delete({ where: { id } });
        res.json({ success: true });
    } catch(e) {
        res.status(400).json({ error: String(e) });
    }
});

// --- SESSÕES ---

app.get('/api/sessoes', async (req, res) => {
    try {
        const sessoes = await prisma.agendaSessao.findMany({
            include: { paciente: true },
            orderBy: { data_hora: 'asc' }
        });

        const formatted = sessoes.map(s => {
            const d = s.data_hora;
            const pad = (n: number) => String(n).padStart(2, '0');
            
            return {
                id: s.id,
                data: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
                hora: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
                paciente: s.paciente.nome,
                cpf: s.paciente.cpf,
                telefone: s.paciente.telefone,
                tipo: s.valor_sessao > 0 ? 'Particular' : 'Convênio',
                valor: s.valor_sessao,
                status_pagamento: s.status_pagamento,
                status_lancamento_gov: s.status_lancamento_gov,
                data_transmissao: s.data_transmissao ? s.data_transmissao.toISOString() : null
            };
        });

        res.json(formatted);
    } catch(e) {
        console.error("Erro GET /sessoes:", e);
        res.status(500).json({ error: "Erro interno ao buscar sessões" });
    }
});

app.post('/api/sessoes', async (req, res) => {
    const { data, hora, paciente_nome, cpf, telefone, valor, status_pagamento } = req.body;
    try {
        let pac = null;
        
        // 1. Tentar por CPF (se fornecido)
        if (cpf && cpf.trim() !== "") {
            pac = await prisma.paciente.findUnique({ where: { cpf } });
        }
        
        // 2. Tentar por Nome (se não encontrado por CPF ou CPF não fornecido)
        if (!pac && paciente_nome) {
            pac = await prisma.paciente.findFirst({ 
                where: { nome: { equals: paciente_nome, mode: 'insensitive' } } 
            });
        }

        // 3. Criar novo se ainda não existir
        if (!pac) {
            pac = await prisma.paciente.create({
                data: { nome: paciente_nome, cpf: cpf || null, telefone, psicologo_id: DEFAULT_PSI_ID }
            });
        }

        const dataHoraObj = new Date(`${data}T${hora}:00`);
        if (isNaN(dataHoraObj.getTime())) {
            return res.status(400).json({ error: "Data/Hora inválida." });
        }

        const sessao = await prisma.agendaSessao.create({
            data: {
                data_hora: dataHoraObj,
                valor_sessao: Number(valor) || 0,
                status_pagamento: status_pagamento || 'PENDENTE',
                status_lancamento_gov: 'PENDENTE',
                paciente_id: pac.id,
                psicologo_id: DEFAULT_PSI_ID
            }
        });

        res.json(sessao);
    } catch(e) {
        console.error("Erro POST /sessoes:", e);
        res.status(400).json({ error: "Erro ao criar sessão" });
    }
});

app.put('/api/sessoes/:id', async (req, res) => {
    const { id } = req.params;
    const { status_pagamento, status_lancamento_gov, data, hora, valor } = req.body;
    
    try {
        const updateData: any = {};
        if (status_pagamento) updateData.status_pagamento = status_pagamento;
        if (status_lancamento_gov) {
            updateData.status_lancamento_gov = status_lancamento_gov;
            if (status_lancamento_gov === 'LANCADO') {
                updateData.data_transmissao = new Date();
            }
        }
        if (data && hora) updateData.data_hora = new Date(`${data}T${hora}:00`);
        if (valor !== undefined) updateData.valor_sessao = Number(valor);

        const up = await prisma.agendaSessao.update({
            where: { id },
            data: updateData
        });
        res.json(up);
    } catch(e: any) {
        console.error("ERRO UPDATE SESSAO:", e);
        res.status(400).json({ error: "Falha na atualização" });
    }
});

app.delete('/api/sessoes/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.agendaSessao.delete({ where: { id } });
        res.json({ success: true });
    } catch(e) {
        res.status(400).json({ error: "Erro ao excluir sessão" });
    }
});

// --- FINANCEIRO (FLUXO DE CAIXA) ---

app.get('/api/financeiro', async (req, res) => {
    try {
        const movimentos = await prisma.fluxoCaixa.findMany({
            where: { deleted_at: null },
            orderBy: { data: 'desc' }
        });
        res.json(movimentos);
    } catch(e) {
        res.status(500).json({ error: String(e) });
    }
});

app.post('/api/financeiro', async (req, res) => {
    const { tipo, valor, categoria, data } = req.body;
    try {
        const mov = await prisma.fluxoCaixa.create({
            data: {
                tipo,
                valor: Number(valor),
                categoria,
                data: data ? new Date(`${data}T12:00:00`) : new Date()
            }
        });
        res.json(mov);
    } catch(e) {
        res.status(400).json({ error: String(e) });
    }
});

app.delete('/api/financeiro/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await prisma.fluxoCaixa.update({
            where: { id },
            data: { deleted_at: new Date() }
        });
        res.json({ success: true });
    } catch(e) {
        res.status(400).json({ error: String(e) });
    }
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`🚀 API AgenP rodando na porta ${port}`);
});
