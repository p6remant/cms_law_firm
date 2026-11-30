/**
 * Node.js ESM loader that resolves the `@/` path alias used in this project.
 * Maps `@/*` → `<projectRoot>/src/*`
 *
 * Compatible with Node 26 (uses module.register hook API).
 * Usage: node --import ./test-loader.mjs --test <files>
 */
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';

register('./test-loader-hooks.mjs', pathToFileURL('./'));
