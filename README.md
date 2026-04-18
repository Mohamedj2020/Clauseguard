# ClauseGuard AI

ClauseGuard AI is a demo-ready web app that helps users understand agreements before signing.

## Features

- Upload agreement files (`.pdf` / `.txt`) or paste text
- Input and output language controls
- Industry context selector (general, music, lease, job, freelance)
- Optional "Explain Like I'm 18" simplification toggle
- Structured analysis output:
  - Plain English Summary
  - Key Risks
  - Risk Score (0–100)
  - Recommendation (Safe / Caution / High Risk)
  - Suggested Questions to Ask
- Legal disclaimer: **"This is AI-generated guidance, not legal advice."**

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Set environment variable:

   ```bash
   export ANTHROPIC_API_KEY="your_key_here"
   ```

3. Start the app:

   ```bash
   npm start
   ```

4. Open `http://localhost:3000`
