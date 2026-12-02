# BotF-App (OLD Zite export) — project rules

> **This repo is not the live BotF.** The real BotF is the **`Balance-of-the-Force`** repo (Vite + Supabase, on Vercel).
> Only work here if the user explicitly asks for this old copy.

## Identity
- **BotF** is a **Star Wars** character builder (the "BoTF Character Sheet").
- Star Wars content (the Force, Jedi/Sith, species, factions, ships, lore) is expected here.
- It was originally built in Zite, but Zite is **no longer used**. GitHub is the only source. There is no `package.json` in this repo.

## Separation from BotV (very important)
- **BotV** (`BotF-Generic-APP`, "Blades of the Valorous") is a **separate app** set in the owner's own original fantasy world.
  The two are kept apart on purpose, for copyright reasons.
- Only work on this repo when the user says **BotF**. If it's not clear which app they mean, ask.
- Never edit, sync or merge the two repos automatically.
- **Moving something from BotF to BotV** (only when the user asks): carry over only the mechanics and code structure.
  Remove or rename *all* Star Wars names, terms, lore and assets, and list anything uncertain for the user to check.
- **Moving something from BotV to BotF:** don't bring the owner's original world content (e.g. Malconia) across unless asked.

## Working across phone and computer
See `SYNCING.md`. GitHub is the master copy. Cloud sessions work on a `claude/...` branch, never directly on `main`.
