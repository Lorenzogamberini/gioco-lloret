import { useEffect, useState, type ComponentProps } from 'react';

/** Quanto resta sordo un pulsante appena comparso: il secondo colpo di un doppio tocco non deve premerlo. */
const ATTESA = 280;

/** Pulsante che compare dove un attimo prima ce n'era un altro. */
export function Cauto({ disabled, className = '', ...resto }: ComponentProps<'button'>) {
  const [pronto, setPronto] = useState(false);
  useEffect(() => { const t = setTimeout(() => setPronto(true), ATTESA); return () => clearTimeout(t); }, []);
  return <button {...resto} disabled={disabled || !pronto} className={`${className}${!disabled && !pronto ? ' attesa' : ''}`} />;
}
