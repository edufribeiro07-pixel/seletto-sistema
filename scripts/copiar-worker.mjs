// copia o worker do pdf.js para /public, para o leitor do Koter funcionar no navegador
import fs from 'fs';
fs.copyFileSync('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', 'public/pdf.worker.min.mjs');
