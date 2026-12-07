# 🔺 Zoharn Speaks — Oracle of the Craft

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.24957634.svg)](https://doi.org/10.5281/zenodo.24957634)

Free Masonic oracle powered by Groq (free LLM API) + sacred-texts.com.
Deploy once to Netlify → share the link → works instantly for everyone.

## Deploy in 5 Minutes

### 1. Get a free Groq API key
- Go to https://console.groq.com
- Sign up free (no credit card)
- Click API Keys → Create API Key
- Copy it (looks like gsk_xxxx...)

### 2. Deploy to Netlify
- Go to https://netlify.com → sign up free
- Click "Add new site" → "Deploy manually"
- Drag the entire zoharn-speaks folder into the deploy box
- Wait ~30 seconds

### 3. Add your key
- Netlify → Site configuration → Environment variables → Add variable
- Key: GROQ_API_KEY  Value: gsk_your_key_here
- Deploys → Trigger deploy → Deploy site

### 4. Share your URL
Anyone who visits your netlify.app URL can use it immediately. No setup on their end.

## Cost
- Netlify: Free forever
- Groq: Free tier = 14,400 requests/day
- sacred-texts.com: Free, public domain

## How it works
1. User asks a Masonic question
2. Serverless function detects keywords, fetches matching sacred-texts.com pages live
3. Scraped text sent as context to Groq (LLaMA 3.3 70B)
4. Zoharn answers, citing source URLs

## Files
- index.html          — Full UI, no build step
- netlify.toml        — Routes /api/chat to function
- netlify/functions/chat.js  — Scrapes sacred-texts.com + calls Groq
- README.md           — This file

## License

MIT. See `LICENSE`.

## Citation

Gautreaux, R. J. (2026). *Zoharn Speaks: Oracle of the Craft* [Computer software]. Zenodo. https://doi.org/10.5281/zenodo.24957634
