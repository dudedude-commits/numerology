# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
delegated: Next.js (App Router, TypeScript) in `web/`, importing the in-house engine from `engine/src` directly. Coordinator plan proposed Next.js + PostgreSQL; the site starts without a DB (file/in-memory order store) until hosting is chosen.

## Users
Russian-speaking people in Kazakhstan and Russia (inferred from Kaspi + ₸ pricing) who are curious about themselves: a specific worry (love, work, money, the coming year) brings them in. They arrive on a phone more often than a desktop, usually in the evening.

## Product Purpose
Person enters name, birth date, time and place, answers a short questionnaire the mirror asks about their life, and gets a natal chart and a reading assembled from those answers plus the chart and numerology. The chart preview is free; the full reading with the answer costs 5000 ₸ via Kaspi QR (owner's requirement). Success = the visitor is mesmerised by their own chart and pays for the reading.

## Positioning
One portrait from astrology + every school of numerology, in plain Russian, computed by an own engine (VSOP87/ELP, accuracy checked against JPL), no settings to fiddle with. Existing programs are "too clever"; this one speaks simply.

## Capabilities and Constraints
- Engine: natal + annual chart, Placidus default, aspects, dignities, personal year, Pythagorean/Chaldean/Vedic/Lo Shu/psychomatrix/destiny matrix, Russian texts with sources.
- City search and Chiron are being added by the engine thread; until then a built-in city list.
- Payment: Kaspi QR, 5000 ₸. Real acceptance needs the owner's Kaspi Pay merchant contract and API access; site ships a test mode.
- Confirmed by owner (2026-12-12): "вопросы людям" = the site asks the visitor a short questionnaire about their life; the reading is assembled from the answers + chart.

## Brand Commitments
Owner's binding words: NOT the standard AI look; semi-mystical, smoke/haze, mysterious, beautifully drawn mesmerising chart, animation. Russian language. No product name chosen yet (open).

## Evidence on Hand
No testimonials, customers, astrologer credentials or press. Must not fabricate any. Disclaimer "for entertainment" exists in engine texts.

## Product Principles
1. The visitor's own sky is the hero, not stock imagery.
2. Simple Russian over jargon; every claim traceable to a source.
3. Honest about what astrology is (disclaimer), precise about what astronomy is.
4. Pay only for depth; the first wonder is free.
