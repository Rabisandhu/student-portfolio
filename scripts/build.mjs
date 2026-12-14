/**
 * Build step for the University Clubs Portal.
 *
 * The site is plain HTML, but the pipeline still needs a build stage so that
 * the deployed output is a clean, self-contained folder instead of the whole
 * repository (which also holds tests, workflows and node_modules).
 *
 * It copies:
 *   src/    -> public/src/
 *   styles/ -> public/styles/
 *
 * The folder layout is preserved on purpose: every page links its stylesheet
 * as "../styles/style.css", so moving the pages would break those paths.
 */

import { cp, rm, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const OUT = 'public';

async function build() {
  console.log('Cleaning previous build...');
  if (existsSync(OUT)) {
    await rm(OUT, { recursive: true, force: true });
  }
  await mkdir(OUT, { recursive: true });

  console.log('Copying pages...');
  await cp('src', `${OUT}/src`, { recursive: true });

  console.log('Copying stylesheets...');
  await cp('styles', `${OUT}/styles`, { recursive: true });

  console.log(`Build complete -> ${OUT}/`);
}

build().catch((err) => {
  console.error('Build failed:', err);
  process.exit(1);
});
