import React from 'react';

/**
 * Blender-side asset loader contract: normalization, bounds and ground snap live in
 * scripts/blender/render_episode.py because Blender is the selected production engine.
 * The UI layer intentionally doesn't pretend to load absent external GLB files.
 */
export const AssetLoader: React.FC<{assetId: string; fallbackLabel: string}> = ({assetId, fallbackLabel}) => <span data-asset-id={assetId} data-status="FALLBACK_PROCEDURAL">{fallbackLabel}</span>;
