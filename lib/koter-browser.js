// Abre o PDF do Koter no navegador e passa para o leitor
import { parseKoter } from './koter.mjs';
export async function lerPdfKoter(file) {
  const pdfjs = await import('pdfjs-dist/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), verbosity: 0 }).promise;
  return parseKoter(doc);
}
