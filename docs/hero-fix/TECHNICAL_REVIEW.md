<!-- Gopura · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ -->
# Confirmed WebGL hero defects

An independent read-only source review confirms four separate causes: dark panel tokens used as physically lit stone produce near-black faces; centered arch geometries atY0.32 penetrate the floor and have mismatched base anchors; most packet instances sit inside/behind opaque lower tiers; useMemo(readScenePalette,[]) never follows the active App .light class. ThemeContext is not the active theme implementation: App uses gopura-theme storage and .light. Repair the scene, not the unrelated dead context. Original3D bundle/performance and full-release gates remain unaccepted.

Native review additionally found the contact-shadow plane at worldY0 while the actual floor is MODEL_BASE_Y+FLOOR_OFFSET_Y. The final repair aligns it just above the floor, keeps the floor fixed during pointer tilt, and uses a background-matched unlit ground so the large black rectangular patch disappears. The shadow color also follows the theme.
