/**
 * ESM Loader Hooks — resolves `@/` alias and patches `import.meta.env` for Node test runner.
 * Registered by test-loader.mjs via module.register()
 *
 * Strategy: for TS files using import.meta.env, read source directly, patch env references,
 * strip TypeScript syntax using Node's built-in stripTypeScriptTypes, return as 'module'.
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve as resolvePath, extname } from 'node:path';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

const ENV_SHIM = `
const __vite_env__ = {
  VITE_API_BASE_URL: 'https://legalfirm.pythonanywhere.com',
  VITE_COOKIE_MAX_AGE_SECONDS: '3600',
  MODE: 'test',
  DEV: false,
  PROD: false,
  SSR: false,
};
`;

export function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const relativePath = specifier.slice(2);
    let absolutePath = resolvePath(projectRoot, 'src', relativePath);
    if (!extname(absolutePath)) {
      absolutePath = `${absolutePath}.ts`;
    }
    return nextResolve(pathToFileURL(absolutePath).href, context);
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith('?url')) {
    return {
      format: 'module',
      shortCircuit: true,
      source: `export default ${JSON.stringify(url.slice(0, -4))};`,
    };
  }

  if (url.endsWith('.ts')) {
    const filePath = fileURLToPath(url);
    let source;
    try {
      source = readFileSync(filePath, 'utf8');
    } catch {
      return nextLoad(url, context);
    }

    if (source.includes('import.meta.env')) {
      // Patch env references, then strip TS types using Node's built-in
      const patched = source.replaceAll('import.meta.env', '__vite_env__');
      const stripped = stripTypeScriptTypes(patched);
      const withShim = ENV_SHIM + stripped;
      return {
        format: 'module',
        shortCircuit: true,
        source: withShim,
      };
    }
  }

  return nextLoad(url, context);
}
