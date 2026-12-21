#!/usr/bin/env python3
# tools/make_effect_from_clip.py — LAB-19. THE PREMIUM EFFECTS TRACK: an ADDITIVE EFFECT CLIP from black-ground Kling footage.
#
#   tools/.venv/bin/python tools/make_effect_from_clip.py vajra      → effects/vajra/atlas.webp + manifest.json, frames/vajra_effect_sheet.jpg
#
# NOT an actor (owner amendment, LAB-19): no matte, no rungs, no pivot, no phases, no per-actor memory ladder. The ground is pure black,
# so the frame IS the effect — played additively, black adds nothing. The pack only crops, scales, fades and feathers:
#   · the crop box is the union of every kept frame's content (luma > 4), so no glow is cut that the source kept
#   · one cell size for every cell (the effect layer's hi-rung class, E1), packed on shelf rows no wider than 4096
#   · a FADE-IN HEAD (the weapon would otherwise pop in on the first cell) and a FADE TAIL (the clip never exits: its ring is still
#     growing on its last frame, so the tail is mandatory)
#   · TOP and BOTTOM FEATHERS: the weapon is cut by the frame's top edge, and the impact's glow and spike by its bottom edge. Each band is
#     a linear ramp to black, applied to the RGB (under additive blending darkness is transparency). The bottom band has a GUARD: it may
#     never reach the impact's RING BODY — a row holding at least RING_ROW bright (> 150) pixels off the beam column — on any frame from the
#     impact up to the fade tail. Sparse sparks are not the body (they reach the edge on the tail's last frames by design); the frames the
#     body itself grows into the band are named, and are inside the fade tail
# Measured, then checked against the card's ruling: the impact frame (the largest picture change in the strike window), the impact point
# (the brightest blurred point in the lower half on the impact frame) and the ring diameter on the scale frame (off-beam ring pixels).
import os, sys, json, math, hashlib
import numpy as np, cv2
from PIL import Image, ImageDraw

LAB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LUMA = np.array([0.299, 0.587, 0.114], np.float32)
PAD = 2
RING_ROW = 20

