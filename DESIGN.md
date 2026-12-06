# Manuel, design system v2
Concept: a system that learns to see. Each chapter is a panel that slides over the previous one; the detection frame is the shared motif.
Not based on UXKIN references. The HERE chapter takes its cue from HERE's published brand guidelines (aqua and gray, tints and accents, data-driven, "positive and in motion") without using its logo or claiming affiliation.

## Color
--bg #0A0D0C, --panel #121816, --line #26302C, --ink #EDF3EF, --dim #93A39B
--lime #C6F94A (main accent), --stop #FF6B5E (denied only)
--aqua #48DAD0 (HERE chapter only), --sand #E9E4DA / --soil #1B1A16 (gallery), #EEF1EA (evaluation, light)

## Type
Display Bricolage Grotesque 700/800; body Instrument Sans 400/600; system mono for machine output.

## Motion
All animation is a pure function of scroll position, so it plays the same in both directions.
Panels: next chapter rises over the previous one, which scales back and darkens (perspective 1400px).
Reduced motion or very short screens: chapters become a normal flowing page. No WebGL: narration remains, 3D is skipped.
