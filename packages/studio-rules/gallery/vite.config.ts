// The gallery's own Vite server: for a person who wants to look, for the browser tests and for pictures.
import { fileURLToPath } from 'node:url';
import { createLogger, defineConfig } from 'vite';

// The vendored library ships source maps without its sources; one line for each of its files would hide the address.
const logger = createLogger();
const { warnOnce } = logger;
logger.warnOnce = (message, options) => {
  if (!message.includes('points to missing source files')) warnOnce(message, options);
};

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  customLogger: logger,
  server: { host: '127.0.0.1' },
  // Every dependency is an ES module already. Without pre-bundling a page never loads again in the middle of a test, and
  // test files that run at the same time share no cache.
  optimizeDeps: { noDiscovery: true, include: [] },
});
