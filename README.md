# Bingo Mini App (Next.js)

Telegram Mini App for Fun Bingo - built with Next.js 15, TypeScript, and Tailwind CSS.

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Target:** Telegram Mini Apps

## Project Structure

```
mini-app-next/
├── src/
│   ├── app/                 # App Router
│   │   ├── layout.tsx       # Root layout
│   │   ├── page.tsx         # Home page (client)
│   │   └── globals.css      # Global styles
│   ├── components/
│   │   ├── cartela/         # Cartela selection
│   │   │   └── CartelaSelection.tsx
│   │   └── game/            # Game play
│   │       └── GamePlay.tsx
│   ├── lib/                 # Utilities
│   │   ├── api.ts           # API client
│   │   └── bingo-winner.ts  # Bingo logic
│   └── types/               # TypeScript types
│       └── api.ts
├── public/
│   └── voices/              # Number voice MP3s (1-75)
└── ...
```

## Setup

1. **Install dependencies:**
   ```bash
   cd mini-app-next
   npm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env.local
   # Edit .env.local: NEXT_PUBLIC_API_URL=http://localhost:8080
   ```

3. **Copy voice files** (from the original mini-app):
   ```bash
   cp -r ../mini-app/public/voices ./public/
   ```

4. **Run the bot** (in another terminal):
   ```bash
   cd ../bot && npm run dev
   ```

5. **Run the app:**
   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000) or use ngrok for Telegram testing.

## Scripts

- `npm run dev` - Start dev server (port 3000)
- `npm run build` - Production build
- `npm run start` - Start production server
- `npm run lint` - Run ESLint
