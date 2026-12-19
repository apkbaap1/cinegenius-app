import fs from 'fs';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

// Reads movekit/catalog.json when Vite runs (dev or build) and exposes only the
// fields the exercise picker shows as `virtual:movekit-clips`. The catalog itself
// (every licensed file, sizes and hashes) never reaches the browser.
// The catalog is written by `MOVEKIT_ASSETS_DIR=public/movekit node movekit/import.mjs`;
// without it the picker shows an empty state.
function movekitClips(): Plugin {
  const virtualId = 'virtual:movekit-clips';
  const resolvedId = '\0' + virtualId;
  const catalogPath = path.resolve(__dirname, 'movekit/catalog.json');
  // With MOVEKIT_ASSETS_DIR=public/movekit, a path reads "../public/movekit/<file>": the URL is /movekit/<file>.
  const url = (relative: string) => `/movekit/${relative.split('/').pop()}`;

  return {
    name: 'movekit-clips',
    resolveId(id) {
      if (id === virtualId) return resolvedId;
    },
    load(id) {
      if (id !== resolvedId) return;
      this.addWatchFile(catalogPath);
      let exercises: any[] = [];
      if (fs.existsSync(catalogPath)) {
        const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
        exercises = Array.isArray(catalog.exercises) ? catalog.exercises : [];
      }
      const clips = exercises
        .filter((e) => e?.files?.video?.path)
        .map((e) => ({
          id: String(e.id),
          name: String(e.name),
          aliases: e.aliases ?? [],
          primaryMuscles: e.primaryMuscles ?? [],
          secondaryMuscles: e.secondaryMuscles ?? [],
          equipment: e.equipment ?? [],
          movementPattern: e.movementPattern ?? [],
          difficulty: e.difficulty ?? null,
          description: e.description ?? '',
          instructions: e.instructions ?? [],
          commonMistakes: e.commonMistakes ?? [],
          video: url(e.files.video.path),
          poster: e.files.poster?.path ? url(e.files.poster.path) : null,
        }));
      return `export const clips = ${JSON.stringify(clips)};`;
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    return {
      plugins: [movekitClips()],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
