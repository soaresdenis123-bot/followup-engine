// AIONIX Follow-up Engine — server + Anthropic proxy
// Mesmo padrão do Lead Finder: a chave fica no servidor, nunca no navegador.

const express = require('express');
const path = require('path');

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Proxy server-side para a API da Anthropic
app.post('/api/claude', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY não configurada no servidor.' });
  }
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(req.body)
    });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Health check (útil pro Railway)
app.get('/health', (req, res) => res.json({ ok: true, service: 'aionix-followup-engine' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('AIONIX Follow-up Engine rodando na porta ' + PORT));
