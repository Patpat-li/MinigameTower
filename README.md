# Void Defense — Dark Fantasy Tower Defense

A React, TypeScript, Three.js, and React Three Fiber tower-defense game set in a procedural night-time castle diorama. No external model, animation, particle, or shader assets are required.

## Run locally

Requires Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Build

```bash
npm run build
npm run preview
```

## Controls

- Choose a defense in the left panel, then click one of the glowing build nodes beside the winding cobblestone path.
- Click a placed tower to select it; use the right panel to change target priority, upgrade, or sell it.
- Start the next wave early for a soul reward, reinforce the palisades, or trigger the castle gate volley from the left panel.
- Use Pause / Resume in the top-right. Drag and scroll to pan and zoom the isometric camera.

## Gameplay and implementation

- The Catmull-Rom S-bend route is sampled through an arc-length lookup table so enemies move at a consistent world-space speed.
- The fixed-step simulation manages waves, castle health, souls, enemy archetypes, target selection, tower combat, status effects, and active defenses. Entity storage is pooled and the React UI receives throttled render snapshots.
- Buildable towers are the Blue Arcane Crystal, Heavy Brass Cannon, Purple Energy Spire, Golden Winged Bastion, and Red-and-Wood Ballista. Each has three upgrade levels, distinct combat behavior, and First / Strongest / Closest target priorities.
- Shambler, runner, armored, necromancer, and multi-stage boss enemies use procedural movement and hit/defeat feedback. Towers, projectiles, torches, waterfall, mist, embers, and impact effects animate with frame delta time.
- Geometry and materials are shared or instanced where practical; visual-effect pools and projectile visuals are bounded, with no dynamic point lights attached to individual projectiles.
