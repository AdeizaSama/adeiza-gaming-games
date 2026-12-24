# 20 — Party packs

**Goal of this chapter:** more to play without any new code. The rest of the Back to School cards, plus Fantasy, Halloween and Music Charades, and General Knowledge, Fantasy and Music Name Ten.

**Branch:** `chapter/20-party-packs`

**Where this fits.** Content goals (no TypeScript): every pack and variant here is a JSON file. The older content in `game-time-hub` is a reference (D1): it was reshaped with a one-off script (not committed) and curated on the way in.

---

## Step 1: Back to School Charades

The pack grows from 34 cards to 396. The cards already there are unchanged; the new ones are tagged by kind (`cartoon`, `tv-show`, `advert`, `dance`…). `act_perform` became `act` and `sing_hum` became `sing`, except that musicians lost `sing`: the rule is that it's for songs, jingles and chants. One slang word was left out because the pack is rated "everyone".

## Step 2: Fantasy, Halloween and Music Charades

Fantasy (250 cards) and Halloween (139) are ported whole. Music (362) is new: the best of the old rock list, no metal, plus Afrobeats, pop, hip-hop, R&B and dance artists and songs from the 1960s on. Each card is tagged with a genre and a kind (artist, band or song), and the variant offers the genres as topics (ADR 0023, 0024). Halloween and Music are rated "teen".

## Step 3: General Knowledge Name Ten

The old general knowledge categories (tagged `naija` or `world`) plus twenty new worldwide ones. Left out: two with fewer than ten real answers (planets, continents) and one that repeated street foods. "Yellow things" gained two answers to reach ten.

## Step 4: Fantasy Name Ten

Ported whole. Notes in brackets such as "(GOT)" were removed, so a judge's board shows only what people shout.

## Step 5: Music Name Ten

New: artists and songs across the same six topics. The metal categories of the old list are gone.

## Step 6: Tests and docs

Tests that count shipped items or list variants now expect the new numbers. A game's own setup (Custom game) plays every pack, so its count grows too.

### How to verify

`pnpm validate-content && pnpm test`, then run the app and open Browse: six new cards.

**Worth knowing:** the app loads every pack up front, so the main bundle grew from about 227 KB to 257 KB gzipped. Loading packs only when a game is opened would be the fix if it keeps growing.