EFFECTS = {
    # LAB-19 ruling: S1, the strike alone. The charge phase (f000–f084) stays in the source, unused (a possible cast cinematic, not built).
    "vajra": {"label": "Vajra", "clip": "vajra/vajra_black.mp4", "card_id": "vajra", "range": (85, 120), "impact": 93, "impact_window": (90, 100),
              "card_floor": 0.294,   # EXPORT-4 ruling 2: THE CARD FLOOR — a card counts as at least 0.294 x the half height wide (just under the narrowest card ratio on the 390 px phone: its Hero card, 72 / 244.7 = 0.2942; a Unit is 72.6 / 244.7 = 0.2967; the lowest of the phones whose cards still grow with the field); it engages only where the field outgrows the cards
              "cell_px": 448, "fade_in": 4, "fade_tail": 10, "feather_top": 64, "feather_bottom": 64,
              "scale_frame": 112, "card_widths": 2.4, "beam_half": 70, "ring_floor": 780,
              "contract": {"trigger": "destroy", "abilityName": "Vajra", "anchor": "target-card-centre", "castSound": "sfx_astra", "impactSound": "sfx_unit_destroy",
                           "castHitStopMs": 110, "castHoldMs": 1000, "crackAfterMs": 40, "destroyDwellMs": 600, "awaited": False}},
    # LAB-20 · THE FIRST CHAIN: Sudarshana Chakra (Mythic). An INVOCATION clip at the caster's half centre (the game's own throw origin),
    # handed off to a STRIKE clip on the removed Hero, whose ring-snap lands on the game's bite. Two clips, decoded one after the other (E1).
    "sudarshana_invoke": {"kind": "chain-clip", "role": "invoke", "label": "Sudarshana invocation", "clip": "sudarshana/sudarshana_invoke_black.mp4", "card_id": "sudarshana",
              "card_floor": 0.294,   # EXPORT-4 ruling 2: THE CARD FLOOR — a card counts as at least 0.294 x the half height wide (just under the narrowest card ratio on the 390 px phone: its Hero card, 72 / 244.7 = 0.2942; a Unit is 72.6 / 244.7 = 0.2967; the lowest of the phones whose cards still grow with the field); it engages only where the field outgrows the cards
              "range": (83, 98), "impact": None, "cell_px": 448, "fade_in": 3, "fade_out": 4, "fade_tail": 0,   # the last spin revolutions into the tilt-flat throw; f099+ runs off the left edge
              "feather_top": 0, "feather_bottom": 48, "feather_left": 32, "feather_right": 32, "anchor_frame": 83,
              "scale": {"feature": "disc", "frame": 83, "card_widths": 2.0}},
    "sudarshana_strike": {"kind": "chain-clip", "role": "strike", "label": "Sudarshana strike", "clip": "sudarshana/sudarshana_strike_black.mp4", "card_id": "sudarshana",
              "card_floor": 0.294,   # EXPORT-4 ruling 2: THE CARD FLOOR — a card counts as at least 0.294 x the half height wide (just under the narrowest card ratio on the 390 px phone: its Hero card, 72 / 244.7 = 0.2942; a Unit is 72.6 / 244.7 = 0.2967; the lowest of the phones whose cards still grow with the field); it engages only where the field outgrows the cards
              "range": (34, 88), "impact": 53, "impact_window": (50, 56), "cell_px": 288, "fade_in": 0, "fade_out": 0, "fade_tail": 10,   # ends before the f090+ red-contour burst (a reshoot candidate)
              "feather_top": 64, "feather_bottom": 64, "feather_left": 0, "feather_right": 0, "anchor_frame": 53, "body_frame": 50,
              "scale": {"feature": "burst span", "frame": 85, "card_widths": 2.4},
              # LAB-20b: THE CHAKRA TRAVELS. The disc moves +x in the source (its trail streams left). The layer travels the game's own throw path
              # during the trail, arriving where the trail dies; the easing is the trail's own integral; rotation only while travelling
              "travel": {"source_motion": "+x", "fallback_ease": "easeOutQuad"}},
    "sudarshana": {"kind": "chain", "card_id": "sudarshana", "card_name": "Sudarshana Chakra", "clips": ["sudarshana_invoke", "sudarshana_strike"],
              "contract": {"trigger": "passive", "abilityName": "Sudarshana", "target": "enemy-hero", "castSound": "sfx_astra", "impactSound": None,
                           "castHitStopMs": 110, "castHoldMs": 1000, "flightMs": 380, "crackAfterMs": 100, "exitKind": "removal", "exitMs": 320,
                           "calloutAfterMs": 300, "destroyDwellMs": 440, "invokeAnchor": "caster-half-centre", "anchor": "target-card-centre", "awaited": False}},
    # LAB-21 · THE MYTHIC SHELF CLOSES. Two single-strike clips of a NEW class: frame-filling content that crosses every edge in every
    # frame, no internal build, no ending. So: an ALL-EDGE VIGNETTE (not the top/bottom bands of the Vajra class), an anchor measured at the
    # clip's own core rather than a strike point, and a scale feature measured per clip — 2.4 card widths is the DEFAULT, not a law (owner
    # ruling LAB-21/3): the scale is whatever measured legibility allows over the real board.
    # LAB-22 · BRAHMASTRA REBUILT. The v2 clip (owner's regeneration) has a real arc: the orb falls (f000–f014, ~10.5 px/frame), LANDS on the
    # ground disc (f029–f031, the steepest rise of the ground band's blow-out, f030), the ground flash peaks (f040), the mushroom BLOOMS (the
    # added-light plateau f058–f065) and the cloud churns to f120. Owner ruling LAB-22/1: the impact is the LANDING, pinned to the destroy beat —
    # the units die at the strike, the bloom is their absence (the Sudarshana precedent). The detonation cannot be pinned at 0 wire cost: its
    # cell would sit 58 frames in and the clip would have to start 1.7 s before the play. Portion f004–f084: f000's posterized yellow-green speck
    # and the widest disc tears (17,475 px at f000 → 1,595 by f014) fall before it or inside the fade-in and the cast hold.
    "brahmastra": {"kind": "vignette-clip", "label": "Brahmastra", "clip": "brahmastra/brahmastra_v2_black.mp4", "card_id": "brahmastra",
              "range": (4, 84), "impact": 30, "impact_rule": "landing", "impact_window": (26, 34),
              "cell_px": 288, "fade_in": 4, "fade_tail": 10,   # ruling 2: the full aftermath plate outranks sharpness (15.28 MB under E1)
              "feather_top": 0, "feather_bottom": 64, "feather_left": 128, "feather_right": 128,   # ruling 4: TOP 0 — the beam and the crown touch the top edge on every frame; ruling 5: the skirt is fringe
              "anchor_region": "top-flush",   # ruling 4: the plate's TOP flush with the enemy half's top edge, horizontally centred — a POSITIONAL DEPENDENCY (re-ruled if the anchor or scale changes)
              # OWNER RULING LAB-22/3 (as re-ruled after the units near-miss): THE SCALE IS A FRACTION OF THE ENEMY HALF — this plate is 0.93 of the
              # half's width. Card widths are DERIVED COMMENTARY only: LAB-21's "cw" measured the RING in card widths, a plate-based "cw" measures the
              # whole plate, and they are not the same unit (STEP-0 priced this plate at "2.4 cw" by reading LAB-21's ring labels as plate labels;
              # at the game's 72 px cards the plate it measured is 4.8 cw of plate width). The classic sprBrahmastra is 1.04 x the half — the size
              # precedent this card must not shrink under.
              "scale": {"feature": "plate width (the clip's content box)", "frame": 30, "half_fraction": 0.93, "height_cap": 1.0,   # EXPORT-4 ruling 1: THE FITTED LAW — never taller than the half (the landscape overflow fix)
                        "card_widths": 4.82,   # DERIVED: 0.93 x 373 px half / 72 px card at the 375 px phone layout — commentary, not the law
                        "measured": {"method": "the game's board (board_bg, cover, no overlay) at the game's own 375 px phone proportions — enemy half 373 x 229, card 72 px, bare median 66; the real vignetted atlas; top-flush",
                                     "halfFraction0.93": {"plate": "347x195", "impact": {"frame": 30, "blownOut": 0.142, "halfMedianLuma": 83}, "bloom": {"frame": 62, "blownOut": 0.249, "halfMedianLuma": 95},
                                                          "worst": {"frame": 69, "blownOut": 0.260, "halfMedianLuma": 112}, "tailStart": {"frame": 75, "blownOut": 0.241, "halfMedianLuma": 118}},
                                     "rejected_literal2.4cw": {"plate": "173x97", "halfFraction": 0.46, "impact": {"frame": 30, "blownOut": 0.028, "halfMedianLuma": 70}, "worst": {"frame": 62, "blownOut": 0.056, "halfMedianLuma": 72},
                                                               "why": "half the footprint of the classic 1.04 x half sprite"},
                                     "bars": {"lab21AcceptedAtImpact": {"blownOut": 0.228, "halfMedianLuma": 106}, "lab21Rejected": {"blownOut": 0.316, "halfMedianLuma": 170}},
                                     "calibration": {"note": "the method re-measures LAB-21's own v1 pack at its recorded numbers", "v1At2.0cw": {"blownOut": 0.229, "halfMedianLuma": 106}, "v1At2.4cw": {"blownOut": 0.316, "halfMedianLuma": 168}}}},
              "guard": {"kind": "column", "upper_rows": [0, 760], "upper_thr": 150, "ground_rows": [700, 1080], "ground_thr": 235},
              "contract": {"trigger": "destroy", "abilityName": "Brahmastra", "anchor": "enemy-half-top", "castSound": "sfx_brahmastra", "impactSound": "sfx_unit_destroy",
                           "castHitStopMs": 110, "castHoldMs": 1000, "flightMs": 0, "crackAfterMs": 40, "destroyDwellMs": 600, "awaited": False}},
    # the LAB-21 v1 recipe, kept ON RECORD (not packed): its pack lives in git at c0b57ee; its late phase failed the posterization test
    "brahmastra_v1": {"kind": "vignette-clip", "label": "Brahmastra (v1, LAB-21 reject)", "clip": "brahmastra/brahmastra_black.mp4", "card_id": "brahmastra",
              "range": (51, 90), "impact": 75, "impact_rule": "escalation", "impact_window": (66, 84),   # ends at f090: the f093+ vivid-yellow posterized phase is excluded (a reshoot candidate)
              "cell_px": 416, "fade_in": 4, "fade_tail": 10,
              "feather_top": 48, "feather_bottom": 64, "feather_left": 96, "feather_right": 96,
              "anchor_region": "frame",
              "scale": {"feature": "mandala ring diameter", "frame": 36, "card_widths": 2.0, "ruled_default_card_widths": 2.4,
                        # LAB-21 PRE-AUTHORIZED FALLBACK TAKEN (owner ruling 2 named 2.0 as the fallback; ruling 3 makes measured legibility the test).
                        # STEP-0 priced the plate at 277 px and called it "2.4 cw" using a span contaminated by the vertical beam (1080 px). The packer's
                        # off-beam measure gives the ring 891 px, under which 277 px IS 2.0 cw. Measured on the real vignetted atlas over the real board:
                        # 2.4 cw = 330x186, 31.6% of the enemy half blown out, its median luma 68 -> 170; 2.0 cw = 275x155, 22.8%, median 106.
                        "measured": {"2.4cw": {"plate": "330x186", "blownOut": 0.316, "halfMedianLuma": 170},
                                     "2.0cw": {"plate": "275x155", "blownOut": 0.228, "halfMedianLuma": 106}, "bareHalfMedianLuma": 68}},
              "guard": {"kind": "ring", "col_in": 260, "col_out": 360, "row_in": 200, "row_out": 300, "thr": 150},
              "contract": {"trigger": "destroy", "abilityName": "Brahmastra", "anchor": "enemy-half-centre", "castSound": "sfx_brahmastra", "impactSound": "sfx_unit_destroy",
                           "castHitStopMs": 110, "castHoldMs": 1000, "flightMs": 0, "crackAfterMs": 40, "destroyDwellMs": 600, "awaited": False}},
    # PASHU-V2 · PASHUPATASTRA REBUILT (owner's Kling clip kling_20261121_VIDEO_Static_loc_5101_0.mp4, staged as pashupatastra_v2_black.mp4,
    # sha256 3beeac05…). A true-black, locked-camera strike: a blue-white bolt comes down from the top edge (f002; f001 is black but for a faint 42 px speck, max 52), LANDS at f009
    # (the thin column bursts into the ground streak), the flash and the streak run to about f020 (the only frames that reach the left, right
    # and bottom edges), rings from f021, the trident rises from f029 and stands from about f041; a steady pillar, trident, shards and rings to
    # f120 with no fade. Owner rulings 2026-11-21: B1 the impact is the LANDING, pinned to the damage beat (the Brahmastra precedent, LAB-22/1) —
    # the bolt starts inside the cast hold, its lead before the beat; B2 the kept portion starts on the bolt's first frame and runs ~3 s (to
    # f073, the trident standing ~1 s before the tail); the full aftermath outranks sharpness: the LARGEST cell under E1, no fade-in head, the
    # fade tail stays; B3 size and anchor as before (1.047 x the half's width, never taller than the half, top-flush); B4 the pillar touches the
    # top edge, and on the lower half the plate hangs from the middle line, so the TOP carries a deep soft band baked into the pack (the pillar is
    # the core body and is RULED into that band — the one exemption from the core-body guard, recorded); soft bands on the other three edges
    # for the flash; B5 the contract is unchanged.
    "pashupata": {"kind": "vignette-clip", "label": "Pashupatastra", "clip": "pashupatastra/pashupatastra_v2_black.mp4", "card_id": "pashupata",
              "clip_sha256": "3beeac0561be5600ccd32c5225a807bd402655624bcee791a55464ea98f21201",
              "range": (2, 73), "impact": 9, "impact_rule": "boltlanding", "impact_window": (6, 14), "bolt_onset": {"expect": 2, "lit": 40, "min_px": 500}, "flash_ground": True,
              "cell_px": "largest", "fade_in": 0, "fade_tail": 10,
              "feather_top": 160, "feather_bottom": 40, "feather_left": 96, "feather_right": 96,
              "anchor_region": "top-flush",
              "anchor_note": "B4 (owner ruling 2026-11-21): the pillar touches the top edge on almost every frame; the plate hangs top-flush on the half being hit — on the upper half from the field's top edge, on the lower half from the middle line — so the top carries a 160 px soft band baked into the pack: the pillar fades in from the line instead of starting with a flat cut. RE-RULE if the anchor or the scale changes",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 41, "card_widths": 5.49, "half_fraction": 1.047, "height_cap": 1.0,   # B3: size and anchor as before; card widths DERIVED commentary only: the plate (= the content box, now the whole frame) is 1.047 x 373 = 390.5 px over the measured 71.1 px card at the 375 px phone
                        "measured": {"method": "PASHU-V2 re-implementation of the LAB-21 method (the script that measured LAB-22 is not in the repo): the game's board (board_bg, cover, no overlay) in a 373x458 field, the enemy half 373x229 at its top or bottom, the real vignetted atlas added (min 255) top-flush at 1.047 x the half's width; blown out = luma >= 235 (Rec.601) over the half",
                                     "calibration": {"note": "the same script re-measures the shipped Brahmastra v2 pack at 0.93 of the half", "brahmastraImpactF030": {"blownOut": 0.156, "halfMedianLuma": 89}, "recorded": {"blownOut": 0.142, "halfMedianLuma": 83}, "brahmastraWorst": {"frame": 68, "blownOut": 0.277, "halfMedianLuma": 117}},
                                     "upperHalf": {"plate": "391x220", "bareMedian": 67, "landing": {"frame": 9, "blownOut": 0.011, "halfMedianLuma": 68}, "flash": {"frame": 18, "blownOut": 0.043, "halfMedianLuma": 79}, "rings": {"frame": 24, "blownOut": 0.051, "halfMedianLuma": 74},
                                                   "trident": {"frame": 41, "blownOut": 0.133, "halfMedianLuma": 80}, "worst": {"frame": 42, "blownOut": 0.137, "halfMedianLuma": 81}},
                                     "lowerHalf": {"plate": "391x220", "bareMedian": 75, "landing": {"frame": 9, "blownOut": 0.011, "halfMedianLuma": 77}, "trident": {"frame": 41, "blownOut": 0.109, "halfMedianLuma": 99}, "worst": {"frame": 43, "blownOut": 0.114, "halfMedianLuma": 100}},
                                     "phone390": {"half": "388x245", "plate": "406x228", "landing": {"blownOut": 0.010, "halfMedianLuma": 67}, "worst": {"frame": 42, "blownOut": 0.131, "halfMedianLuma": 80}},
                                     "v1SameMethod": {"plate": "391x220", "worst": {"frame": 23, "blownOut": 0.076, "halfMedianLuma": 110}},
                                     "bars": {"lab21AcceptedAtImpact": {"blownOut": 0.228, "halfMedianLuma": 106}, "lab21Rejected": {"blownOut": 0.316, "halfMedianLuma": 170}}}},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0, "ruled_into_band": {"top": "B4 (owner ruling 2026-11-21): the pillar IS the core body and touches the top edge; the top band is ruled over it so it never begins with a flat cut at the middle line"}},
              "contract": {"trigger": "damage", "abilityName": "Pashupatastra", "anchor": "enemy-half-top", "castSound": "sfx_astra", "impactSound": "sfx_debuff",
                           "castHitStopMs": 110, "castHoldMs": 1000, "flightMs": 0, "crackAfterMs": 40, "destroyDwellMs": 600, "awaited": False}},
    # the LAB-21 v1 recipe, kept ON RECORD (not packed): its pack lives in git at 5542b9d (effects/pashupata, 60 cells f000–f059 at 352 px)
    "pashupata_v1": {"kind": "vignette-clip", "label": "Pashupatastra (v1, LAB-21; replaced by PASHU-V2)", "clip": "pashupatastra/pashupatastra_black.mp4", "card_id": "pashupata",
              "range": (0, 59), "impact": 24, "impact_rule": "positional",   # S1: the clip starts AT the beat; the impact cell is POSITIONAL — the pin's job is alignment, the columns are already landed
              "cell_px": 352, "cell_px_fallback": 320, "fade_in": 4, "fade_tail": 10,
              "feather_top": 12, "feather_bottom": 96, "feather_left": 96, "feather_right": 128,   # the top band is a TOKEN: the vortex rim runs within 16 px of the top edge at f026. Accepted ONLY because the plate's top edge sits flush with the half boundary (owner ruling LAB-21/3 — a POSITIONAL DEPENDENCY, re-ruled if the anchor or scale ever changes)
              "anchor_region": "top-flush",   # EXPORT-4 ruling 3: TOP-FLUSH (the Brahmastra cure) — the token top band's hard cut hides at the half boundary on every screen
              "anchor_note": "the top band is a 12 px token because the vortex rim runs within 16 px of the top edge at f026; its hard cut is hidden because the plate's top sits flush with the enemy half's top edge — the LAB-21 positional dependency, RESOLVED BY ANCHOR in EXPORT-4 (while the plate was centred it held only on phones)",
              # EXPORT-4 ruling 3: CONVERTED to the fitted half law. 1.047 = the certified 375 px plate (390.6 px on the measured 373 px half; the LAB-22
              # README estimated 1.06 from a rounded 72 px card, the measured card is 71.1 px). cardWidths 4.1 stays as derived commentary only
              "scale": {"feature": "vortex span", "frame": 30, "card_widths": 4.1, "half_fraction": 1.047, "height_cap": 1.0},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 0.60},
              "contract": {"trigger": "damage", "abilityName": "Pashupatastra", "anchor": "enemy-half-top", "castSound": "sfx_astra", "impactSound": "sfx_debuff",
                           "castHitStopMs": 110, "castHoldMs": 1000, "flightMs": 0, "crackAfterMs": 40, "destroyDwellMs": 600, "awaited": False}},
    # LAB-24 · VASUKI VENOM STRIKE — ONE SOURCE CLIP, TWO PLATES (owner ruling 2026-09-19, shape (c)). The Astra is a flag-only cast (engine:
    # pl.venomStrike=g.round, nothing emitted beyond `play`); its payoff is the round-end Venom drain. So the clip is cut in two at the serpent's
    # strike onset: the RISE (coils, eye-flare, orbiting drops) plays at the CAST on the CASTER's half, an arming visual with NO impact; the
    # FLOOD (streams strike down, the flood erupts) plays at the EMPOWERED DRAIN on the ENEMY half, its eruption pinned to that drain's first
    # `venom` beat. The spectral serpent is ADMITTED under the v4a carve-out (the serpent is the Astra's own weapon-source; its dark scale body
    # reading as see-through under additive is accepted as a ghost serpent). OWNER RULING A (2026-09-19, "Let's try A; if it doesn't work, we go
    # for a reshoot."): HEIGHT-FIT — the plate's HEIGHT is 1.0 x its half's HEIGHT (the authored unit is a HEIGHT fraction, never a width one:
    # the LAB-22 near-miss) and its width follows the clip (1.774 x the half height), BOTTOM-FLUSH. So the top and bottom cuts sit on the half's
    # own borders on every viewport: NO top band, NO bottom band (the serpent's head and eye-flare stay at full brightness; the core-body guard
    # holds by geometry, not by feathering). On portrait screens the plate is wider than its half and the overhang is drawn; the overhang's outer
    # edges carry a 54 px side feather under the LAB-22/5 splash-fringe precedent, declared ONLY for the sideways spill beyond the half's width
    # (rise: empty dark margin; flood: the sideways venom splash) — 54 source px is the narrowest overhang of the device matrix (the 360 px
    # phone, 54.64), so the feather's inner boundary lies outside the half on every portrait viewport. 288 px cells, a 6-cell fade-in, a 10-cell baked fade tail
    # (the source never decays — LAB-23: 0.925 -> 0.969 of peak over f100-f120). The pack asserts no true duplicate in either range (mean |d|
    # vs the previous frame < 0.6, the standing rule), so keep_duplicates is not needed.
    "venomstrike_rise": {"kind": "vignette-clip", "label": "Vasuki Venom Strike (the rise)", "clip": "vasuki_venom/vasuki_venom_v1.mp4", "card_id": "venomstrike",
              "clip_md5": "f69ee6e3822b662fbe02a3ee39bb7ed9", "moment": "arming",
              # f000-f054: the arming pose. The strike onset is MEASURED: the first frame whose serpent-head region grows a new bright
              # component >= 1800 px — f055, where the head turns and the jaws open; the drops leave their orbit from f060 (LAB-24 STEP 0)
              "range": (0, 54), "impact": None, "impact_rule": "none", "strike_onset": {"window": (48, 62), "region": [250, 520, 1080, 1500], "minArea": 1800, "expect": 55},
              "cell_px": 288, "fade_in": 6, "fade_tail": 10, "dedup_mae": 0.6,
              "feather_top": 0, "feather_bottom": 0, "feather_left": 54, "feather_right": 54, "side_fringe": "matrix",
              "anchor_region": "bottom-flush", "anchor_place": "caster-half-bottom",
              "scale": {"feature": "plate height (the clip's content box)", "frame": 30, "height_fraction": 1.0, "card_widths": 5.64},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 0.80, "fringe_cols": "side_fringe"},
              "contract": {"trigger": "play", "abilityName": "Vasuki Venom Strike", "anchor": "caster-half-bottom", "castSound": "sfx_astra", "impactSound": None,
                           "castHitStopMs": 110, "castHoldMs": 1000, "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False,
                           "moment": "arming", "note": "the cast emits `play` only (+3 ms, LAB-23); the rise starts AT the cast (S1, positional) and has no impact cell - nothing resolves at the cast"}},
    "venomstrike_flood": {"kind": "vignette-clip", "label": "Vasuki Venom Strike (the flood)", "clip": "vasuki_venom/vasuki_venom_v1.mp4", "card_id": "venomstrike",
              "clip_md5": "f69ee6e3822b662fbe02a3ee39bb7ed9", "moment": "empowered-drain",
              # f063-f120: 14 lead cells before the eruption f077. The game's round-end Venom toast (the drain's announcement; the empowered drain
              # is identified by it) holds 620 ms (x vfxT) before the drain's FIRST `venom` beat; 14 cells (758 ms at Normal) start the clip 48 ms
              # after the toast, so the wire-clock cost is 0 (15 cells would start it 6.5 ms before the toast). The central stream's first contact
              # (~f070) and the drops' launch are inside; the head's wind-up f055-f062 is in neither plate.
              "range": (63, 120), "impact": 77, "impact_rule": "groundband", "impact_window": (66, 84), "ground_ring_frame": 30,
              "cell_px": 288, "fade_in": 6, "fade_tail": 10, "dedup_mae": 0.6,
              "feather_top": 0, "feather_bottom": 0, "feather_left": 54, "feather_right": 54, "side_fringe": "matrix",
              "anchor_region": "bottom-flush", "anchor_place": "enemy-half-bottom",
              "scale": {"feature": "plate height (the clip's content box)", "frame": 90, "height_fraction": 1.0, "card_widths": 5.64},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 0.80, "fringe_cols": "side_fringe"},
              "contract": {"trigger": "venom", "abilityName": "Venom", "anchor": "enemy-half-bottom", "castSound": "venom", "impactSound": "venom",
                           "castHitStopMs": 0, "castHoldMs": 620, "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 575, "exitKind": "none", "awaited": False,
                           "moment": "empowered-drain", "castEvent": {"type": "toast", "abilityName": "Venom"}, "minDrain": 3,
                           "note": "the plan's cast is the EMPOWERED round-end Venom toast (the striker's own drain, amount >= 3 = base 1 + the strike's +2); the impact is that drain's FIRST `venom` beat; one flood per drain whatever the Unit count; both sounds are the game's own synth drain tick, unchanged"}},
    # LAB-25 · LANKA DAHAN — TWO SOURCES, TWO PLATES, THE GAME'S OWN ORDER (owner rulings 2026-09-19: "The fire clip is for the opponent the
    # restoration clip is for the allied party." and "Go." — package S: SEQUENTIAL, no E1 amendment; the gold on the classic wash timer, burn +
    # 1125 ms x vfxT; seat 1 resolved by DIVIDER-FLUSH; the units law a WIDTH fraction 1.0, height-capped). The FIRE strikes the enemy half on
    # the first damage beat; it is released, THEN the GOLD decodes and blesses the caster's half, positional, no impact. Neither clip touches
    # its top or bottom edge on any frame, so no top/bottom band is needed; both run edge to edge sideways, and the side feathers are declared
    # fringe at the half's side borders (the wall and the mist continuing past the half). The core-body guard stays in force.
    # LAB-26 · CHAOS SURGE — THE SPELL-SURGE VORTEX (owner rulings 2026-09-20: "Chaos." then "Go."). The FOURTH premium track: a FACTION
    # MECHANIC, not a card (scope amendment, ruling 1). The Asura player's Astra/Mantra/Chandrahas surge (+3) blesses ONE random friendly
    # Unit; the floor surge (+1, the first Unit play of a round) keeps the classic presentation (ruling 2). The portion is snap-centred:
    # f061-f110, 14 lead cells before the corona snap (f075) so the clip starts within a frame of the Surge's toast (the toast holds
    # 620 x vfxT = 806 ms at Normal; 14 cells = 758 ms) at 0 ms wire clock - the Vasuki flood's shape. The f119/f120 duplicate pair is
    # outside the portion by construction. UNIT-ANCHORED (ruling 3): the plate's centre on the blessed Unit's card, 2.4 card widths wide
    # (the old vocabulary - a default, not a law). Top/bottom feathers carry the faint edge haze (top <= luma 115, bottom <= 58 inside the
    # portion); the lit core (>=170) comes no nearer than 19 px to the top and 52 px to the bottom, so neither band ever eats it.
    "chaossurge": {"kind": "vignette-clip", "label": "Chaos Surge (the spell-surge vortex)", "clip": "chaos_surge/chaos_surge_v1.mp4", "card_id": "chaossurge",
              "clip_md5": "596a30ecb98eb912c4394c57f98e4122", "moment": "spell-surge",
              "range": (61, 110), "impact": 75, "impact_rule": "coronasnap", "impact_window": (66, 90),
              "cell_px": 288, "fade_in": 6, "fade_tail": 10, "dedup_mae": 0.6,
              "sticker_frames": [65, 75, 86, 100], "sticker_max": 1.5,
              "feather_top": 16, "feather_bottom": 48, "feather_left": 0, "feather_right": 0,
              "anchor_region": "centre", "anchor_place": "unit-card-centre",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 86, "card_widths": 2.4},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0},
              "contract": {"trigger": "buff", "abilityName": "Chaos Surge", "anchor": "unit-card-centre", "castSound": "sfx_chaos_surge", "impactSound": None,
                           "castHitStopMs": 0, "castHoldMs": 620, "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False,
                           "moment": "spell-surge", "castEvent": {"type": "toast", "abilityName": "Chaos Surge"}, "minAmount": 3,
                           "note": "the cast is the Surge's own toast (620 ms x speed, the game's hold); the impact is the FIRST spell surge's buff beat (+3 or more - the +1 floor surge is never premium); the sounds are the game's own (sfx_chaos_surge on the toast), unchanged"}},
    "lankadahan_fire": {"kind": "vignette-clip", "label": "Lanka Dahan (the fire)", "clip": "lanka_dahan/lanka_fire_v2.mp4", "card_id": "lankadahan", "role": "strike",
              "clip_md5": "60e945a32835ed08dcc4a8c4ebaac7d8",
              # f062-f114: 26 lead cells before the impact f088 (the pillars joining the wall - the steepest wall-cover rise in its window), so the
              # clip starts 35 ms after the cast at Normal (21 at Fast), and 27 cells after it (1125 x vfxT ms) - ending EXACTLY at the gold's start
              "range": (62, 114), "impact": 88, "impact_rule": "wallcover", "impact_window": (80, 96),
              "sticker_frames": [70, 88, 100, 110], "sticker_max": 1.5, "cell_px": 288, "fade_in": 6, "fade_tail": 10, "dedup_mae": 0.6,
              "feather_top": 0, "feather_bottom": 0, "feather_left": 96, "feather_right": 96, "side_fringe": "fixed",
              "anchor_region": "divider-flush", "anchor_place": "enemy-half-divider",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 88, "half_fraction": 1.0, "height_cap": 1.0, "card_widths": 5.18, "width_unit": True},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0, "fringe_cols": "side_fringe"}},
    "lankadahan_gold": {"kind": "vignette-clip", "label": "Lanka Dahan (the gold)", "clip": "lanka_dahan/lanka_gold_v3.mp4", "card_id": "lankadahan", "role": "afterglow",
              "clip_md5": "976e121af9726c775d2570428baf80b3",
              # f000-f109: the whole blessing up to the measured REFRAME ONSET f110 (from f110 the clip recedes inside hard vertical cuts) - the
              # range must end the frame before it. No impact: an afterglow, started positionally on the classic wash timer
              "range": (0, 109), "impact": None, "impact_rule": "none", "reframe_onset": {"expect": 110, "stepThr": 15},
              "sticker_frames": [30, 60, 90], "sticker_max": 1.5, "cell_px": 288, "fade_in": 6, "fade_tail": 10, "dedup_mae": 0.6,
              "feather_top": 0, "feather_bottom": 0, "feather_left": 96, "feather_right": 96, "side_fringe": "fixed",
              "anchor_region": "divider-flush", "anchor_place": "caster-half-divider",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 90, "half_fraction": 1.0, "height_cap": 1.0, "card_widths": 5.18, "width_unit": True},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0, "fringe_cols": "side_fringe"}},
    "lankadahan": {"kind": "chain2", "card_id": "lankadahan", "card_name": "Lanka Dahan", "clips": ["lankadahan_fire", "lankadahan_gold"],
              "contract": {"trigger": "damage", "abilityName": "Lanka Dahan", "castSound": "sfx_astra", "impactSound": "sfx_debuff",
                           "castHitStopMs": 110, "castHoldMs": 1000, "flightMs": 0, "crackAfterMs": 0, "exitKind": "none", "destroyDwellMs": 577,
                           "afterglowDelayMs": 1125, "anchor": "enemy-half-divider", "afterglowAnchor": "caster-half-divider", "awaited": False,
                           "note": "the fire's impact on the FIRST damage beat (+1447 ms at Normal); the gold on the classic wash timer - (18/16) x vfxT x 1000 after the burn, 1462 ms at Normal, 877 at Fast - fire first, inspiration second, never simultaneous"}},
    # WAVE1-CLIPS-1 · BATCH 1 (owner rulings 2026-11-25). The owner's Kling clips staged as sources/<name>/<name>.mp4 (sha256-pinned below).
    # AGNEYASTRA — the Vajra class: a single-target strike on the target card. The fire dart has already landed on f000; the burst peaks at f003 (the
    # largest picture change, measured), pinned to the card's own damage beat (ruling 2). Ruling 3: shrunk so the settled fire ring (measured off the
    # dart's column on f060, 920 px) sits ON the target card at 1.25 card widths — one Unit is hit, never across the neighbours; the smaller cells keep
    # the pack under E1 (the largest cell that fits). Fade-in 2 frames, fade tail 10 frames (0.42 s, ruling 1). The beat is the Rare Astra's COMBAT
    # tier: a 70 ms hit-stop + the 700 ms hold before the damage (vfxTier), not the spectacle's 110 + 1000.
    "agneyastra": {"label": "Agneyastra", "clip": "agneyastra/agneyastra.mp4", "card_id": "agneyastra",
              "clip_sha256": "baaa9a6fa495bbc638c4a7ddb9736416a15b9002e2158ffaae8978d79a6e5a07",
              "range": (0, 72), "impact": 3, "impact_window": (1, 8),
              "card_floor": 0.294,   # EXPORT-4 ruling 2: the card floor, as Vajra
              "cell_px": "largest", "fade_in": 2, "fade_tail": 10, "feather_top": 64, "feather_bottom": 0,
              "scale_frame": 60, "card_widths": 1.25, "beam_half": 120, "ring_floor": 700,
              "board_fit": True,   # REBUILD (owner rulings 2026-11-25 20:49): as large as the board allows, the strike point still on the one target card
              "lift": 0.6,   # REBUILD FINAL (owner, 2026-11-25 23:29) ruling 3: the mid-tone lift (gamma 0.6 on every channel of the source frames) so thin and mid-bright strokes read over a bright board
              "contract": {"trigger": "damage", "abilityName": "Agneyastra", "anchor": "target-card-centre", "veil": 0.45, "castSound": "sfx_astra", "impactSound": "sfx_debuff",
                           "castHitStopMs": 70, "castHoldMs": 700, "flightMs": 0, "crackAfterMs": 40, "destroyDwellMs": 600, "exitKind": "none", "awaited": False}},
    # NAGASTRA — the vignette class on the ENEMY half, CENTRED, fitted to the half's width and never taller than it (ruling 4: nothing outside the board
    # or across the middle line). The serpents rise, then strike the ground at f032 (the largest picture change, measured), pinned to the Venom
    # tokens' beat (ruling 2). The kept range starts at f014 so the strike lands on that beat at 0 ms of wire clock: 18 lead cells (750 ms at
    # Normal) fit inside the combat tier's 70 + 700 ms; f000-f013 (the serpents' first rise) stay in the source. Every edge is feathered (the halo
    # ring is cut by the top edge, the ripples by the sides and bottom): top 16 %, bottom 10 %, sides 12 % of the frame. Fade-in 4, fade tail 8 (0.33 s).
    # NAGASTRA — REGENERATED (owner ruling 2026-11-26 18:04): the owner's premium clip (sha256 bfe80d47..., the copy in assets/vfx/source/asura_premium_review/;
    # the transfer copies elsewhere differ and are ignored), routed back on. Whole clip f000-f071, mid-tone lift, beat f032 (ruled: the venom drops reach the
    # ground = the Venom tokens; measured: the clip's largest picture change is f026, the mouths snapping open, 11.75 vs 2.17 at f032). Fades 4/8. The opposite half.
    "nagastra": {"kind": "vignette-clip", "label": "Nagastra", "clip": "nagastra/nagastra_premium.mp4", "card_id": "nagastra",
              "clip_sha256": "bfe80d4790eaa6364efd34e4a915e2422bb832395ce7ce586cf0f5a63c4b29f8",
              "range": (0, 71), "impact": 32, "impact_rule": "ruled", "impact_window": (26, 38),
              "impact_why": "NO-CUT ruling (owner, 2026-11-26 18:04): f032, the venom drops reach the ground - the Venom tokens land there (the largest picture change, f026, is the mouths snapping open)",
              "cell_px": "largest", "fade_in": 4, "fade_tail": 8, "lift": 0.6,
              "feather_top": 64, "feather_bottom": 96, "feather_left": 128, "feather_right": 128,
              "anchor_region": "centre", "anchor_place": "enemy-board-row", "action": (0.5, 0.75),   # the strike point (the coils on the ground) over the enemy's card row - the phone placement
              "anchor_note": "NO-CUT ruling (owner, 2026-11-26 18:04): on a phone the strike point sits on the opponent's card row, the whole picture inside the board (fit); on a wide board the whole picture is drawn inside the opponent's half, its lit box fitted to the half with a margin, centred across it, clipped to the half and feathered there",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 32, "half_fraction": 1.0, "height_cap": 1.0, "card_widths": 5.17},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0, "ruled_into_band": {"top": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)", "bottom": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)", "left": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)", "right": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)"}},
              "contract": {"trigger": "token", "abilityName": "Nagastra", "anchor": "enemy-board-row", "veil": 0.65, "castSound": "sfx_astra", "impactSound": "sfx_venom_apply",
                           "castHitStopMs": 70, "castHoldMs": 32 * 1000 / 24 - 70, "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False}},
    # WAVE1-CLIPS-1 · BATCH 2 (owner rulings 2026-11-25). Three half plates whose beat is the clip's OWN frame — none of these cards carries a later engine
    # event to hang a beat on (Pavamana and Tamasa change state silently; Kavacha's shields come only from the AI's designation), so the contract trigger is
    # the PLAY itself and the page's play beat ends on the frame that draws the impact cell (index.html fxImpactWait). Each is fitted to its half (width-fit,
    # never taller than the half) and, on a half wider than the plate, centred on the span of the Units it acts on (the shared player, ruling 2 of batch 1).
    # PAVAMANA — the caster's OWN half. f040 = the white cleansing ring (owner ruling): the heal and the +1 land there. The kept range starts at f024 so the
    # ring lands at the end of the Mantra's 700 ms hold at 0 ms of wire clock (16 lead cells, 867 ms at Normal, inside its 910); f000-f023 (the rising column)
    # stay in the source. Fade-in 4, fade tail 10 (ruling).
    "pavamana": {"kind": "vignette-clip", "label": "Pavamana", "clip": "pavamana/pavamana.mp4", "card_id": "pavamana",
              "clip_sha256": "4432dc238147d68f49facb68d577cac097d2570a46df693a94c01be42033b731",
              "range": (0, 96), "impact": 40, "impact_rule": "ruled", "impact_window": (36, 44),   # REBUILD ruling 1: the whole clip
              "impact_why": "WAVE1-CLIPS-1 batch 2 (owner ruling, 2026-11-25): f040, the white cleansing ring, is the heal and the +1",
              "cell_px": "largest", "fade_in": 4, "fade_tail": 10,
              "feather_top": 173, "feather_bottom": 108, "feather_left": 230, "feather_right": 230,
              "anchor_region": "centre", "anchor_place": "caster-board-row", "action": (0.5, 0.78), "lift": 0.6,   # FINAL ruling 3: the mid-tone lift
                # REBUILD ruling 3: the lotus over the caster's card row
              "anchor_note": "WAVE1-CLIPS-1 batch 2: the plate's CENTRE sits on the caster's own half, fitted to the half's width and never taller than it, so it never leaves the half; on a half wider than the plate it slides to centre on the caster's Units",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 40, "half_fraction": 1.0, "height_cap": 1.0, "card_widths": 5.17},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0, "ruled_into_band": {"top": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent", "bottom": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent", "left": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent", "right": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent"}},
              "contract": {"trigger": "play", "abilityName": "Pavamana", "anchor": "caster-board-row", "veil": 0.45, "castSound": "sfx_heal", "impactSound": None,
                           "castHitStopMs": 0, "castHoldMs": 40 * 1000 / 24, "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False}},   # REBUILD: the whole clip from the cast, the play beat ends on f040
    # TAMASA — the ENEMY half, played from the cast (f000 on the cast); f020 the dome slams down (the largest picture change, measured). The contract's hold is
    # the lead to f020 (833 ms unscaled = the combat tier's 70 ms hit-stop + 763 ms), so the page's play beat ends on the slam (82 ms past today's 1001 ms at
    # Normal). The clip ends at black: fade-in 4, no fade tail (ruling).
    # TAMASA — REGENERATED (owner ruling 2026-11-26 18:04): the owner's premium clip (sha256 fdbdfc78...), routed back on. Whole clip f000-f071, mid-tone lift,
    # beat f031 = the slam (measured: the largest picture change in the clip, 17.63) - the turn indicator changes there. Fades 4/8. The opposite half.
    "tamasa": {"kind": "vignette-clip", "label": "Tamasa", "clip": "tamasa/tamasa_premium.mp4", "card_id": "tamasa",
              "clip_sha256": "fdbdfc78ebb8b0e11c6bd0a8d93978ecc99d82afea60faa54231143e9342d1ae",
              "range": (0, 71), "impact": 31, "impact_rule": "largestchange", "impact_window": (26, 38),
              "cell_px": "largest", "fade_in": 4, "fade_tail": 8, "lift": 0.6,
              "feather_top": 64, "feather_bottom": 108, "feather_left": 128, "feather_right": 128,
              "anchor_region": "centre", "anchor_place": "enemy-board-row", "action": (0.5, 0.55),   # the dome over the enemy's card row - the phone placement
              "anchor_note": "NO-CUT ruling (owner, 2026-11-26 18:04): on a phone the dome sits on the opponent's card row, the whole picture inside the board (fit); on a wide board the whole picture is drawn inside the opponent's half, its lit box fitted to the half with a margin, centred across it, clipped to the half and feathered there",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 31, "half_fraction": 1.0, "height_cap": 1.0, "card_widths": 5.17},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0, "ruled_into_band": {"top": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)", "bottom": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)", "left": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)", "right": "NO-CUT ruling (owner, 2026-11-26 18:04): real packs with feathers - the bright body reaches this edge on some frames; the band is ruled over it so the plate never ends in a flat cut (on a wide board the player also clips the plate to its half and feathers it there)"}},
              "contract": {"trigger": "play", "abilityName": "Tamasa", "anchor": "enemy-board-row", "veil": 0.65, "castSound": "sfx_astra", "impactSound": None,
                           "castHitStopMs": 70, "castHoldMs": 31 * 1000 / 24 - 70,   # the whole clip from the cast: the play beat ends on f031 (1291.7 ms unscaled)
                           "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False}},
    # DHARMA KAVACHA — the caster's OWN half; f044 the domes turn blue (owner ruling). The standing pace rule (batch 2 final rulings, 25 Nov 18:41): Astras and
    # Mantras land their beat inside the card's normal hold; an ARTIFACT may run longer to show its build-up. Ruling 3, the middle option: the kept range starts
    # at f017, the last frame before the medallion's first flash (the picture change jumps at f018 and the flash swells to f024), so the play beat runs to f044
    # 27 cells after the cast — 1462.5 ms at Normal against the classic's 910 (+552.5 ms); f000-f016 (the medallion's steady glow) stay in the source.
    # Fade-in 4 (f017-f020, as the flash begins), fade tail 8 (ruling).
    "kavacha": {"kind": "vignette-clip", "label": "Dharma Kavacha", "clip": "dharma_kavacha/dharma_kavacha.mp4", "card_id": "kavacha",
              "clip_sha256": "19bb1d2340e4fc331648e85a7d1dd1894071d1d3aba55dc8a0c9849672d94933",
              "range": (0, 72), "impact": 44, "impact_rule": "ruled", "impact_window": (40, 48),   # REBUILD ruling 1: the whole clip   # WAVE1-CLIPS-1 batch 2 final ruling 3 (owner, 2026-11-25 18:41): an Artifact may run longer to show its build-up — start just before the medallion's first flash
              "impact_why": "WAVE1-CLIPS-1 batch 2 (owner ruling, 2026-11-25): f044, the domes turn blue, is the Kavacha's beat",
              "cell_px": "largest", "fade_in": 4, "fade_tail": 8,
              "feather_top": 173, "feather_bottom": 108, "feather_left": 230, "feather_right": 230,
              "anchor_region": "centre", "anchor_place": "caster-board-row", "action": (0.5, 0.835), "lift": 0.6,   # FINAL ruling 3: the mid-tone lift
                # KAVACHA-ANCHOR (owner fix, 2026-11-26): the main action is the DOMES — their base (the blue's lowest row at f044, 147/176 = 0.835) on the
                # caster's card row, the medallion rising above it across the middle line; where the whole picture cannot fit so, the player shrinks the plate
              "anchor_note": "KAVACHA-ANCHOR (owner rulings, 2026-11-26): the main action is the DOMES - their base (0.835 of the cell's height, the blue's lowest row at f044) sits on the caster's card row and the medallion rises above it, spilling across the middle line. Order: 1) the domes' base on the caster's row at full size where the whole picture fits; 2) otherwise the plate shrinks just enough that the whole picture fits inside the board with the domes' base on the caster's row, centred on the caster's Units (the opponent-half placement law, from either seat; the domes never land on the other player's row); 3) a cut only where a ruling says so for this clip (none)",
              "scale": {"feature": "plate width (the clip's content box)", "frame": 44, "half_fraction": 1.0, "height_cap": 1.0, "card_widths": 5.17},
              "guard": {"kind": "blob", "thr": 170, "top_frac": 1.0, "ruled_into_band": {"top": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent", "bottom": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent", "left": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent", "right": "WAVE1-CLIPS-1 batch 2 ruling 3 (owner, 2026-11-25): \"as previewed\" - the plate's bright body reaches this edge on some frames; the band is ruled over it so the plate fades into its half instead of a flat cut, the Nagastra precedent"}},
              "contract": {"trigger": "play", "abilityName": "Dharma Kavacha", "anchor": "caster-board-row", "veil": 0.45, "castSound": "sfx_artifact", "impactSound": None,
                           "castHitStopMs": 0, "castHoldMs": 44 * 1000 / 24,   # REBUILD: the whole clip from the cast, the play beat ends on f044
                             # final ruling 3: the lead to f044 from f017 (1125 ms unscaled = 1462.5 at Normal, +552.5 over the classic 910), exact
                           "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False}},
}
E1_CAP = 3072 * 1536 * 4   # the effect layer's hi-rung class (LAB-19)
E1_HI_CAP = E1_CAP * 9 // 4   # REBUILD FINAL ruling 5 (owner, 2026-11-25 23:29): the LARGE-SCREEN set, x1.5 each way — a ruled exception to the 18 MB cap, for large screens only (never a phone)
for _b in ("agneyastra", "pavamana", "kavacha", "nagastra", "tamasa"):   # FINAL ruling 5: the large-screen set; NO-CUT ruling (2026-11-26): + the regenerated Nagastra and Tamasa
    EFFECTS[_b + "_hi"] = dict(EFFECTS[_b], label=EFFECTS[_b]["label"] + " (large-screen set, x1.5)", cell_px="base*1.5", rung="hi")
# WAVE1-CLIPS-1 · BATCH 3 (owner rulings, 21 Dec 2026) — SANJIVANI CORRUPTION, THE THEFT CLIP: ONE CLIP PER SEAT, BOTH UPRIGHT. The theft crosses the
# board — a vortex over the side that loses the Unit, a pod/card frame on the side that takes it — so it cannot be mirrored or rotated for the other seat
# without hanging the pod upside down (ruling 4, withdrawn). The owner made a second clip for the top seat. Each pack is the WHOLE frame (nothing cropped),
# its cell at the size measured in stage 1/1d, with the packer-input repairs ruled for its source (the owner's files are never edited):
#   the bottom seat (sanjivani): a 200 px smoothstep fade at the left edge (the vortex is cut there from ~f018), 1916 -> 1920 padded with black,
#       the last 6 frames faded to black (all 97 play); beat f052 (the pod is whole; the beam first touches the frame at f039, the pod closes at f050).
#   the top seat (sanjivani_opp): 200 px smoothstep fades at the two straight cuts inside the picture (column 99/100, row 981/982), a 4-frame fade-in
#       (all 121 play); beat f065 (the light that runs round the card frame has closed the outline: all four sides evenly lit).
# Then the mid-tone lift (gamma 0.6) on every channel. The placement fields (manifest "theft") are measured here: the pod/frame point the player aims at
# the landing slot, and the clip row that sits on the board's middle line on a phone.
EFFECTS["sanjivani"] = {"kind": "theft-clip", "label": "Sanjivani Corruption (the bottom seat casts)", "clip": "sanjivani_corruption/sanjivani_corruption.mp4", "card_id": "sanjivani",
              "clip_sha256": "5bc148e2d7795dd9b83eaedeabec09af40be7dc66429cbeb0216b7b9626c017e", "frames": 97, "src_size": (1916, 1080), "pad_x": 2,
              "impact": 52, "impact_why": "owner ruling 6 (21 Dec 2026): f052, the pod is whole (measured: the beam first touches the card frame at f039, the pod closes at f050, f052 is the first frame with it full)",
              "cell": (289, 163), "fade_in": 0, "fade_tail": 6, "edge_fades": {"left": 200}, "lift": 0.6,
              "aim": (1334, 552), "mid_row": 471, "vortex_cols": (0, 380), "mid_edge": "bottom",
              "aim_why": "the card frame / pod centre (measured on the empty frame and the formed pod)",
              "mid_why": "the vortex's lowest lit row over every frame (its glow in f036-f042, as the ribbon leaves the disc): the middle line sits there, so the vortex is wholly in the losing half",
              "contract": {"trigger": "passive", "abilityName": "Sanjivani Corruption", "anchor": "theft", "veil": 0.45, "castSound": "sfx_mantra", "impactSound": None,
                           "castHitStopMs": 0, "castHoldMs": 52 * 1000 / 24, "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False}}
EFFECTS["sanjivani_opp"] = {"kind": "theft-clip", "label": "Sanjivani Corruption (the top seat casts)", "clip": "sanjivani_corruption/sanjivani_corruption_ai.mp4", "card_id": "sanjivani",
              "clip_sha256": "8adb25c984d3483f066756a1a4fdd11024ff7dddaee0d860ab7ded23104dd1bd", "frames": 121, "src_size": (1920, 1080), "pad_x": 0,
              "impact": 65, "impact_why": "owner ruling (21 Dec 2026): f065, the light running round the card frame has closed the outline (right side lit by f046, the top f047-f055, the left f055-f065)",
              "cell": (253, 142), "fade_in": 4, "fade_tail": 0, "edge_fades": {"cut_x": (100, 200), "cut_y": (981, 200)}, "lift": 0.6,
              "aim": (1285, 361), "mid_row": 539, "vortex_cols": (0, 420), "mid_edge": "top",
              "aim_why": "the card frame's centre (its outline runs x 1188-1382, y 171-552)",
              "mid_why": "the vortex disc's highest lit row over every frame (f036): the middle line sits there, so the vortex is wholly in the losing half",
              "contract": {"trigger": "passive", "abilityName": "Sanjivani Corruption", "anchor": "theft", "veil": 0.45, "veilOut": [72, 108], "castSound": "sfx_mantra", "impactSound": None,
                           "castHitStopMs": 0, "castHoldMs": 65 * 1000 / 24, "flightMs": 0, "crackAfterMs": 0, "destroyDwellMs": 0, "exitKind": "none", "awaited": False}}
EFFECTS["sanjivani_hi"] = dict(EFFECTS["sanjivani"], label="Sanjivani Corruption (the bottom seat, large-screen set)", cell=(433, 244), rung="hi")
EFFECTS["sanjivani_opp_hi"] = dict(EFFECTS["sanjivani_opp"], label="Sanjivani Corruption (the top seat, large-screen set)", cell=(377, 212), rung="hi")

def e1cap(C): return E1_HI_CAP if C.get("rung") == "hi" else E1_CAP
def lift_frames(frames, g):   # FINAL ruling 3: raise the mid-tones (gamma g < 1); 0 and 255 stay where they are, so no highlight clips and no pool grows
    lut = np.array([round(255.0 * (i / 255.0) ** g) for i in range(256)], np.uint8); return [lut[f] for f in frames]
def base_cell(key):   # the long side of the normal pack's cell, for the large-screen set (cell_px "base*1.5")
    m = json.load(open(os.path.join(LAB, "effects", key.replace("_hi", ""), "manifest.json"))); return max(m["cellSize"]["w"], m["cellSize"]["h"])

def sl(l, edge):
    return l[:3] if edge == "top" else l[-3:] if edge == "bottom" else l[:, :3] if edge == "left" else l[:, -3:]

def main_chain_clip(key):
    # LAB-20: a chain member. Same crop / scale / fade / feather law as the single clip; its own anchor rule (the disc's core), its own
    # scale feature, an optional named impact, side feathers, a fade-OUT (an invocation hands off, it does not end), and a body guard
    C = EFFECTS[key]; clip = os.path.join(LAB, "sources", C["clip"])
    if not os.path.exists(clip): sys.exit("the source clip is not at " + clip)
    frames, fps = decode(clip); N = len(frames); H, W = frames[0].shape[:2]
    sha = hashlib.sha256(open(clip, "rb").read()).hexdigest(); L = [luma(f) for f in frames]
    corners = max(int(np.concatenate([f[:32, :32], f[:32, -32:], f[-32:, :32], f[-32:, -32:]]).max()) for f in frames)
    far, far_mean = 0, 0.0
    for f in frames:
        content = (f.max(axis=2) > 40).astype(np.uint8); dist = cv2.distanceTransform(1 - content, cv2.DIST_L2, 5); g = f.max(axis=2)[dist > 300]
        if g.size: far = max(far, int(g.max())); far_mean = max(far_mean, float(g.mean()))
    a, b = C["range"]; kept = list(range(a, b + 1))
    core = lambda i: tuple(int(v) for v in np.unravel_index(int(np.argmax(cv2.GaussianBlur(L[i], (0, 0), 25))), (H, W))[::-1])
    CORE = core(C["anchor_frame"]); cores = {i: core(i) for i in kept}; drift = max(math.hypot(c[0] - CORE[0], c[1] - CORE[1]) for c in cores.values())
    impact, window = C["impact"], None
    if impact is not None:
        w0, w1 = C["impact_window"]; window = {i: round(float(np.abs(L[i] - L[i - 1]).mean()), 2) for i in range(w0, w1 + 1)}
    # the scale feature, measured on its frame
    sf = C["scale"]["frame"]
    if C["scale"]["feature"] == "disc":
        n, lab_, stats, _ = cv2.connectedComponentsWithStats((L[sf] > 150).astype(np.uint8), 8)
        comp = lab_[CORE[1], CORE[0]]; span = int(stats[comp, cv2.CC_STAT_WIDTH])
    else:
        xs = np.where((L[sf] > 40).any(axis=0))[0]; span = int(xs.max() - xs.min() + 1)
    x0, y0, x1, y1 = W, H, 0, 0
    for i in kept:
        ys, xs = np.where(L[i] > 4); x0, y0, x1, y1 = min(x0, int(xs.min())), min(y0, int(ys.min())), max(x1, int(xs.max()) + 1), max(y1, int(ys.max()) + 1)
    bw, bh = x1 - x0, y1 - y0
    edge = lambda sel: sum(1 for i in kept if sel(L[i]))
    edges = {"top": edge(lambda l: (l[:3] > 40).any()), "bottom": edge(lambda l: (l[-3:] > 40).any()), "left": edge(lambda l: (l[:, :3] > 40).any()), "right": edge(lambda l: (l[:, -3:] > 40).any()), "of": len(kept)}
    fades = {}
    for k, i in enumerate(kept[:C["fade_in"]]): fades[i] = round((k + 1) / float(C["fade_in"] + 1), 4)
    if C["fade_out"]:
        n_o = C["fade_out"]
        for k, i in enumerate(kept[-n_o:]): fades[i] = round(min(fades.get(i, 1.0), (n_o - k) / float(n_o + 1)), 4)
    if C["fade_tail"]:
        n_t = C["fade_tail"]
        for k, i in enumerate(kept[-n_t:]): fades[i] = round(min(fades.get(i, 1.0), 1.0 - k / float(n_t - 1)), 4)
    ft, fbm, fl, fr = C["feather_top"], C["feather_bottom"], C["feather_left"], C["feather_right"]
    guard = None
    if C.get("body_frame") is not None:
        # the disc never moves (its core drifts at most `drift` px over the kept frames), so its body box on the frame it stands alone is its box
        n, lab_, stats, _ = cv2.connectedComponentsWithStats((L[C["body_frame"]] > 40).astype(np.uint8), 8)
        comp = lab_[CORE[1], CORE[0]]; by0 = int(stats[comp, cv2.CC_STAT_TOP]); by1 = by0 + int(stats[comp, cv2.CC_STAT_HEIGHT]) - 1
        top_room, bot_room = by0, (H - 1) - by1
        ft = min(ft, max(0, top_room - 2)); fbm = min(fbm, max(0, bot_room - 2))
        guard = {"bodyFrame": C["body_frame"], "bodyRows": [by0, by1], "topRoom": top_room, "bottomRoom": bot_room, "coreDriftMax": round(drift, 1)}
    ramp_y = np.ones(H, np.float32); ramp_x = np.ones(W, np.float32)
    if ft: ramp_y[:ft] = np.linspace(0.0, 1.0, ft, endpoint=False, dtype=np.float32)
    if fbm: ramp_y[H - fbm:] = np.minimum(ramp_y[H - fbm:], np.linspace(1.0, 0.0, fbm, endpoint=True, dtype=np.float32))
    if fl: ramp_x[:fl] = np.linspace(0.0, 1.0, fl, endpoint=False, dtype=np.float32)
    if fr: ramp_x[W - fr:] = np.minimum(ramp_x[W - fr:], np.linspace(1.0, 0.0, fr, endpoint=True, dtype=np.float32))
    ramp = ramp_y[:, None, None] * ramp_x[None, :, None]
    s = C["cell_px"] / float(max(bw, bh)); cw, ch = round(bw * s), round(bh * s)
    cells = []
    for i in kept:
        f = frames[i].astype(np.float32) * ramp * fades.get(i, 1.0)
        cells.append((i, Image.fromarray(np.clip(np.round(f[y0:y1, x0:x1]), 0, 255).astype(np.uint8), "RGB").resize((cw, ch), Image.LANCZOS)))
    ROW = 4096; x, y, placed = PAD, PAD, []
    for i, c in cells:
        if x + c.width + PAD > ROW: x, y = PAD, y + c.height + PAD
        placed.append((i, c, x, y)); x += c.width + PAD
    AW = max(p[2] + p[1].width for p in placed) + PAD; AH = max(p[3] + p[1].height for p in placed) + PAD
    if AW > 4096 or AH > 4096: sys.exit("atlas %dx%d exceeds 4096" % (AW, AH))
    if AW * AH * 4 > E1_CAP: sys.exit("atlas %dx%d decodes to %.2f MB, past the E1 cap" % (AW, AH, AW * AH * 4 / 1048576))
    atlas = Image.new("RGB", (AW, AH), (0, 0, 0))
    for i, c, cx, cy in placed: atlas.paste(c, (cx, cy))
    out = os.path.join(LAB, "effects", key); os.makedirs(out, exist_ok=True)
    atlas.save(os.path.join(out, "atlas.webp"), "WEBP", quality=90, method=6)
    anchor = {"x": round((CORE[0] - x0) * s, 1), "y": round((CORE[1] - y0) * s, 1)}
    manifest = {
        "cardId": C["card_id"], "class": "effect-clip", "role": C["role"], "version": 1,
        "source": "Kling clip %s (sha256 %s…, %d frames @ %d fps, %dx%d, black ground) — kept f%03d–f%03d; packed by tools/make_effect_from_clip.py" % (os.path.basename(clip), sha[:12], N, round(fps), W, H, a, b),
        "atlas": "atlas.webp", "atlasSize": {"w": AW, "h": AH}, "channels": "rgb", "blend": "add", "alpha": "luminance",
        "fps": round(fps), "timing": "native", "cellPx": max(cw, ch), "cellSize": {"w": cw, "h": ch},
        "cells": [{"name": "f%03d" % i, "src": i, "x": cx, "y": cy, "w": c.width, "h": c.height} for i, c, cx, cy in placed],
        "impact": kept.index(impact) if impact is not None else None, "anchor": anchor,
        "scaleRule": {"feature": C["scale"]["feature"], "frame": sf, "spanSrc": span, "spanCell": round(span * s, 2), "cardWidths": C["scale"]["card_widths"], **({"cardFloorOfHalfH": C["card_floor"]} if C.get("card_floor") else {}), **({"boardFit": True} if C.get("board_fit") else {})},
        "audit": {"range": [a, b], "droppedHead": [0, a - 1] if a > 0 else None, "droppedTail": [b + 1, N - 1] if b < N - 1 else None,
                  "anchorFrame": C["anchor_frame"], "anchorPoint": list(CORE), "coreDriftMax": round(drift, 1),
                  "box": [x0, y0, x1, y1], "scale": round(s, 5), "ground": {"cornersMax": corners, "farMax": far, "farMeanMax": round(far_mean, 3)}, "edges": edges,
                  "fades": [[i, fades[i]] for i in kept if i in fades],
                  "feathers": {"top": ft, "bottom": fbm, "left": fl, "right": fr, "asked": {"top": C["feather_top"], "bottom": C["feather_bottom"], "left": C["feather_left"], "right": C["feather_right"]}, "guard": guard}},
    }
    if impact is not None:
        manifest["audit"].update({"impactSrc": impact, "impactRule": "named (owner ruling LAB-20: the ring closes around the disc)", "impactWindow": list(C["impact_window"]), "windowChange": {("f%03d" % k): v for k, v in window.items()}, "largestChangeAt": "f%03d" % max(window, key=window.get)})
    if C.get("travel"):
        # the trail's length per frame from the first kept frame: the pixels of content left of the disc body, in the body's rows. Its length
        # is the disc's speed; its running sum, normalised, is the position. Arrival = the first frame with no trail left
        n_, lab_, stats_, _ = cv2.connectedComponentsWithStats((L[C["body_frame"]] > 40).astype(np.uint8), 8); comp_ = lab_[CORE[1], CORE[0]]
        bx0 = int(stats_[comp_, cv2.CC_STAT_LEFT]); by0_ = int(stats_[comp_, cv2.CC_STAT_TOP]); by1_ = by0_ + int(stats_[comp_, cv2.CC_STAT_HEIGHT])
        lengths = []
        for i in kept:
            cols = np.where((L[i][by0_:by1_] > 40).any(axis=0))[0]; ln = max(0, bx0 - int(cols.min())) if len(cols) else 0
            if ln == 0: break
            lengths.append(ln)
        arrive = len(lengths); tot = float(sum(lengths)); cum = [0.0]
        for v in lengths: cum.append(cum[-1] + v)
        table = [round(c / tot, 4) for c in cum]
        parked = [arrive, kept.index(impact) - 1] if impact is not None else None
        manifest["travel"] = {"sourceMotion": C["travel"]["source_motion"], "from": "caster-half-centre", "to": "target-card-centre",
                              "startCell": 0, "arriveCell": arrive, "arriveSrc": kept[arrive], "trailLengths": lengths, "table": table,
                              "tableSource": "the trail's length per frame (px of content left of the disc body, rows %d-%d, body left x %d on f%03d), integrated and normalised" % (by0_, by1_ - 1, bx0, C["body_frame"]),
                              "fallbackEase": C["travel"]["fallback_ease"], "startsOn": "the first drawn strike cell (a slow decode shortens the flight, never jumps it)",
                              "rotation": {"while": "travelling", "parkedCells": parked, "zeroBy": kept.index(impact) if impact is not None else None,
                                           "rule": "Actors never rotate (the upright law stands). A directional effect may rotate its layer to align its motion feature with its board path: the rotation is taken from the actual caster-to-target vector, applies only while the feature is in motion, and eases back to the clip's authored orientation before its impact frame. An effect's authored orientation is kept at its impact."},
                              "bodyWidthSrc": int(stats_[comp_, cv2.CC_STAT_WIDTH])}
    with open(os.path.join(out, "manifest.json"), "w") as fh: json.dump(manifest, fh, indent=2); fh.write("\n")
    tw = 300; th = int(round(tw * ch / cw)); cols = 6; rows = (len(placed) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 20) + 28), (12, 12, 12)); d = ImageDraw.Draw(sheet)
    d.text((8, 8), "%s · %d cells f%03d–f%03d · cell %dx%d · atlas %dx%d · %.1f MB decoded" % (C["label"], len(placed), a, b, cw, ch, AW, AH, AW * AH * 4 / 1048576), fill=(235, 210, 150))
    for k, (i, c, _, _) in enumerate(placed):
        ox, oy = (k % cols) * tw, 28 + (k // cols) * (th + 20)
        sheet.paste(c.resize((tw, th), Image.LANCZOS), (ox, oy + 20)); td = ImageDraw.Draw(sheet)
        ax, ay = ox + anchor["x"] * tw / cw, oy + 20 + anchor["y"] * th / ch; td.ellipse([ax - 3, ay - 3, ax + 3, ay + 3], outline=(80, 200, 255))
        td.text((ox + 4, oy + 4), "f%03d%s" % (i, "  ★ IMPACT" if i == impact else ""), fill=(255, 120, 120) if i == impact else (255, 220, 120))
    sheet.save(os.path.join(LAB, "frames", key + "_effect_sheet.jpg"), quality=88)
    print("%s: %d frames · ground corners %d, far %d (mean %.3f) · kept f%03d–f%03d (%d cells) · core %s drift %.1f px · %s %d px on f%03d · box %dx%d · edges %s" % (key, N, corners, far, far_mean, a, b, len(kept), CORE, drift, C["scale"]["feature"], span, sf, bw, bh, edges))
    print("   feathers top %d bottom %d left %d right %d · guard %s · fades %s" % (ft, fbm, fl, fr, guard, [fades[i] for i in kept if i in fades]))
    if impact is not None: print("   impact f%03d (cell %d, named) · window changes %s · largest change at %s" % (impact, kept.index(impact), window, manifest["audit"]["largestChangeAt"]))
    print("   atlas %dx%d · %.1f KB · decoded %.2f MB · cells %dx%d · anchor %s" % (AW, AH, os.path.getsize(os.path.join(out, "atlas.webp")) / 1024, AW * AH * 4 / 1048576, cw, ch, anchor))
    return manifest

def main_chain(key):
    C = EFFECTS[key]
    for k in C["clips"]: main_chain_clip(k)
    inv = json.load(open(os.path.join(LAB, "effects", C["clips"][0], "manifest.json"))); stk = json.load(open(os.path.join(LAB, "effects", C["clips"][1], "manifest.json")))
    # LAB-20b: the strike layer starts at the invocation disc's on-screen size and recedes to its own — the ratio, from both packs' own scale rules
    scale_from = None
    if stk.get("travel"):
        inv_disc = inv["scaleRule"]["cardWidths"]                                             # card widths across, on screen
        stk_disc = stk["travel"]["bodyWidthSrc"] * stk["scaleRule"]["cardWidths"] / stk["scaleRule"]["spanSrc"]
        scale_from = round(inv_disc / stk_disc, 4)
    chain = {"cardId": C["card_id"], "cardName": C["card_name"], "class": "effect-chain", "version": 1,
             "clips": [{"role": EFFECTS[k]["role"], "manifest": "../" + k + "/manifest.json"} for k in C["clips"]],
             "handoff": "sequential: the invocation is released at the handoff, then the strike decodes (E1: one effect clip decoded at a time)",
             "contract": C["contract"]}
    if scale_from is not None: chain["travel"] = {"scaleFrom": scale_from, "scaleTo": 1.0, "why": "the invocation disc (%.1f card widths on screen) hands off in place to the strike disc (%.3f card widths): the strike layer eases from the one to the other on the travel curve, receding as it flies" % (inv["scaleRule"]["cardWidths"], stk["travel"]["bodyWidthSrc"] * stk["scaleRule"]["cardWidths"] / stk["scaleRule"]["spanSrc"])}
    out = os.path.join(LAB, "effects", key); os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "chain.json"), "w") as fh: json.dump(chain, fh, indent=2); fh.write("\n")
    print("chain %s: %s" % (key, [c["manifest"] for c in chain["clips"]]))


def main_chain2(key):
    # LAB-25: a STRIKE then an AFTERGLOW (the reverse of LAB-20's invoke then strike): the strike carries the impact, the afterglow starts at a
    # fixed delay after it; the strike is released at the handoff before the afterglow decodes (E1: one effect clip decoded at a time)
    C = EFFECTS[key]
    for k in C["clips"]: main_vignette(k)
    chain = {"cardId": C["card_id"], "cardName": C["card_name"], "class": "effect-chain", "shape": "strike-afterglow", "version": 1,
             "clips": [{"role": EFFECTS[k]["role"], "manifest": "../" + k + "/manifest.json"} for k in C["clips"]],
             "handoff": "sequential: the strike (the fire) is released at the handoff, then the afterglow (the gold) decodes (E1: one effect clip decoded at a time)",
             "contract": C["contract"]}
    out = os.path.join(LAB, "effects", key); os.makedirs(out, exist_ok=True)
    with open(os.path.join(out, "chain.json"), "w") as fh: json.dump(chain, fh, indent=2); fh.write("\n")
    print("chain %s: %s" % (key, [c["manifest"] for c in chain["clips"]]))


def decode(path):
    cap = cv2.VideoCapture(path); fps = cap.get(cv2.CAP_PROP_FPS); out = []
    while True:
        ok, f = cap.read()
        if not ok: break
        out.append(cv2.cvtColor(f, cv2.COLOR_BGR2RGB))
    return out, fps

def luma(f): return f.astype(np.float32) @ LUMA

def main(key):
    if key not in EFFECTS: sys.exit("unknown effect %r — one of %s" % (key, ", ".join(EFFECTS)))
    C = EFFECTS[key]; clip = os.path.join(LAB, "sources", C["clip"])
    if not os.path.exists(clip): sys.exit("the source clip is not at " + clip)
    if C.get("clip_sha256") and hashlib.sha256(open(clip, "rb").read()).hexdigest() != C["clip_sha256"]: sys.exit("the source clip's sha256 is not the staged %s - STOP" % C["clip_sha256"])   # WAVE1-CLIPS-1: provenance before any decode
    frames, fps = decode(clip); N = len(frames); H, W = frames[0].shape[:2]
    if C.get("lift"): frames = lift_frames(frames, C["lift"])   # FINAL ruling 3
    sha = hashlib.sha256(open(clip, "rb").read()).hexdigest()
    L = [luma(f) for f in frames]

    # the ground: black, measured — the corners in every channel, and the brightest pixel far (> 300 px) from any content
    corners = max(int(np.concatenate([f[:32, :32], f[:32, -32:], f[-32:, :32], f[-32:, -32:]]).max()) for f in frames)
    far = 0
    for f in frames:
        content = (f.max(axis=2) > 40).astype(np.uint8)
        dist = cv2.distanceTransform(1 - content, cv2.DIST_L2, 5); g = f.max(axis=2)[dist > 300]
        if g.size: far = max(far, int(g.max()))

    a, b = C["range"]; kept = list(range(a, b + 1))
    # the impact frame: the largest picture change inside its window — must agree with the ruled frame
    w0, w1 = C["impact_window"]
    change = {i: float(np.abs(L[i] - L[i - 1]).mean()) for i in range(w0, w1 + 1)}
    impact = max(change, key=change.get)
    if impact != C["impact"]: sys.exit("the measured impact f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
    blur = cv2.GaussianBlur(L[impact][H // 2:], (0, 0), 9); iy, ix = np.unravel_index(int(np.argmax(blur)), blur.shape); IMP = (int(ix), int(iy + H // 2))
    # the ring on the scale frame: bright (> 150) pixels below the ring floor, off the beam column
    yy, xx = np.where(L[C["scale_frame"]] > 150); m = (yy > C["ring_floor"]) & (np.abs(xx - IMP[0]) > C["beam_half"])
    ring_d = int(xx[m].max() - xx[m].min() + 1)
    # the crop box: the union of content (luma > 4) over the kept frames
    x0, y0, x1, y1 = W, H, 0, 0
    for i in kept:
        ys, xs = np.where(L[i] > 4); x0, y0, x1, y1 = min(x0, int(xs.min())), min(y0, int(ys.min())), max(x1, int(xs.max()) + 1), max(y1, int(ys.max()) + 1)
    bw, bh = x1 - x0, y1 - y0
    top_cut = sum(1 for i in kept if (L[i][:3] > 40).any()); bot_cut = sum(1 for i in kept if (L[i][-3:] > 40).any())
    side_cut = sum(1 for i in kept if (L[i][:, :3] > 40).any() or (L[i][:, -3:] > 40).any())

    n_in, n_tail = C["fade_in"], C["fade_tail"]
    fades = {}
    for k, i in enumerate(kept[:n_in]): fades[i] = round((k + 1) / float(n_in + 1), 4)
    for k, i in enumerate(kept[-n_tail:]): fades[i] = round(min(fades.get(i, 1.0), 1.0 - k / float(n_tail - 1)), 4)
    # the bottom band's guard: the lowest RING-BODY row (>= RING_ROW bright pixels off the beam column), impact up to the fade tail
    def body_low(i):
        f = L[i] > 150; f[:, max(0, IMP[0] - C["beam_half"]):IMP[0] + C["beam_half"] + 1] = False
        rows = np.where(f.sum(axis=1) >= RING_ROW)[0]; return int(rows.max()) if len(rows) else -1
    tail0 = kept[-C["fade_tail"]]
    guard_frames = [i for i in kept if impact <= i < tail0]
    lows = {i: body_low(i) for i in guard_frames}; ring_low = max(lows.values()); ring_low_at = min(i for i, v in lows.items() if v == ring_low)
    room = (H - 1) - ring_low
    fb = min(C["feather_bottom"], max(0, room - 2)); ft = C["feather_top"]
    into = [i for i in kept if i >= tail0 and body_low(i) >= H - fb] if fb else []

    # per frame: crop, feather, fade (in source space), then one scale for every cell
    cell_px = C["cell_px"]; CAP = e1cap(C)
    if isinstance(cell_px, str) and cell_px.startswith("base*"): cell_px = int(round(base_cell(key) * float(cell_px[5:])))   # FINAL ruling 5
    if cell_px == "largest":
        # WAVE1-CLIPS-1 ruling 3: the smaller cells — the LARGEST cell (long side, px) whose pack stays under E1 (the PASHU-V2 rule, in this class)
        def fits(c):
            s2 = c / float(max(bw, bh)); cw2, ch2 = round(bw * s2), round(bh * s2); per = max(1, (4096 - PAD) // (cw2 + PAD)); rows2 = (len(kept) + per - 1) // per
            AW2, AH2 = per * cw2 + (per + 1) * PAD, rows2 * ch2 + (rows2 + 1) * PAD
            return AW2 <= 4096 and AH2 <= 4096 and AW2 * AH2 * 4 <= CAP
        cell_px = max(c for c in range(160, 513) if fits(c))
    s = cell_px / float(max(bw, bh)); cw, ch = round(bw * s), round(bh * s)
    ramp_y = np.ones(H, np.float32)
    if ft: ramp_y[:ft] = np.linspace(0.0, 1.0, ft, endpoint=False, dtype=np.float32)
    if fb: ramp_y[H - fb:] = np.minimum(ramp_y[H - fb:], np.linspace(1.0, 0.0, fb, endpoint=True, dtype=np.float32))
    cells = []
    for i in kept:
        f = frames[i].astype(np.float32) * ramp_y[:, None, None] * fades.get(i, 1.0)
        crop = np.clip(np.round(f[y0:y1, x0:x1]), 0, 255).astype(np.uint8)
        cells.append((i, Image.fromarray(crop, "RGB").resize((cw, ch), Image.LANCZOS)))
    ROW = 4096; x, y, rowh, placed = PAD, PAD, 0, []
    for i, c in cells:
        if x + c.width + PAD > ROW: x, y, rowh = PAD, y + rowh + PAD, 0
        placed.append((i, c, x, y)); x += c.width + PAD; rowh = max(rowh, c.height)
    AW = max(p[2] + p[1].width for p in placed) + PAD; AH = max(p[3] + p[1].height for p in placed) + PAD
    if AW > 4096 or AH > 4096: sys.exit("atlas %dx%d exceeds 4096" % (AW, AH))
    if AW * AH * 4 > CAP: sys.exit("atlas %dx%d decodes to %.2f MB, past the E1 cap" % (AW, AH, AW * AH * 4 / 1048576))   # WAVE1-CLIPS-1: E1 enforced in this class too
    atlas = Image.new("RGB", (AW, AH), (0, 0, 0))
    for i, c, cx, cy in placed: atlas.paste(c, (cx, cy))
    out = os.path.join(LAB, "effects", key); os.makedirs(out, exist_ok=True)
    atlas.save(os.path.join(out, "atlas.webp"), "WEBP", quality=90, method=6)

    anchor = {"x": round((IMP[0] - x0) * s, 1), "y": round((IMP[1] - y0) * s, 1)}
    manifest = {
        "cardId": C["card_id"], "class": "effect-clip", "version": 1,
        "source": "Kling clip %s (sha256 %s…, %d frames @ %d fps, %dx%d, black ground) — kept f%03d–f%03d; packed by tools/make_effect_from_clip.py" % (os.path.basename(clip), sha[:12], N, round(fps), W, H, a, b),
        "atlas": "atlas.webp", "atlasSize": {"w": AW, "h": AH}, "channels": "rgb", "blend": "add", "alpha": "luminance",
        "fps": round(fps), "timing": "native", "cellPx": max(cw, ch), "cellSize": {"w": cw, "h": ch},
        "cells": [{"name": "f%03d" % i, "src": i, "x": cx, "y": cy, "w": c.width, "h": c.height} for i, c, cx, cy in placed],
        "impact": kept.index(impact), "anchor": anchor, **({"rung": "hi"} if C.get("rung") == "hi" else {}), **({"lift": C["lift"]} if C.get("lift") else {}),
        "scaleRule": {"ringFrame": C["scale_frame"], "ringDiameterSrc": ring_d, "ringDiameterCell": round(ring_d * s, 2), "cardWidths": C["card_widths"], **({"cardFloorOfHalfH": C["card_floor"]} if C.get("card_floor") else {}), **({"boardFit": True} if C.get("board_fit") else {})},
        "contract": C["contract"],
        "audit": {"range": [a, b], "droppedHead": [0, a - 1] if a > 0 else None, "droppedTail": [b + 1, N - 1] if b < N - 1 else None,
                  "impactSrc": impact, "impactWindow": list(C["impact_window"]), "impactChange": round(change[impact], 2), "impactPoint": list(IMP),
                  **({"cellPx": {"asked": "largest", "used": cell_px, "why": "WAVE1-CLIPS-1 ruling 3: the largest cell whose pack decodes under the E1 cap"}, "sourceSha256": sha} if C["cell_px"] == "largest" else {}),
                  "box": [x0, y0, x1, y1], "scale": round(s, 5),
                  "ground": {"cornersMax": corners, "farMax": far},
                  "edges": {"top": top_cut, "bottom": bot_cut, "sides": side_cut, "of": len(kept)},
                  "fadeIn": [[i, fades[i]] for i in kept[:n_in]], "fadeTail": [[i, fades[i]] for i in kept[-n_tail:]],
                  "featherTop": {"px": ft, "cellPx": round(ft * s, 1)},
                  "featherBottom": {"px": fb, "asked": C["feather_bottom"], "cellPx": round(fb * s, 1), "ringBodyLowest": ring_low, "ringBodyLowestAt": ring_low_at, "room": room,
                                    "guardScope": "impact to fade tail", "guardFrames": [guard_frames[0], guard_frames[-1]], "ringRow": RING_ROW,
                                    "bodyInBandTail": [[i, fades[i]] for i in into]}},
    }
    with open(os.path.join(out, "manifest.json"), "w") as fh: json.dump(manifest, fh, indent=2); fh.write("\n")

    # the owner's sheet: every cell, the impact starred, the anchor marked
    tw = 300; th = int(round(tw * ch / cw)); cols = 6; rows = (len(placed) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 20) + 28), (12, 12, 12)); d = ImageDraw.Draw(sheet)
    d.text((8, 8), "%s effect clip · %d cells f%03d–f%03d · impact f%03d (cell %d) · cell %dx%d · atlas %dx%d · %.1f MB decoded" % (C["label"], len(placed), a, b, impact, kept.index(impact), cw, ch, AW, AH, AW * AH * 4 / 1048576), fill=(235, 210, 150))
    for k, (i, c, _, _) in enumerate(placed):
        ox, oy = (k % cols) * tw, 28 + (k // cols) * (th + 20)
        t = c.resize((tw, th), Image.LANCZOS); sheet.paste(t, (ox, oy + 20)); td = ImageDraw.Draw(sheet)
        ax, ay = ox + anchor["x"] * tw / cw, oy + 20 + anchor["y"] * th / ch; td.ellipse([ax - 3, ay - 3, ax + 3, ay + 3], outline=(80, 200, 255))
        td.text((ox + 4, oy + 4), "f%03d%s" % (i, "  ★ IMPACT" if i == impact else ""), fill=(255, 120, 120) if i == impact else (255, 220, 120))
    os.makedirs(os.path.join(LAB, "frames"), exist_ok=True); sheet.save(os.path.join(LAB, "frames", key + "_effect_sheet.jpg"), quality=88)

    print("clip %d frames @ %.0f fps · %dx%d · ground: corners max %d, >300 px from content max %d" % (N, fps, W, H, corners, far))
    print("kept f%03d–f%03d (%d cells) · impact f%03d (change %.2f, cell %d) at %s · ring on f%03d %d px across" % (a, b, len(kept), impact, change[impact], kept.index(impact), IMP, C["scale_frame"], ring_d))
    print("box x %d–%d y %d–%d = %dx%d · edges touched: top %d, bottom %d, sides %d of %d frames" % (x0, x1, y0, y1, bw, bh, top_cut, bot_cut, side_cut, len(kept)))
    print("feathers: top %d px · bottom %d px (asked %d; ring body lowest y %d on f%03d across f%03d–f%03d, room %d; the body grows into the band only in the fade tail: %s) · fade-in %s · fade tail %s" % (
        ft, fb, C["feather_bottom"], ring_low, ring_low_at, guard_frames[0], guard_frames[-1], room, [["f%03d" % i, fades[i]] for i in into], [fades[i] for i in kept[:n_in]], [fades[i] for i in kept[-n_tail:]]))
    print("atlas %dx%d · %.1f KB · decoded %.2f MB · cells %dx%d · anchor %s" % (AW, AH, os.path.getsize(os.path.join(out, "atlas.webp")) / 1024, AW * AH * 4 / 1048576, cw, ch, anchor))

def sf_core(C): return C["scale"]["frame"]   # LAB-24: an arming clip (no impact) reads its core off its scale frame

def main_vignette(key):
    # LAB-21: the VIGNETTE CLASS — a single strike clip whose content fills the frame and crosses EVERY edge in EVERY frame. Three things
    # differ from the Vajra class: (1) an ALL-EDGE vignette instead of top/bottom bands, with a CORE-BODY guard per edge; (2) the anchor is
    # the clip's own core (its brightest point in a named region), not a strike point on a card — these plates hang on the enemy half;
    # (3) the scale feature is measured per clip and the card-width figure is whatever measured legibility allows (2.4 is a default, not a law).
    C = EFFECTS[key]; clip = os.path.join(LAB, "sources", C["clip"])
    if not os.path.exists(clip): sys.exit("the source clip is not at " + clip)
    if C.get("clip_md5") and hashlib.md5(open(clip, "rb").read()).hexdigest() != C["clip_md5"]: sys.exit("the source clip's md5 is not the staged %s - STOP" % C["clip_md5"])   # LAB-24: provenance before any decode
    if C.get("clip_sha256") and hashlib.sha256(open(clip, "rb").read()).hexdigest() != C["clip_sha256"]: sys.exit("the source clip's sha256 is not the staged %s - STOP" % C["clip_sha256"])   # PASHU-V2: provenance before any decode
    frames, fps = decode(clip); N = len(frames); H, W = frames[0].shape[:2]
    if C.get("lift"): frames = lift_frames(frames, C["lift"])   # FINAL ruling 3
    sha = hashlib.sha256(open(clip, "rb").read()).hexdigest()
    L = [luma(f) for f in frames]
    a, b = C["range"]; kept = list(range(a, b + 1))
    extra = {}
    if C.get("bolt_onset"):
        # PASHU-V2 (owner ruling B2): the kept portion starts on the bolt's FIRST frame — the first frame with at least min_px pixels max(R,G,B) > lit
        # (f001's faint speck, 42 px at most 52, is not the bolt: it falls before the range)
        bo = C["bolt_onset"]; onset = next((i for i in range(N) if int((frames[i].max(axis=2) > bo["lit"]).sum()) >= bo.get("min_px", 1)), None)
        if onset != bo["expect"]: sys.exit("the measured bolt onset f%s disagrees with the ruled f%03d" % (onset, bo["expect"]))
        if a != onset: sys.exit("the range must start on the bolt's first frame (f%03d), not f%03d" % (onset, a))
        lit0 = frames[onset].max(axis=2) > bo["lit"]; ys0, xs0 = np.where(lit0)
        extra["boltOnset"] = {"frame": onset, "rule": "the first frame with at least %d pixels max(R,G,B) > %d" % (bo.get("min_px", 1), bo["lit"]), "litPx": int(lit0.sum()),
                              "before": {"f%03d" % i: {"litPx": int((frames[i].max(axis=2) > bo["lit"]).sum()), "max": int(frames[i].max())} for i in range(0, onset)},
                              "box": [int(xs0.min()), int(ys0.min()), int(xs0.max()) + 1, int(ys0.max()) + 1], "blackBefore": list(range(0, onset))}
    if C.get("strike_onset"):
        # LAB-24: the rise ends BEFORE the strike. Onset = the first frame in the window whose head region grows a bright yellow-green component >= minArea
        so = C["strike_onset"]; y0r, y1r, x0r, x1r = so["region"]; onset = None; areas = {}
        for i in range(so["window"][0], so["window"][1] + 1):
            f = frames[i][y0r:y1r, x0r:x1r].astype(np.int16); m = ((f[..., 1] > 200) & (f[..., 0] > 140) & (f[..., 2] < 120)).astype(np.uint8)
            n2, _, st2, _ = cv2.connectedComponentsWithStats(m, 8); big = int(st2[1:, cv2.CC_STAT_AREA].max()) if n2 > 1 else 0; areas["f%03d" % i] = big
            if onset is None and big >= so["minArea"]: onset = i
        if onset != so["expect"]: sys.exit("the measured strike onset f%s disagrees with the ruled f%03d" % (onset, so["expect"]))
        if b != onset - 1: sys.exit("the rise must end on the frame before the strike onset (f%03d), not f%03d" % (onset - 1, b))
        extra["strikeOnset"] = {"frame": onset, "rule": "the first frame whose head region grows a bright component >= %d px" % so["minArea"], "areas": areas}
    if C.get("reframe_onset"):
        # LAB-25: the clip RECEDES inside hard vertical cuts at its end (a reframe) — the onset is the first frame whose lit columns stop short of
        # a side edge with a hard step; the range must end the frame before it
        ro = C["reframe_onset"]; onset = None
        for i in range(N):
            al = frames[i].max(axis=2); cm = al.astype(np.float32).mean(axis=0); lit = np.where((al > 12).any(axis=0))[0]
            if lit.size and (lit.min() >= 2 or lit.max() <= W - 3):
                x0r, x1r = int(lit.min()), int(lit.max()); step = max(float(cm[x0r + 3] - cm[max(0, x0r - 3)]), float(cm[x1r - 3] - cm[min(W - 1, x1r + 3)]))
                if step > ro["stepThr"]: onset = i; break
        if onset != ro["expect"]: sys.exit("the measured reframe onset f%s disagrees with the ruled f%03d" % (onset, ro["expect"]))
        if b != onset - 1: sys.exit("the range must end the frame before the reframe onset (f%03d), not f%03d" % (onset - 1, b))
        extra["reframeOnset"] = {"frame": onset, "rule": "the first frame whose lit columns stop short of a side edge behind a hard step > %d luma" % ro["stepThr"]}
    if C.get("dedup_mae") is not None:
        # LAB-24: the standing duplicate rule, asserted (the vignette class keeps its whole range; a true duplicate would be a wasted cell)
        mae = [float(np.abs(frames[i].astype(np.int16) - frames[i - 1].astype(np.int16)).mean()) for i in kept[1:]]
        dups = [kept[k + 1] for k, v in enumerate(mae) if v < C["dedup_mae"]]
        if dups: sys.exit("true duplicates in the kept range (mean |d| < %.1f): f%s - STOP (keep_duplicates is a ruling)" % (C["dedup_mae"], ", f".join("%03d" % i for i in dups)))
        extra["dedup"] = {"rule": "mean |d| vs the previous frame < %.1f is a true duplicate" % C["dedup_mae"], "trueDuplicates": 0, "minNeighbourMae": round(min(mae), 3), "minAt": "f%03d" % kept[1 + int(np.argmin(mae))], "keepDuplicates": False}

    # THE GROUND, on the game's own bake metric (alpha = max(R,G,B), T72 bakeAlpha). METHOD NOTE: the Vajra-class "brightest pixel > 300 px
    # from any content" is STRUCTURALLY UNAVAILABLE here — the content leaves no such region — so the ground is stated as the exact-zero
    # share (a true transparent floor) and the 1..4 pedestal share (a lifted veil would live there and wash the board under `lighter`).
    zero_min, ped_max, far = 1.0, 0.0, None
    for i in kept:
        al = frames[i].max(axis=2)
        zero_min = min(zero_min, float((al == 0).mean())); ped_max = max(ped_max, float(((al >= 1) & (al <= 4)).mean()))
        dist = cv2.distanceTransform(1 - (al > 40).astype(np.uint8), cv2.DIST_L2, 5)
        g = al[dist > 300]
        if g.size: far = max(far or 0, int(g.max()))
    corners = max(int(np.concatenate([frames[i][:32, :32], frames[i][:32, -32:], frames[i][-32:, :32], frames[i][-32:, -32:]]).max()) for i in kept)
    flash_ground = None
    if C.get("flash_ground"):
        # PASHU-V2: the flash's bloom fills the frame (f010-f029 reach the side/bottom edges), so the whole-range pedestal and far readings measure
        # the BLOOM, not the floor. The floor is stated where the flash is not: the frames before the bolt (exact black) and the kept frames whose
        # content no longer reaches the left, right or bottom edge (the standing ped < 6% / far <= 4 readings apply there)
        # the flash's BLOOM: a soft 1-4 halo over the whole frame from the landing until it decays. The floor settles on the first kept frame after
        # the landing from which EVERY later kept frame holds the standing pedestal reading (< 6%); the floor is read from there on
        pedk = {i: float(((frames[i].max(axis=2) >= 1) & (frames[i].max(axis=2) <= 4)).mean()) for i in kept}
        settle = next(i for i in kept if i > C["impact"] and all(pedk[j] < 0.06 for j in kept if j >= i))
        calm = [i for i in kept if i >= settle]
        ped2, far2 = 0.0, None
        for i in calm:
            al = frames[i].max(axis=2); ped2 = max(ped2, float(((al >= 1) & (al <= 4)).mean()))
            dist = cv2.distanceTransform(1 - (al > 40).astype(np.uint8), cv2.DIST_L2, 5); g = al[dist > 300]
            if g.size: far2 = max(far2 or 0, int(g.max()))
        flash = [i for i in kept if i not in calm and i > C["impact"]]
        flash_ground = {"rule": "the floor outside the flash: the kept frames from the first frame after the landing from which every later frame's 1-4 pedestal share stays under 6%; before it, the 1-4 levels are the flash's own bloom (at most 4/255 under additive blending)", "settlesAt": settle,
                        "bloomPedestalMax": round(max(pedk[i] for i in kept if i < settle), 5),
                        "flashFrames": [flash[0], flash[-1]] if flash else None, "calmFrames": [calm[0], calm[-1]] if calm else None,
                        "pedestal1to4ShareMax": round(ped2, 5), "farMax": far2,
                        "blackBefore": {"frames": list(range(0, a)), "maxValue": int(max(frames[i].max() for i in range(0, a))) if a > 0 else None}}

    # THE IMPACT. "escalation": the biggest escalation STEP inside the window — the steepest 3-frame rise in the clip's own ADDED light
    # (rgb * alpha/255, the shipping contribution), which is what a detonation's peak actually is. "positional" (the S1 pattern): the clip
    # starts at the beat and the impact cell is the one the beat lands on — nothing to measure, so the ruled frame stands.
    add = [float((frames[i].astype(np.float32) * (frames[i].max(axis=2).astype(np.float32) / 255.0)[..., None]).mean()) for i in range(N)]
    if C["impact_rule"] == "escalation":
        w0, w1 = C["impact_window"]
        rise = {i: add[i] - add[i - 3] for i in range(max(w0, 3), w1 + 1)}
        impact = max(rise, key=rise.get)
        if impact != C["impact"]: sys.exit("the measured escalation step f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
        imp_note = {"rule": "escalation", "window": [w0, w1], "riseOver3Frames": round(rise[impact], 3)}
    elif C["impact_rule"] == "landing":
        # LAB-22: THE LANDING — the ground-touch. The ground disc's plane is read off the first frame (the rows whose bright extent spans
        # > 1400 px); the ground band runs 60 rows above it to 120 below. The landing is the frame whose ground band blows out fastest
        # (the steepest 2-frame rise in its >= 235 share) inside the window — the orb meeting the disc.
        ext = []
        for y in range(H):
            xs = np.where(L[0][y] > 120)[0]; ext.append(int(xs.max() - xs.min()) if xs.size > 2 else 0)
        D0 = min(y for y in range(H) if ext[y] > 1400); gb0, gb1 = max(0, D0 - 60), min(H, D0 + 120)
        gbl = [float((L[i][gb0:gb1] >= 235).mean()) for i in range(N)]
        w0, w1 = C["impact_window"]
        rise = {i: gbl[i] - gbl[i - 2] for i in range(max(w0, 2), w1 + 1)}
        impact = max(rise, key=rise.get)
        if impact != C["impact"]: sys.exit("the measured landing f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
        imp_note = {"rule": "landing", "window": [w0, w1], "groundBand": [gb0, gb1], "discPlaneRow": D0, "groundBlownRiseOver2Frames": round(rise[impact], 4),
                    "groundBlownAtImpact": round(gbl[impact], 4), "why": "owner ruling LAB-22/1: the units die at the strike (the orb meeting the disc); the bloom is aftermath"}
    elif C["impact_rule"] == "boltlanding":
        # PASHU-V2 (owner ruling B1): THE LANDING — the bolt's thin column bursts into the ground streak. The lit span (columns holding any
        # pixel max(R,G,B) > 40) jumps by the largest RATIO of one frame over the one before inside the window
        span = []
        for i in range(N):
            cols = np.where((frames[i].max(axis=2) > 40).any(axis=0))[0]; span.append(int(cols.max() - cols.min() + 1) if cols.size else 0)
        w0, w1 = C["impact_window"]; ratio = {i: span[i] / float(max(1, span[i - 1])) for i in range(max(w0, 1), w1 + 1)}
        impact = max(ratio, key=ratio.get)
        if impact != C["impact"]: sys.exit("the measured landing f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
        imp_note = {"rule": "boltlanding", "window": [w0, w1], "litSpanBefore": span[impact - 1], "litSpanAtLanding": span[impact], "spanRatio": round(ratio[impact], 2),
                    "litSpans": {"f%03d" % i: span[i] for i in range(w0 - 1, w1 + 1)},
                    "why": "owner ruling B1 (2026-11-21): the impact is the LANDING, pinned to the damage beat (the Brahmastra precedent, LAB-22/1); the bolt's fall is the lead inside the cast hold"}
    elif C["impact_rule"] == "groundband":
        # LAB-24: THE FLOOD ERUPTS - the ground ring's plane is read off a ring frame (the widest bright row in the bottom third); the ground band
        # runs 80 rows above it to 40 below. The eruption is the steepest 2-frame rise of that band's ADDED light inside the window
        rf = C["ground_ring_frame"]; ext = [int((L[rf][y] > 150).sum()) for y in range(H)]; lo = int(H * 0.66); ring = lo + int(np.argmax(ext[lo:]))
        gb0, gb1 = ring - 80, min(H, ring + 40)
        gba = [float((frames[i][gb0:gb1].astype(np.float32) * (frames[i][gb0:gb1].max(axis=2).astype(np.float32) / 255.0)[..., None]).mean()) for i in range(N)]
        w0, w1 = C["impact_window"]; rise = {i: gba[i] - gba[i - 2] for i in range(max(w0, 2), w1 + 1)}
        impact = max(rise, key=rise.get)
        if impact != C["impact"]: sys.exit("the measured eruption f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
        imp_note = {"rule": "groundband", "window": [w0, w1], "ringRow": ring, "groundBand": [gb0, gb1], "addedLightRiseOver2Frames": round(rise[impact], 3),
                    "why": "the flood erupts where the streams land; the drain's first `venom` beat drains a Unit, and the eruption is pinned to it"}
    elif C["impact_rule"] == "wallcover":
        # LAB-25: THE WALL JOINS — the ground line is the widest bright row (Rec.709 luma > 150) in the lower 70%, its mode over the clip; the
        # wall cover is the share of columns lit in the band 220..40 rows above it; the impact is its steepest 3-frame rise inside the window
        L7 = np.array([0.2126, 0.7152, 0.0722], np.float32)
        gl = [int(np.argmax(((frames[i][int(H * 0.3):].astype(np.float32) @ L7) > 150).sum(axis=1))) + int(H * 0.3) for i in range(N)]
        G = int(np.bincount(gl).argmax()); cov = [float((((frames[i][G - 220:G - 40].astype(np.float32) @ L7) > 150).any(axis=0)).mean()) for i in range(N)]
        w0, w1 = C["impact_window"]; rise = {i: cov[i] - cov[i - 3] for i in range(max(w0, 3), w1 + 1)}
        impact = max(rise, key=rise.get)
        if impact != C["impact"]: sys.exit("the measured wall-join f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
        imp_note = {"rule": "wallcover", "window": [w0, w1], "groundLineMode": G, "groundLineRange": [min(gl), max(gl)], "coverRiseOver3Frames": round(rise[impact], 3),
                    "why": "the pillars join the wall: the fire lands on the first damage beat"}
    elif C["impact_rule"] == "coronasnap":
        # LAB-26: THE CORONA SNAPS — the spiral converts into the lightning corona; the impact is the steepest 3-frame rise of the LIT share
        # (pixels over 150 of the whole frame) inside the window. The same shape as wallcover, read over the frame instead of a ground band
        lit = [float((frames[i].max(axis=2) > 150).mean()) for i in range(N)]
        w0, w1 = C["impact_window"]; rise = {i: lit[i] - lit[i - 3] for i in range(max(w0, 3), w1 + 1)}
        impact = max(rise, key=rise.get)
        if impact != C["impact"]: sys.exit("the measured corona snap f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
        imp_note = {"rule": "coronasnap", "window": [w0, w1], "litRiseOver3Frames": round(rise[impact], 4), "litAtSnap": round(lit[impact], 4),
                    "why": "the vortex becomes the corona: the Surge's +3 lands on the buff beat, and the snap is pinned to it"}
    elif C["impact_rule"] == "largestchange":
        # WAVE1-CLIPS-1: the LARGEST PICTURE CHANGE inside the window — the mean |luma(f) - luma(f-1)|, the Vajra-class measure (LAB-19), in this class
        w0, w1 = C["impact_window"]; change = {i: float(np.abs(L[i] - L[i - 1]).mean()) for i in range(w0, w1 + 1)}
        impact = max(change, key=change.get)
        if impact != C["impact"]: sys.exit("the measured largest change f%03d disagrees with the ruled f%03d" % (impact, C["impact"]))
        imp_note = {"rule": "largestchange", "window": [w0, w1], "changes": {"f%03d" % i: round(v, 2) for i, v in change.items()},
                    "why": "WAVE1-CLIPS-1 ruling 2: the serpents strike the ground; the Venom tokens land on that beat"}
    elif C["impact_rule"] == "ruled":
        # WAVE1-CLIPS-1 batch 2: the OWNER'S RULED beat frame (the moment the picture means, not a measure of change); the picture change around it is recorded
        impact = C["impact"]; w0, w1 = C["impact_window"]; change = {i: float(np.abs(L[i] - L[i - 1]).mean()) for i in range(w0, w1 + 1)}
        imp_note = {"rule": "ruled", "changes": {"f%03d" % i: round(v, 2) for i, v in change.items()}, "why": C["impact_why"]}
    elif C["impact_rule"] == "none":
        impact = None; imp_note = ({"rule": "none", "why": "an AFTERGLOW: it starts on the game's own wash timer after the burn (positional, the classic delay x vfxT), so it has no impact cell and no beat gate"}
                                   if C.get("role") == "afterglow" else {"rule": "none", "why": "an ARMING visual: the cast resolves nothing (flag-only), so the rise has no impact cell and no beat gate"})   # LAB-25
    else:
        impact = C["impact"]; imp_note = {"rule": "positional", "why": "the clip starts at the beat (S1); the impact cell is the one the first resolution cue lands on"}
    if impact is not None and impact not in kept: sys.exit("the impact f%03d is outside the kept range" % impact)

    # THE ANCHOR: the clip's core — the brightest blurred point on the impact frame, inside the named region
    reg = L[impact if impact is not None else sf_core(C)] if C["anchor_region"] in ("frame", "top-flush", "bottom-flush", "divider-flush", "centre") else L[impact][:int(H * 0.60)]
    blur = cv2.GaussianBlur(reg, (0, 0), 15); ay, ax = np.unravel_index(int(np.argmax(blur)), blur.shape); CORE = (int(ax), int(ay))

    # THE SCALE FEATURE, measured per clip
    sf = C["scale"]["frame"]
    if C["scale"]["feature"] == "mandala ring diameter":
        # the ring's chord on the VERTICAL axis, read in columns off the beams (the LAB-19 off-beam method — the arms run horizontally)
        G = C["guard"]; al = frames[sf].max(axis=2)
        band = np.hstack([al[:, max(0, CORE[0] - G["col_out"]):max(0, CORE[0] - G["col_in"])], al[:, CORE[0] + G["col_in"]:CORE[0] + G["col_out"]]]).max(axis=1)
        ys = np.where(band >= G["thr"])[0]; span = int(ys[-1] - ys[0] + 1) if ys.size else 0
    elif C["scale"]["feature"].startswith("plate width") or C["scale"]["feature"].startswith("plate height"):   # LAB-24: a height-fit plate is the plate too
        span = None   # LAB-22: the plate itself is the feature — set below from the content box (the whole plate spans cardWidths card widths)
    else:
        # the vortex's horizontal span: the widest bright body in the clip's top band
        G = C["guard"]; al = frames[sf].max(axis=2)
        m = np.zeros(al.shape, np.uint8); t = int(H * G["top_frac"]); m[:t] = (al[:t] >= G["thr"])
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
        nl, _, st, _ = cv2.connectedComponentsWithStats(m, 8)
        k2 = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); span = int(st[k2, cv2.CC_STAT_WIDTH])
    if span is not None and span <= 0: sys.exit("the scale feature measured 0 px on f%03d" % sf)

    # the crop box: the union of content (luma > 4) over the kept frames
    x0, y0, x1, y1 = W, H, 0, 0
    for i in kept:
        ys, xs = np.where(L[i] > 4)
        if not xs.size: continue   # NO-CUT ruling (2026-11-26): the premium clips open on a fully black f000 - an empty frame adds nothing to the box
        x0, y0, x1, y1 = min(x0, int(xs.min())), min(y0, int(ys.min())), max(x1, int(xs.max()) + 1), max(y1, int(ys.max()) + 1)
    bw, bh = x1 - x0, y1 - y0
    if span is None: span = bw
    edges = {e: sum(1 for i in kept if (sl(L[i], e) > 40).any()) for e in ("top", "bottom", "left", "right")}

    n_in, n_tail = C["fade_in"], C["fade_tail"]
    fades = {}
    for k2, i in enumerate(kept[:n_in]): fades[i] = round((k2 + 1) / float(n_in + 1), 4)
    for k2, i in enumerate(kept[-n_tail:] if n_tail else []): fades[i] = round(min(fades.get(i, 1.0), 1.0 - k2 / float(n_tail - 1)), 4)   # WAVE1-CLIPS-1 batch 2: a tail of 0 (a clip that ends at black, Tamasa) is NO tail — kept[-0:] would be the whole clip
    tail0 = kept[-n_tail] if n_tail else kept[-1] + 1   # no tail: no frame is inside it

    # THE CORE-BODY GUARD, per edge. A band may never reach the clip's core body; the frames where the body itself grows into a band are
    # NAMED and must lie inside the fade tail (the LAB-19 law). On this class the body reaches an edge on some frames, so naming is the answer.
    KC = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))
    def column_body(i, rows, thr):
        # the component nearest the centre column (>= 2000 px), after a 41 px close: the beam/cone → column → cap above, ground zero below
        m = np.zeros((H, W), np.uint8); m[rows[0]:rows[1]] = (L[i][rows[0]:rows[1]] >= thr)
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, KC); nl, _, st, _ = cv2.connectedComponentsWithStats(m, 8)
        ks = [k for k in range(1, nl) if st[k, cv2.CC_STAT_AREA] >= 2000]
        if not ks: return None
        k = min(ks, key=lambda k: abs(st[k, 0] + st[k, 2] / 2.0 - W / 2.0)); bx, by, bw2, bh2 = int(st[k, 0]), int(st[k, 1]), int(st[k, 2]), int(st[k, 3])
        return {"top": by, "bottom": H - (by + bh2), "left": bx, "right": W - (bx + bw2)}
    def core_margins(i):
        if C["guard"]["kind"] == "column":
            # LAB-22 (owner ruling 5): the core is the beam, the column, the cap and ground zero; the fire SKIRT is fringe and fades into the bands
            G = C["guard"]; parts = [p for p in (column_body(i, G["upper_rows"], G["upper_thr"]), column_body(i, G["ground_rows"], G["ground_thr"])) if p]
            if not parts: return {"top": H, "bottom": H, "left": W, "right": W}
            return {e: min(p[e] for p in parts) for e in ("top", "bottom", "left", "right")}
        al = frames[i].max(axis=2)
        if C["guard"]["kind"] == "ring":
            G = C["guard"]
            cb = np.hstack([al[:, max(0, CORE[0] - G["col_out"]):max(0, CORE[0] - G["col_in"])], al[:, CORE[0] + G["col_in"]:CORE[0] + G["col_out"]]]).max(axis=1)
            rb = np.vstack([al[max(0, CORE[1] - G["row_out"]):max(0, CORE[1] - G["row_in"]), :], al[CORE[1] + G["row_in"]:CORE[1] + G["row_out"], :]]).max(axis=0)
            ys = np.where(cb >= G["thr"])[0]; xs = np.where(rb >= G["thr"])[0]
            t, bo = (int(ys[0]), H - 1 - int(ys[-1])) if ys.size else (H, H)
            l, r = (int(xs[0]), W - 1 - int(xs[-1])) if xs.size else (W, W)
            return {"top": t, "bottom": bo, "left": l, "right": r}
        G = C["guard"]; m = np.zeros(al.shape, np.uint8); t2 = int(H * G["top_frac"]); m[:t2] = (al[:t2] >= G["thr"])
        if G.get("fringe_cols") and fringe: m[:, :fringe["cols"][0]] = 0; m[:, fringe["cols"][1]:] = 0   # LAB-24: the declared side spill is not core
        m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
        nl, _, st, _ = cv2.connectedComponentsWithStats(m, 8)
        if nl < 2: return {"top": H, "bottom": H, "left": W, "right": W}
        k3 = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        bx, by, bwid, bhgt = (int(st[k3, cv2.CC_STAT_LEFT]), int(st[k3, cv2.CC_STAT_TOP]), int(st[k3, cv2.CC_STAT_WIDTH]), int(st[k3, cv2.CC_STAT_HEIGHT]))
        return {"top": by, "bottom": H - (by + bhgt), "left": bx, "right": W - (bx + bwid)}
    if C.get("sticker_frames"):
        # LAB-25: THE STICKER PIN (the LAB-23 rejection test, recorded): a painted contour is a saturated-red rim much redder than the interior
        # it wraps (the rejected v1 read 9.4-22x). On the outer 6 px of the lit region vs the region inside it; natural fire reads < 1.5
        W709 = np.array([0.2126, 0.7152, 0.0722], np.float32); stk = {}
        for i in C["sticker_frames"]:
            x = frames[i].astype(np.float32); r_, g_, b_ = x[..., 0], x[..., 1], x[..., 2]; cont = (x.max(axis=2) > 40).astype(np.uint8); red = (r_ > 140) & (g_ < 0.5 * r_) & (b_ < 0.3 * r_)
            edge = cont - cv2.erode(cont, np.ones((13, 13), np.uint8)); onE = float(red[edge > 0].mean()) if edge.any() else 0.0; ins = float(red[(cont > 0) & (edge == 0)].mean()) if ((cont > 0) & (edge == 0)).any() else 0.0
            inner = cv2.erode(cont, np.ones((25, 25), np.uint8)) - cv2.erode(cont, np.ones((37, 37), np.uint8)); lum = x @ W709
            stk["f%03d" % i] = {"redOnOutline": round(onE, 3), "redInside": round(ins, 3), "outlineOverInside": round(onE / max(ins, 1e-6), 2), "darkInnerLine": round(float((lum[inner > 0] < 40).mean()) if inner.any() else 0.0, 3)}
        worst = max(v["outlineOverInside"] for v in stk.values())
        if worst > C["sticker_max"]: sys.exit("a sticker contour: outline/inside %.2f > %.2f - STOP" % (worst, C["sticker_max"]))
        extra["sticker"] = {"rule": "saturated red on the outer 6 px of the lit region over the red inside it; a painted contour (the rejected v1, LAB-23) reads 9.42-21.97, natural light < %.1f" % C["sticker_max"], "max": worst, "frames": stk}
    fringe = None
    if C.get("side_fringe") == "fixed":
        # LAB-25: width-fit 1.0 puts the plate's sides ON the half's side borders; the side feather is declared fringe there (the wall and the mist
        # continuing past the half) — scope: the outer feather columns only
        S = C["feather_left"]; fringe = {"cols": [S, W - S], "declaration": "LAB-22/5 splash-fringe precedent, scope: ONLY the outer %d source columns each side, which sit at the half's side borders under width-fit 1.0 (the wall and the mist running on past the half)" % S}
        extra["sideFringe"] = fringe
    if C.get("side_fringe") == "matrix":
        # LAB-24 (ruling A): the side feather must lie in the portrait overhang on EVERY viewport of the game's measured matrix (read-only)
        VPS = json.load(open(os.path.join(LAB, "..", "..", "src", "device_matrix.json")))["viewports"]; asp = W / float(H)
        over = [(1080.0 * (asp - v["half"]["w"] / float(v["half"]["h"])) / 2.0, "%dx%d" % (v["vw"], v["vh"])) for v in VPS if v["half"]["w"] / float(v["half"]["h"]) < asp]
        bound = min(over); S = int(bound[0])
        if C["feather_left"] > S or C["feather_right"] > S: sys.exit("the side feather (%d/%d px) exceeds the narrowest overhang %.2f px (%s) - it would feather inside the half" % (C["feather_left"], C["feather_right"], bound[0], bound[1]))
        fringe = {"cols": [S, W - S], "boundSrcPx": round(bound[0], 2), "boundViewport": bound[1], "overhangingViewports": len(over),
                  "declaration": "LAB-22/5 splash-fringe precedent, scope: ONLY the sideways spill beyond the half's width (source columns outside [%d, %d)); the serpent's body and head and the flood's central mass are never inside a feather zone" % (S, W - S)}
        extra["sideFringe"] = fringe
    marg = {i: core_margins(i) for i in kept}
    bands = {"top": C["feather_top"], "bottom": C["feather_bottom"], "left": C["feather_left"], "right": C["feather_right"]}
    guard = {}
    for e, px in bands.items():
        mins = min(marg[i][e] for i in kept); at = min(i for i in kept if marg[i][e] == mins)
        into = [i for i in kept if marg[i][e] < px]
        body_frames = [i for i in kept if i < tail0 and marg[i][e] < px]
        guard[e] = {"px": px, "cellPxAtScale": None, "coreMarginMin": mins, "coreMarginMinAt": at,
                    "bodyInBand": ["f%03d" % i for i in into], "bodyInBandOutsideTail": ["f%03d" % i for i in body_frames]}
        ruled = (C["guard"].get("ruled_into_band") or {}).get(e)
        if ruled: guard[e]["ruledIntoBand"] = ruled; guard[e]["bodyInBandOutsideTail"] = []; guard[e]["bodyInBandRuled"] = len(body_frames); continue   # PASHU-V2 (B4): the one recorded exemption
        if body_frames: sys.exit("the %s band (%d px) reaches the core body on f%s — OUTSIDE the fade tail (tail starts f%03d)" % (e, px, ", f".join("%03d" % i for i in body_frames), tail0))

    # one scale for every cell; E1 outranks the per-card cellPx (the Makardhwaja order) — step down to the pre-authorized fallback if needed
    def pack_at(cell_px):
        s2 = cell_px / float(max(bw, bh)); cw2, ch2 = round(bw * s2), round(bh * s2)
        per = max(1, (4096 - PAD) // (cw2 + PAD)); rows2 = (len(kept) + per - 1) // per
        return s2, cw2, ch2, per * cw2 + (per + 1) * PAD, rows2 * ch2 + (rows2 + 1) * PAD
    cell_px = C["cell_px"]; stepped = None; largest = None; E1_CAP = e1cap(C)   # FINAL ruling 5: the hi class has its own (ruled) cap
    if isinstance(cell_px, str) and cell_px.startswith("base*"): cell_px = int(round(base_cell(key) * float(cell_px[5:])))
    if C.get("rung") == "hi":   # FINAL ruling 5: x1.5 of the normal cell, stepped down only as far as the hi cap needs (Pavamana's 97 frames)
        want = cell_px
        while (lambda r: r[3] > 4096 or r[3] * r[4] * 4 > E1_CAP)(pack_at(cell_px)): cell_px -= 1
        if cell_px != want: largest = {"rule": "x1.5, stepped to the hi cap", "used": cell_px, "asked": want, "why": "FINAL ruling 5: 1.5x the normal cell, the largest under the large-screen cap"}
    if cell_px == "largest":
        # PASHU-V2 (owner ruling B2): the full aftermath outranks sharpness — the LARGEST cell (long side, px) whose pack stays under E1
        fits = [c for c in range(160, 513) if (lambda r: r[3] <= 4096 and r[3] * r[4] * 4 <= E1_CAP)(pack_at(c))]
        cell_px = max(fits); largest = {"rule": "largest", "used": cell_px, "why": "owner ruling B2: the largest cell whose pack decodes under the E1 cap (the next size up, %d, does not fit)" % (cell_px + 1)}
    s, cw, ch, AWp, AHp = pack_at(cell_px)
    if AWp * AHp * 4 > E1_CAP and C.get("cell_px_fallback"):
        stepped = {"from": cell_px, "to": C["cell_px_fallback"], "why": "the real pack exceeded E1; the invariant outranks the per-card number (pre-authorized, LAB-21/3)"}
        cell_px = C["cell_px_fallback"]; s, cw, ch, AWp, AHp = pack_at(cell_px)

    ramp_y = np.ones(H, np.float32); ramp_x = np.ones(W, np.float32)
    if bands["top"]: ramp_y[:bands["top"]] = np.linspace(0.0, 1.0, bands["top"], endpoint=False, dtype=np.float32)
    if bands["bottom"]: ramp_y[H - bands["bottom"]:] = np.minimum(ramp_y[H - bands["bottom"]:], np.linspace(1.0, 0.0, bands["bottom"], endpoint=True, dtype=np.float32))
    if bands["left"]: ramp_x[:bands["left"]] = np.linspace(0.0, 1.0, bands["left"], endpoint=False, dtype=np.float32)
    if bands["right"]: ramp_x[W - bands["right"]:] = np.minimum(ramp_x[W - bands["right"]:], np.linspace(1.0, 0.0, bands["right"], endpoint=True, dtype=np.float32))
    vig = ramp_y[:, None] * ramp_x[None, :]   # the vignette proper: both ramps, so a corner takes both
    cells = []
    for i in kept:
        f = frames[i].astype(np.float32) * vig[:, :, None] * fades.get(i, 1.0)
        crop = np.clip(np.round(f[y0:y1, x0:x1]), 0, 255).astype(np.uint8)
        cells.append((i, Image.fromarray(crop, "RGB").resize((cw, ch), Image.LANCZOS)))
    ROW = 4096; x, y, rowh, placed = PAD, PAD, 0, []
    for i, c in cells:
        if x + c.width + PAD > ROW: x, y, rowh = PAD, y + rowh + PAD, 0
        placed.append((i, c, x, y)); x += c.width + PAD; rowh = max(rowh, c.height)
    AW = max(p2[2] + p2[1].width for p2 in placed) + PAD; AH = max(p2[3] + p2[1].height for p2 in placed) + PAD
    if AW > 4096 or AH > 4096: sys.exit("atlas %dx%d exceeds 4096" % (AW, AH))
    if AW * AH * 4 > E1_CAP: sys.exit("atlas %dx%d decodes to %.2f MB, past the E1 cap %.2f MB" % (AW, AH, AW * AH * 4 / 1048576, E1_CAP / 1048576))
    atlas = Image.new("RGB", (AW, AH), (0, 0, 0))
    for i, c, cx, cy in placed: atlas.paste(c, (cx, cy))
    out = os.path.join(LAB, "effects", key); os.makedirs(out, exist_ok=True)
    atlas.save(os.path.join(out, "atlas.webp"), "WEBP", quality=90, method=6)
    for e in guard: guard[e]["cellPxAtScale"] = round(guard[e]["px"] * s, 1)

    # the anchor: the core point on a half's centre (LAB-21), or (LAB-22, ruling 4) the plate's TOP-CENTRE on the enemy half's top edge
    anchor = ({"x": round(cw / 2.0, 1), "y": round(ch / 2.0, 1)} if C["anchor_region"] == "centre"
              else {"x": round(cw / 2.0, 1), "y": 0.0} if C["anchor_region"] == "top-flush" else {"x": round(cw / 2.0, 1), "y": float(ch)} if C["anchor_region"] == "bottom-flush"
              else {"x": round(cw / 2.0, 1), "y": round(ch / 2.0, 1)} if C["anchor_region"] == "divider-flush"
              else {"x": round((CORE[0] - x0) * s, 1), "y": round((CORE[1] - y0) * s, 1)})   # LAB-24: BOTTOM-FLUSH - the plate's bottom-centre on its half's bottom edge
    if C.get("action"): anchor = {"x": round(cw * C["action"][0], 1), "y": round(ch * C["action"][1], 1)}   # WAVE1-CLIPS-1 rebuild (owner rulings 2026-11-25 20:49): the clip's MAIN ACTION (dome, lotus, medallion, strike), placed over its half's card row
    manifest = {
        "cardId": C["card_id"], "class": "effect-clip", "version": 1,
        "source": "Kling clip %s (sha256 %s\u2026, %d frames @ %d fps, %dx%d, black ground) \u2014 kept f%03d\u2013f%03d; packed by tools/make_effect_from_clip.py" % (os.path.basename(clip), sha[:12], N, round(fps), W, H, a, b),
        "atlas": "atlas.webp", "atlasSize": {"w": AW, "h": AH}, "channels": "rgb", "blend": "add", "alpha": "luminance",
        "fps": round(fps), "timing": "native", "cellPx": max(cw, ch), "cellSize": {"w": cw, "h": ch},
        "cells": [{"name": "f%03d" % i, "src": i, "x": cx, "y": cy, "w": c.width, "h": c.height} for i, c, cx, cy in placed],
        "impact": kept.index(impact) if impact is not None else None, "anchor": anchor, **({"moment": C["moment"]} if C.get("moment") else {}), **({"rung": "hi"} if C.get("rung") == "hi" else {}), **({"lift": C["lift"]} if C.get("lift") else {}),
        "scaleRule": {"feature": C["scale"]["feature"], "frame": sf, "spanSrc": span, "spanCell": round(span * s, 2), "cardWidths": C["scale"]["card_widths"],
                      "ruledDefaultCardWidths": C["scale"].get("ruled_default_card_widths"), "halfFraction": C["scale"].get("half_fraction"), "heightCap": C["scale"].get("height_cap"), **({"boardFit": True} if C["scale"].get("board_fit") else {}), **({"unit": "WIDTH FRACTION OF THE HALF (owner ruling LAB-25, package S): the plate's WIDTH is halfFraction x its half's WIDTH, never taller than heightCap x the half's HEIGHT (the fitted law). This is NOT a height fraction (the LAB-22 near-miss)"} if C["scale"].get("width_unit") else {}), **({"heightFraction": C["scale"]["height_fraction"], "unit": "HEIGHT FRACTION OF THE HALF (owner ruling A, LAB-24): the plate's HEIGHT is heightFraction x its half's HEIGHT and its width follows the clip's aspect. This is NOT a width fraction (halfFraction is absent on purpose - the LAB-22 near-miss)"} if C["scale"].get("height_fraction") else {}), "legibility": C["scale"].get("measured"),
                      "note": ("THE SCALE IS A FRACTION OF THE ENEMY HALF (owner ruling LAB-22/3): the plate is halfFraction x the half's width; cardWidths is derived commentary only — LAB-21's ring-based cw and a plate-based cw are not the same unit"
                               if C["scale"].get("half_fraction") else "2.4 card widths is the DEFAULT of the effects shelf, not a law (owner ruling LAB-21/3): the scale is per-clip measured legibility over the real board")},
        **({"role": C["role"]} if C.get("role") else {"contract": C["contract"]}),
        "audit": {"range": [a, b], "droppedHead": [0, a - 1] if a > 0 else None, "droppedTail": [b + 1, N - 1] if b < N - 1 else None,
                  "impactSrc": impact, "impact": imp_note, **extra, **({"provenance": {"parent": os.path.basename(clip), "md5": C["clip_md5"], "sha256": sha, "rule": "an effect clip has no identity master; its provenance parent is the md5-verified source clip itself, and every plate cut from it records the same parent"}} if C.get("clip_md5") else {}), "corePoint": list(CORE), "scale": round(s, 5), "box": [x0, y0, x1, y1],
                  "cellPx": {"used": cell_px, "asked": C["cell_px"], "steppedDown": stepped, **({"largest": largest} if largest else {})},
                  "decodedBytes": AW * AH * 4, "e1CapBytes": E1_CAP,
                  "ground": {"cornersMax": corners, "farMax": far,
                             "method": ("the frame-filling class leaves no region > 300 px from content, so farMax is structurally unavailable; the ground is stated on the bake metric instead" if far is None else
                                        "some kept frames leave regions > 300 px from content, so the Vajra-class reading IS available (farMax, the brightest pixel there) — stated beside the bake metric"),
                             "zeroShareMin": round(zero_min, 5), "pedestal1to4ShareMax": round(ped_max, 5), **({"outsideFlash": flash_ground} if flash_ground else {})},
                  "edges": dict(edges, of=len(kept)),
                  "fadeIn": [[i, fades[i]] for i in kept[:n_in]], "fadeTail": [[i, fades[i]] for i in (kept[-n_tail:] if n_tail else [])],
                  "vignette": guard, "guardKind": C["guard"]["kind"], "guardTailStart": tail0,
                  "anchorRule": ({"kind": "top-flush", "place": "enemy-half-top", "dependency": C.get("anchor_note", "the top band is 0 because the beam and the crown touch the top edge on every frame; the cut is hidden only because the plate's top sits flush with the enemy half's top edge (owner ruling LAB-22/4) — RE-RULE if the anchor or the scale changes")}
                                 if C["anchor_region"] == "top-flush" else {"kind": "bottom-flush", "place": C["anchor_place"], "dependency": "the bottom band is 0 because the ground ring touches the bottom edge on every frame; the cut is hidden only because the plate's bottom sits flush with its half's bottom edge (LAB-24) - RE-RULE if the anchor or the scale changes"}
                                 if C["anchor_region"] == "bottom-flush" else {"kind": "divider-flush", "place": C["anchor_place"], "dependency": "the plate's edge nearest the divider sits ON the divider (its bottom on the upper half, its top on the lower half); neither clip touches its top or bottom edge, so no cut hides there (LAB-25)"}
                                 if C["anchor_region"] == "divider-flush" else {"kind": "centre", "place": C["anchor_place"], "dependency": C.get("anchor_note", "the plate's CENTRE sits on the blessed Unit's card centre (LAB-26, the unit-anchored mode); the top and bottom feathers carry the faint edge haze, and the lit core never enters either band (measured)")}
                                 if C["anchor_region"] == "centre" else {"kind": "core-point", "place": "enemy-half"})},
    }
    with open(os.path.join(out, "manifest.json"), "w") as fh: json.dump(manifest, fh, indent=2); fh.write("\n")

    tw = 300; th = int(round(tw * ch / cw)); cols = 6; rows = (len(placed) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 20) + 28), (12, 12, 12)); d = ImageDraw.Draw(sheet)
    d.text((8, 8), "%s effect clip \u00b7 %d cells f%03d\u2013f%03d \u00b7 impact f%03d (cell %d) \u00b7 cell %dx%d \u00b7 atlas %dx%d \u00b7 %.2f MB decoded" % (C["label"], len(placed), a, b, impact if impact is not None else -1, kept.index(impact) if impact is not None else -1, cw, ch, AW, AH, AW * AH * 4 / 1048576), fill=(235, 210, 150))
    for k2, (i, c, _, _) in enumerate(placed):
        ox, oy = (k2 % cols) * tw, 28 + (k2 // cols) * (th + 20)
        t = c.resize((tw, th), Image.LANCZOS); sheet.paste(t, (ox, oy + 20)); td = ImageDraw.Draw(sheet)
        axx, ayy = ox + anchor["x"] * tw / cw, oy + 20 + anchor["y"] * th / ch; td.ellipse([axx - 3, ayy - 3, axx + 3, ayy + 3], outline=(80, 200, 255))
        td.text((ox + 4, oy + 4), "f%03d%s" % (i, "  \u2605 IMPACT" if i == impact else ""), fill=(255, 120, 120) if i == impact else (255, 220, 120))
    os.makedirs(os.path.join(LAB, "frames"), exist_ok=True); sheet.save(os.path.join(LAB, "frames", key + "_effect_sheet.jpg"), quality=88)

    print("clip %d frames @ %.0f fps \u00b7 %dx%d \u00b7 ground: corners max %d, far %s, exact-zero share min %.2f%%, pedestal(1-4) max %.2f%%" % (N, fps, W, H, corners, far, 100 * zero_min, 100 * ped_max))
    print("kept f%03d\u2013f%03d (%d cells) \u00b7 impact f%03d (cell %d, %s) \u00b7 core at %s \u00b7 %s on f%03d = %d px (%.2f cell px) at %.1f card widths" % (
        a, b, len(kept), impact if impact is not None else -1, kept.index(impact) if impact is not None else -1, imp_note["rule"], CORE, C["scale"]["feature"], sf, span, span * s, C["scale"]["card_widths"]))
    if extra: print("LAB-24 audit: dedup %s · strike onset %s" % (json.dumps(extra.get("dedup")), extra.get("strikeOnset", {}).get("frame")))
    print("box x %d\u2013%d y %d\u2013%d = %dx%d \u00b7 edges touched: %s of %d frames" % (x0, x1, y0, y1, bw, bh, ", ".join("%s %d" % (e, edges[e]) for e in ("top", "bottom", "left", "right")), len(kept)))
    for e in ("top", "bottom", "left", "right"):
        gg = guard[e]
        print("  %-6s band %3d px (%5.1f cell px) \u00b7 core margin min %4d on f%03d \u00b7 body in band: %s (all inside the tail from f%03d)" % (
            e, gg["px"], gg["cellPxAtScale"], gg["coreMarginMin"], gg["coreMarginMinAt"], gg["bodyInBand"] or "none", tail0))
    print("fade-in %s \u00b7 fade tail %s" % ([fades[i] for i in kept[:n_in]], [fades[i] for i in (kept[-n_tail:] if n_tail else [])]))
    if stepped: print("cellPx STEPPED DOWN %d \u2192 %d: %s" % (stepped["from"], stepped["to"], stepped["why"]))
    print("atlas %dx%d \u00b7 %.1f KB \u00b7 decoded %.2f MB of the E1 %.2f MB cap \u00b7 cells %dx%d (cellPx %d) \u00b7 anchor %s" % (
        AW, AH, os.path.getsize(os.path.join(out, "atlas.webp")) / 1024, AW * AH * 4 / 1048576, E1_CAP / 1048576, cw, ch, cell_px, anchor))

def main_theft(key):   # WAVE1-CLIPS-1 batch 3: the theft clip - the whole frame, the ruled input repairs, the lift, one cell size, the shelf atlas
    C = EFFECTS[key]; clip = os.path.join(LAB, "sources", C["clip"])
    if not os.path.exists(clip): sys.exit("the source clip is not at " + clip)
    sha = hashlib.sha256(open(clip, "rb").read()).hexdigest()
    if sha != C["clip_sha256"]: sys.exit("the source clip's sha256 is not the staged %s - STOP" % C["clip_sha256"])
    frames, fps = decode(clip); N = len(frames); H, W = frames[0].shape[:2]
    if N != C["frames"] or (W, H) != tuple(C["src_size"]) or round(fps) != 24: sys.exit("the source is %d frames %dx%d @ %.2f fps, not the staged clip" % (N, W, H, fps))
    ss = lambda t: (lambda u: u * u * (3 - 2 * u))(np.clip(t, 0.0, 1.0))
    xs, ys = np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32); E = C["edge_fades"]
    wx = ss(xs / E["left"]) if "left" in E else (ss((xs - E["cut_x"][0]) / E["cut_x"][1]) if "cut_x" in E else np.ones(W, np.float32))
    wy = ss((E["cut_y"][0] - ys) / E["cut_y"][1]) if "cut_y" in E else np.ones(H, np.float32)
    lut = np.array([round(255.0 * (i / 255.0) ** C["lift"]) for i in range(256)], np.uint8)
    n_in, n_tail = C["fade_in"], C["fade_tail"]; fades = {}
    for k in range(n_in): fades[k] = round((k + 1) / float(n_in + 1), 4)
    for k in range(n_tail): i = N - n_tail + k; fades[i] = round((N - 1 - i) / float(n_tail), 4)
    px = C["pad_x"]; FW = W + 2 * px; cw, ch = C["cell"]; s = cw / float(FW)
    if round(1080 * s) != ch: sys.exit("cell %dx%d is not the frame's aspect" % (cw, ch))
    cells = []; vx0, vx1 = C["vortex_cols"]; vor = np.zeros((H, W + 2 * C["pad_x"]), bool)
    for i in range(N):
        f = frames[i].astype(np.float32) * wy[:, None, None] * wx[None, :, None] * fades.get(i, 1.0)
        if px: f = np.pad(f, ((0, 0), (px, px), (0, 0)))
        f = lut[np.clip(f + 0.5, 0, 255).astype(np.uint8)]
        v = f.astype(np.int16)   # the vortex is measured on the frame exactly as packed (repaired, faded, padded, lifted), columns counted in the packed frame
        cy_ = (v[..., 1] > v[..., 0] * 1.3) & (v[..., 1] > v[..., 2] * 0.8) & (v.mean(axis=2) > 60); cy_[:, :vx0] = False; cy_[:, vx1:] = False; vor |= cy_
        cells.append((i, Image.fromarray(f, "RGB").resize((cw, ch), Image.LANCZOS)))
    vr = np.where(vor.sum(axis=1) >= 6)[0]; vc = np.where(vor.sum(axis=0) >= 6)[0]
    VB = (int(vc.min()), int(vr.min()), int(vc.max()), int(vr.max()))   # source px: the vortex's lit extent over every frame (cyan, luminance > 60, rows/columns with >= 6 such pixels)
    if (VB[3] if C["mid_edge"] == "bottom" else VB[1]) != C["mid_row"]: sys.exit("the vortex's measured %s row %d is not the ruled middle row %d - STOP" % (C["mid_edge"], VB[3] if C["mid_edge"] == "bottom" else VB[1], C["mid_row"]))
    x, y, rowh, placed = PAD, PAD, 0, []
    for i, c in cells:
        if x + c.width + PAD > 4096: x, y, rowh = PAD, y + rowh + PAD, 0
        placed.append((i, c, x, y)); x += c.width + PAD; rowh = max(rowh, c.height)
    AW = max(p[2] + p[1].width for p in placed) + PAD; AH = max(p[3] + p[1].height for p in placed) + PAD; CAP = e1cap(C)
    if AW > 4096 or AH > 4096: sys.exit("atlas %dx%d exceeds 4096" % (AW, AH))
    if AW * AH * 4 > CAP: sys.exit("atlas %dx%d decodes to %.2f MB, past the E1 cap" % (AW, AH, AW * AH * 4 / 1048576))
    atlas = Image.new("RGB", (AW, AH), (0, 0, 0))
    for i, c, cx, cy in placed: atlas.paste(c, (cx, cy))
    out = os.path.join(LAB, "effects", key); os.makedirs(out, exist_ok=True)
    atlas.save(os.path.join(out, "atlas.webp"), "WEBP", quality=90, method=6)
    ax, ay = (C["aim"][0] + px) * s, C["aim"][1] * s
    manifest = {
        "cardId": C["card_id"], "class": "effect-clip", "version": 1,
        "source": "Kling clip %s (sha256 %s\u2026, %d frames @ %d fps, %dx%d, black ground) \u2014 kept f000\u2013f%03d, the whole clip; packed by tools/make_effect_from_clip.py" % (os.path.basename(clip), sha[:12], N, round(fps), W, H, N - 1),
        "atlas": "atlas.webp", "atlasSize": {"w": AW, "h": AH}, "channels": "rgb", "blend": "add", "alpha": "luminance",
        "fps": round(fps), "timing": "native", "cellPx": max(cw, ch), "cellSize": {"w": cw, "h": ch},
        "cells": [{"name": "f%03d" % i, "src": i, "x": cx, "y": cy, "w": c.width, "h": c.height} for i, c, cx, cy in placed],
        "impact": C["impact"], "anchor": {"x": round(ax, 1), "y": round(ay, 1)},
        **({"rung": "hi"} if C.get("rung") == "hi" else {}), "lift": C["lift"],
        "theft": {"aim": {"x": round(ax, 1), "y": round(ay, 1)}, "midRow": round((C["mid_row"] + (1 if C["mid_edge"] == "bottom" else 0)) * s, 2),   # the line sits on the vortex's EDGE: below its lowest lit row (bottom seat), on its highest (top seat) "aimWhy": C["aim_why"], "midWhy": C["mid_why"],
                  "vortexBox": {"x0": round(VB[0] * s, 2), "y0": round(VB[1] * s, 2), "x1": round((VB[2] + 1) * s, 2), "y1": round((VB[3] + 1) * s, 2), "src": list(VB), "cols": list(C["vortex_cols"]),
                                "rule": "the vortex's lit extent over every frame (cyan, luminance > 60 after the lift, rows/columns with >= 6 such pixels, inside its columns of the packed frame), cell px; the losing half must hold it"},
                  "rule": "WAVE1-CLIPS-1 batch 3 (owner rulings, 21 Dec 2026): ONE CLIP PER SEAT, both upright. The plate is drawn at fit (the whole picture inside the board). On a wide board the aim point (the pod / card frame) sits on the landing slot - the end of the caster's row - slid only as far as keeps the picture whole; on a phone the clip row midRow sits on the board's middle line (the vortex wholly in the losing half) and the aim point goes as near the landing slot as keeps the picture whole. It crosses both halves (this card's exception to the one-half rule)."},
        "scaleRule": {"feature": "the whole frame, fitted to the board (fit)", "spanSrc": FW, "spanCell": float(cw), "cardWidths": 5.17,
                      "note": "the theft plate is sized by the BOARD (fit), never by a card or a half; cardWidths is derived commentary only"},
        "contract": C["contract"],
        "audit": {"range": [0, N - 1], "droppedHead": None, "droppedTail": None, "impactSrc": C["impact"], "impact": {"rule": "ruled", "why": C["impact_why"]},
                  "sourceSha256": sha, "box": [0, 0, W, H], "padX": px, "scale": round(s, 5), "edgeFades": {k: list(v) if isinstance(v, tuple) else v for k, v in E.items()},
                  "fadeIn": [[i, fades[i]] for i in range(n_in)], "fadeTail": [[i, fades[i]] for i in range(N - n_tail, N)],
                  "decodedBytes": AW * AH * 4, "capBytes": CAP},
    }
    with open(os.path.join(out, "manifest.json"), "w") as fh: json.dump(manifest, fh, indent=2); fh.write("\n")
    print("%s: %d cells %dx%d · impact f%03d · atlas %dx%d · %.1f KB · decoded %.2f MB of %.2f MB · aim %s · midRow %.1f" % (
        key, N, cw, ch, C["impact"], AW, AH, os.path.getsize(os.path.join(out, "atlas.webp")) / 1024, AW * AH * 4 / 1048576, CAP / 1048576, manifest["anchor"], manifest["theft"]["midRow"]))

if __name__ == "__main__":
    k = sys.argv[1] if len(sys.argv) > 1 else "vajra"
    kind = EFFECTS.get(k, {}).get("kind")
    main_chain2(k) if kind == "chain2" else main_chain(k) if kind == "chain" else main_chain_clip(k) if kind == "chain-clip" else main_vignette(k) if kind == "vignette-clip" else main_theft(k) if kind == "theft-clip" else main(k)
