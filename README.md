# Porto Sweets · Sistema interno

App da equipe em https://app.portosweets.ca (PWA estático, GitHub Pages).
Dados no Supabase `porto-sweets-prod` (Canadá). A segurança está no banco: login, 2FA obrigatório (aal2) e RLS.
Esquema, migrações e Edge Functions ficam no repositório do site: KimCidDev/Porto-sweets → `supabase/`.

- `index.html`, `app.css`, `app.js`: o app inteiro (sem build).
- Acesso: só e-mails da tabela `convites` ganham acesso ao criar a conta.
