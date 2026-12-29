# Dark mode: findings and limits

## Not fixed (not caused by theming)
- Projects, at 768px and below: the search and filter bar overlaps the "New Project" button.

## Limits
- Colours people choose (project stages, branding, mood boards) are stored data and stay as chosen. Stage text is lightened in dark.
- The logo has no supplied dark version, so it sits on a white tile.
- Vendor map tiles are darkened with a CSS filter, not a dark map style. The attribution box stays light.
- Public website and admin pages stay light.

## Not checked on screen
- Lead detail tabs, costing margins, BOQ detail and Excel import, invoice and proposal editors, template detail, onboarding steps and most pop-ups were converted by the same rules but not captured one by one.
- Safari, Firefox and real phones.
