# SUBAGENT_BRIEF — worker instructions for OpenCode CLI

This file is the contract passed to `npx opencode run ... --auto`. It is kept in
the repository so the delegation is reproducible and auditable.

## Inputs the worker MUST read before writing code
1. `.agents/skills/remotion/3d.md`
2. `.agents/skills/remotion/flickering.md`
3. `.agents/skills/motion-craft/SKILL.md`
4. `STORYBOARD.json`
5. `src/theme/horrorTheme.ts`
6. `HORROR_ANALYSIS_REPORT.md`

## Task
Create `src/components/3d/HorrorStage3D.tsx` exporting a single default component
`HorrorStage3D` that receives `{ activeScene: number; frame: number }` and renders
ALL scenes inside ONE `<group>` per scene, toggled with `visible={activeScene === i}`.

## Hard constraints (a violation is a failed task)
- NO `useFrame()` from `@react-three/fiber` — animation only from `useCurrentFrame()`/props.
- NO `Math.random()`, `Date.now()`, `performance.now()` — fully deterministic.
- NO primitive human characters (no capsule/box "people").
- `fogExp2` must be present with density from the theme.
- High-contrast horror lighting: warm spotlight cone, cold directional rim, deterministic flickering point light.
- Detailed symbolic objects: doors with frame+panels+handle, cracked walls, floor boards, wall clock, chalk marks.
- The "peeking eye" is a `CanvasTexture` drawn at build time (no external assets) on a transparent plane.
- Camera is controlled by the parent via `useThree((s) => s.camera)` in `useLayoutEffect`; the stage must NOT move the camera.
- Camera-to-lookAt distance >= 4.2 units; nothing may sit closer than 1.2 units to the camera.
- TypeScript strict, no `any`, no unused imports.

## Output
Only the file `src/components/3d/HorrorStage3D.tsx`. Do not touch other files.
