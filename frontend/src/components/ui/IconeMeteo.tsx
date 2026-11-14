import { CloudRain, Waves } from 'lucide-react';

interface Props {
  type: 'pluie' | 'maree';
  size?: number;
}

export function IconeMeteo({ type, size = 16 }: Props) {
  if (type === 'pluie') {
    return <CloudRain size={size} color="var(--accent-blue)" />;
  }
  return <Waves size={size} color="var(--accent-blue)" />;
}
