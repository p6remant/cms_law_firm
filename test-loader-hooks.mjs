/**
 * ESM Loader Hooks — resolves `@/` alias and patches `import.meta.env` for Node test runner.
 * Registered by test-loader.mjs via module.register()
 *
 * Strategy: for TS files using import.meta.env, read source directly, patch env references,
 * strip TypeScript syntax using Node's built-in stripTypeScriptTypes, return as 'module'.
 */
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve as resolvePath, extname, join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import ts from 'typescript';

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
    const basePath = resolvePath(projectRoot, 'src', relativePath);
    let absolutePath = basePath;
    if (!extname(basePath)) {
      const candidates = [
        `${basePath}.ts`,
        `${basePath}.tsx`,
        // Mirror the bundler: a bare folder import resolves to its index file.
        join(basePath, 'index.ts'),
        join(basePath, 'index.tsx'),
      ];
      absolutePath = candidates.find((candidate) => existsSync(candidate)) ?? candidates[0];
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

  if (url.endsWith('.ts') || url.endsWith('.tsx')) {
    const filePath = fileURLToPath(url);
    let source;
    try {
      source = readFileSync(filePath, 'utf8');
    } catch {
      return nextLoad(url, context);
    }

    if (url.endsWith('.tsx')) {
      const patched = source.replaceAll('import.meta.env', '__vite_env__');
      const transpiled = ts.transpileModule(patched, {
        compilerOptions: {
          jsx: ts.JsxEmit.ReactJSX,
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
        },
      });
      return {
        format: 'module',
        shortCircuit: true,
        source: `${source.includes('import.meta.env') ? ENV_SHIM : ''}${transpiled.outputText}`,
      };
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
