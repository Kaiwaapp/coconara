// Cloudflare Pages: node build-pages.mjs | output: dist | production branch: main
import {mkdirSync,copyFileSync,writeFileSync,readdirSync} from 'node:fs';
const endpoint=(process.env.SHEET_ENDPOINT||'').trim();
import {readFileSync} from 'node:fs';
import csv from './csv.js';
const snapshot=await csv.getCSV(endpoint);
csv.parseStore(snapshot);
if (readdirSync('.').includes('dist')) throw Error('Use a clean checkout without a dist directory.');
mkdirSync('dist/media',{recursive:true});
for(const file of ['index.html','shop.js','details.js','restaurant.js'])
  copyFileSync(file,'dist/'+file);
for(const file of readdirSync('media'))
  if(file.endsWith('.webp'))copyFileSync('media/'+file,'dist/media/'+file);
writeFileSync('dist/settings.js',readFileSync('csv.js','utf8')+'\nwindow.sheetEndpoint='+JSON.stringify(endpoint)+';window.initialCSV='+JSON.stringify(snapshot)+';');
writeFileSync('dist/_headers','/*\n  X-Robots-Tag: noindex\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n');
