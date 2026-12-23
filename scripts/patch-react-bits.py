#!/usr/bin/env python3
"""Idempotent patches for the copied React Bits components.

SpotlightCard: gate the pointer spotlight behind fine pointers (touch
devices never run the effect) and theme it from the app's Liquid Archive
tokens instead of the registry's hardcoded dark/light palettes.
StatusMark already ships reduced-motion handling and a failed state,
so it is left untouched.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SPOTLIGHT = ROOT / "client/src/components/SpotlightCard.tsx"

src = SPOTLIGHT.read_text()

# 1. Theme palettes -> design tokens (light surface, lime spotlight).
old_themes = """const THEMES: Record<'dark' | 'light', Palette> = {
  dark: {
    surface: '#111111',
    border: 'rgba(255, 255, 255, 0.08)',
    shadow: '0 24px 48px -24px rgba(0, 0, 0, 0.6)',
    light: '#ffffff',
    fill: 1,
    edge: 1
  },
  light: {
    surface: '#ffffff',
    border: 'rgba(24, 24, 27, 0.1)',
    shadow: '0 1px 2px rgba(24, 24, 27, 0.04), 0 18px 40px -20px rgba(24, 24, 27, 0.16)',
    light: '#18181b',
    fill: 0.28,
    edge: 0.7
  }
};"""
new_themes = """// Themed from the Convert.io Liquid Archive tokens (client/src/index.css):
// warm paper surface, graphite ink border, acid-lime spotlight.
// The 'dark' entry is retained for API compatibility but maps to the
// same light surface — Convert.io has no dark theme.
const THEMES: Record<'dark' | 'light', Palette> = {
  dark: {
    surface: 'var(--panel)',
    border: 'var(--line)',
    shadow: 'var(--shadow)',
    light: 'var(--lime)',
    fill: 0.5,
    edge: 0.9
  },
  light: {
    surface: 'var(--panel)',
    border: 'var(--line)',
    shadow: 'var(--shadow)',
    light: 'var(--lime)',
    fill: 0.5,
    edge: 0.9
  }
};"""
assert old_themes in src, "THEMES block not found (already patched?)"
src = src.replace(old_themes, new_themes)

# 2. Fine-pointer gate: touch devices never run the spotlight.
old_gate = """    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;"""
new_gate = """    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // Fine pointers only: touch devices never run the spotlight loop.
    if (!window.matchMedia?.('(pointer: fine)').matches) return undefined;"""
assert old_gate in src, "pointer gate anchor not found"
src = src.replace(old_gate, new_gate)

SPOTLIGHT.write_text(src)
print("SpotlightCard patched: token themes + fine-pointer gate.")
