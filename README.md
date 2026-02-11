
# 🚀 NeonCheckers Pro - Real-Time Multiplayer

Jogo de Damas Online competitivo com estética Neon, seguindo as regras Internacionais/Brasileiras (8x8), incluindo Lei da Maioria e Capturas Múltiplas.

## 🛠️ Tecnologias Utilizadas
- **Frontend**: React + TypeScript + Tailwind CSS
- **Backend/Database**: Supabase (PostgreSQL + Realtime WebSockets)
- **Hospedagem**: Vercel

## ⚙️ Configuração Inicial

### 1. Clonar o Repositório
```bash
git clone <seu-repositorio-url>
cd neon-checkers
```

### 2. Instalar Dependências
```bash
npm install
```

### 3. Configurar Supabase
O projeto já vem configurado com as chaves anonimizadas para teste, mas para produção, você deve criar um projeto no [Supabase](https://supabase.com/) e executar as seguintes queries no SQL Editor:

```sql
-- Criar tabela de perfis
create table profiles (
  id uuid references auth.users not null primary key,
  name text,
  avatar text,
  rating integer default 1200,
  wins integer default 0,
  losses integer default 0,
  draws integer default 0
);

-- Criar tabela de salas
create table rooms (
  id text primary key,
  name text,
  is_private boolean default false,
  owner_id uuid references auth.users,
  status text,
  turn text,
  theme text,
  timer integer,
  increment integer,
  history jsonb default '[]'::jsonb,
  players jsonb default '[]'::jsonb,
  spectators jsonb default '[]'::jsonb
);

-- Habilitar Realtime para a tabela rooms
alter publication supabase_realtime add table rooms;
```

### 4. Rodar Localmente
```bash
npm run dev
```

## 🚀 Deploy na Vercel

1. Suba seu código para um repositório no **GitHub**.
2. No dashboard da **Vercel**, clique em "Add New" -> "Project".
3. Importe o repositório do NeonCheckers.
4. (Opcional) Adicione as variáveis de ambiente `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` se optar por não deixar no código.
5. Clique em **Deploy**.

## 📏 Regras Implementadas
- **Lei da Maioria**: É obrigatório realizar a captura que resultar no maior número de peças tomadas.
- **Captura com Dama**: As damas voam pelo tabuleiro e podem capturar à distância.
- **Promoção**: Peças comuns tornam-se damas apenas se encerrarem o movimento na oitava linha.
- **Empate**: Opção de oferecer empate ao oponente.
- **Ranking**: Sistema de pontuação baseado em vitórias e derrotas.

---
Desenvolvido com ❤️ por [Seu Nome/Empresa]
