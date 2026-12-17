import { norm } from './format.js';
// Logos das operadoras (public/operadoras). Para incluir uma nova, salve o PNG lá e acrescente aqui.
const LOGOS = [['amil', 'amil'], ['bradesco', 'bradesco'], ['sulamerica', 'sulamerica'], ['sul america', 'sulamerica'], ['unimed', 'unimed'], ['hapvida', 'hapvida'], ['proasa', 'proasa']];
export function logoDe(operadora) {
  const n = norm(operadora);
  const l = LOGOS.find(([k]) => n.includes(k));
  return l ? `/operadoras/${l[1]}.png` : null;
}
