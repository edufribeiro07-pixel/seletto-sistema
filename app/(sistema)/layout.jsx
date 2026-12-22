import Moldura from '@/components/Moldura';
// Menu, login e nível de acesso ficam aqui e não recarregam quando se troca de tela
export default function Layout({ children }) { return <Moldura>{children}</Moldura>; }
