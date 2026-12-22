// Lets Node load the source: finds .ts files without an extension like the bundler does, and replaces Decky with a stub
import { registerHooks } from 'node:module';

const DECKY_STUB = `data:text/javascript,
export const fetchNoCors = (...args) => globalThis.decky.fetchNoCors(...args);
export const findModuleChild = (...args) => globalThis.decky.findModuleChild(...args);
export const Router = { get WindowStore() { return globalThis.decky.WindowStore; } };`;

registerHooks({
  resolve: (specifier, context, nextResolve) => {
    if (specifier.startsWith('@decky/')) return { url: DECKY_STUB, shortCircuit: true };
    return nextResolve(/^\.\.?\/(.*\/)?[^./]+$/.test(specifier) ? `${specifier}.ts` : specifier, context);
  }
});
