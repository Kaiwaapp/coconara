// Cloudflare Pages: node build-pages.mjs | output: dist | production branch: main
import {mkdirSync,copyFileSync,writeFileSync,readdirSync} from 'node:fs';
const endpoint=(process.env.SHEET_ENDPOINT||'').trim();
if(!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint))
  throw Error('Set SHEET_ENDPOINT to the deployed Google Apps Script /exec URL.');
if (readdirSync('.').includes('dist')) throw Error('Use a clean checkout without a dist directory.');
mkdirSync('dist/media',{recursive:true});
for(const file of ['index.html','shop.js','details.js','restaurant.js'])
  copyFileSync(file,'dist/'+file);
for(const file of readdirSync('media'))
  if(file.endsWith('.webp'))copyFileSync('media/'+file,'dist/media/'+file);
writeFileSync('dist/settings.js','window.sheetEndpoint = '+JSON.stringify(endpoint)+';\n');
writeFileSync('dist/_headers','/*\n  X-Robots-Tag: noindex\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
