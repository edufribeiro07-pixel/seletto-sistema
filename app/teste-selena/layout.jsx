import { notFound } from 'next/navigation';
export const dynamic = 'force-dynamic';
export default function Layout({ children }) {
  if (process.env.VERCEL_ENV === 'production') notFound();
  return children;
}
