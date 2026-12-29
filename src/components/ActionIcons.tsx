import { Phone, MessageSquare, UserPlus } from 'lucide-react';
import { ActionType } from '../types/directbar';

interface ActionGlyphProps {
  action: ActionType;
  size?: number;
  className?: string;
}

export function WhatsAppSvg({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm5.42 13.89c-.23.65-1.35 1.25-1.87 1.33-.49.07-1.11.1-1.79-.12-.41-.13-.94-.3-1.62-.59-2.85-1.23-4.71-4.11-4.85-4.3-.14-.19-1.15-1.53-1.15-2.92s.73-2.07.99-2.35c.26-.28.56-.35.75-.35h.54c.17 0 .4-.06.63.48.23.56.79 1.93.86 2.07.07.14.12.3.02.49-.09.19-.14.3-.28.47-.14.16-.29.36-.42.49-.14.14-.28.29-.12.56.16.28.73 1.2 1.56 1.94 1.07.96 1.98 1.25 2.26 1.39.28.14.44.12.61-.07.16-.19.7-.82.89-1.1.19-.28.37-.23.63-.14.26.09 1.63.77 1.91.91.28.14.47.21.54.33.07.12.07.68-.16 1.33Z"
      />
    </svg>
  );
}

export function WhatsAppBusinessSvg({ size = 22, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm1.26 14.2H9.2V7.8h3.7c1.6 0 2.7.85 2.7 2.2 0 .88-.45 1.5-1.12 1.82.88.28 1.45.96 1.45 1.98 0 1.52-1.08 2.4-2.63 2.4ZM11.1 9.3v1.8h1.55c.64 0 1.04-.34 1.04-.9s-.4-.9-1.04-.9H11.1Zm0 3.2v2.15h1.85c.72 0 1.15-.38 1.15-1.08 0-.69-.45-1.07-1.18-1.07H11.1Z"
      />
    </svg>
  );
}

export function ActionGlyph({ action, size = 20, className = '' }: ActionGlyphProps) {
  switch (action) {
    case 'call':
      return <Phone size={size} strokeWidth={2} className={className} aria-hidden="true" />;
    case 'contact':
      return <UserPlus size={size} strokeWidth={2} className={className} aria-hidden="true" />;
    case 'sms':
      return <MessageSquare size={size} strokeWidth={2} className={className} aria-hidden="true" />;
    case 'whatsapp':
      return <WhatsAppSvg size={size} className={className} />;
    case 'whatsapp_business':
      return <WhatsAppBusinessSvg size={size} className={className} />;
  }
}
