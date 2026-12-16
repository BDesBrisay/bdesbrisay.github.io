# Keep landing scenery visible while full panoramas load

_2026-12-16 00:13 UTC on `starship/atlas-navigation`_

A cold Pages visit showed the procedural horizon throughout a complete tower climb. Each biome now has a 640 px preview in starship.html. Only visited regions decode, and a full texture supersedes the preview as it arrives. The blocked-alpine regression failed on 3873443 and all seven flows passed here, along with the 19 preview tests. Inspected all four biomes with external textures blocked. Regenerate previews from starship/worlds/*.webp using cwebp -resize 640 0 -q 65 when the original panoramas change.
