// AIONIX Follow-up Engine — server + Anthropic proxy
// Acha o index.html esteja ele na raiz OU dentro de /public.

const express = require('express');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(express.json({ limit: '2mb' }));

// Descobre onde está o index.html
const candidates = [path.join(__dirname, 'public'), __dirname];
const staticDir = candidates.find(d => fs.existsSync(path.join(d, 'index.html'))) || __dirname;
console.log('Servindo arquivos estáticos de:', staticDir);
app.use(express.static(staticDir));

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

// Health check
app.get('/health', (req, res) => res.json({ ok: true, service: 'aionix-followup-engine' }));

// Raiz sempre entrega o index.html (fallback explícito)
app.get('/', (req, res) => {
  const indexPath = path.join(staticDir, 'index.html');
  if (fs.existsSync(indexPath)) return res.sendFile(indexPath);
  res.status(500).send('index.html não encontrado. Confirme se o arquivo está no repositório.');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('AIONIX Follow-up Engine rodando na porta ' + PORT));
