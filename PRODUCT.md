# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Green Lantern fans and people the owner shares the link with, on phones and desktop browsers, usually with sound.

## Product Purpose

A fan tribute to the Green Lantern Corps. An interactive Three.js loader (pick up the ring, knock it awake, charge it on the lantern while the oath is spoken) opens, once the ring is fully charged, into a landing page that builds itself like a ring construct. The site covers the emotional spectrum. Success is a visitor who finishes the oath, explores the page and plays again.

## Positioning

The site is earned: you swear the oath before you get in, and the page is built by your ring in front of you.

## Operating Context

Static site on GitHub Pages; the Pages workflow packs audio on every push to main. Works with mouse, touch and keyboard. The owner records voice-overs in Google AI Studio (free dialog mode).

## Capabilities and Constraints

- Plain static HTML, CSS and ES modules; Three.js from unpkg; no build step.
- Smooth on phones: adaptive render resolution, low-power shading, no 3D rendering while the scene is off screen.
- Audio ships as packed JSON so download managers don't intercept it.
- Unofficial fan project, not affiliated with DC; no DC artwork or logos.

## Brand Commitments

- Cinematic, not comic.
- Syncopate (wide titles), Bebas Neue (drama), Inter (small text). Green light on black.
- The owner's own oath recording (`assets/audio/oath_track.mp3`), which they hold the rights to.

## Evidence on Hand

- Models: `assets/green_lantern.glb`, `assets/green-lantern-ring.glb`.
- Audio: `assets/audio/oath_track.mp3`, synthesised effects.
- No photography or character art; none may be invented.

## Product Principles

1. The loader is the front door, not a delay: the oath earns the site.
2. Everything the ring makes is built, part by part, the way constructs are.
3. One continuous film: same light, type and sound from loader to site.
4. Nothing stutters on a mid-range phone; everything works by touch, mouse and keyboard.
