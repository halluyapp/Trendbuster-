# Trendbuster 2026

**The year we lost the plot.** An animated, one-wrap group chat experience built from the supplied WhatsApp export.

## Run locally

```sh
npm install
npm run dev
```

Build for deployment:

```sh
npm run build
```

## Data preparation

`python scripts/prepare-data.py` regenerates `src/data.json` from the WhatsApp ZIP. The output contains aggregate message statistics and sender labels only; raw message bodies are not copied. Number-based labels are masked to their last four digits in the client bundle. Rankings count sender-attributed message rows, including blank-body, media and deleted-message entries; system events are excluded. Text-length statistics exclude blank, media-placeholder and deleted-message entries.

The supplied export covers 5 Sep–16 Dec 2026. It is a partial-year export, not a complete January–December dataset.

## Experience

The app has a cinematic opening, name/number-label picker, 15 story cards, animated counts and charts, member-aware “you” wording, keyboard/mobile swipe navigation, and a share action. It uses one consistent dataset and ranking for every viewer; only the point of view changes.
