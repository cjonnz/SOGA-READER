import React from 'react';
import {
  BookOpen,
  CheckCircle2,
  MessageSquare,
  Star,
  FolderPlus,
  Heart,
  Award,
  Crown,
  Trophy,
  Library,
  Boxes,
  PenTool,
  Users,
  Compass,
  Globe2,
  Moon,
  Calendar,
  ShieldCheck,
  Clock,
  Medal,
  Gem,
  Sun,
  Shield
} from 'lucide-react';

interface BadgeIconRendererProps {
  iconName: string;
  className?: string;
  size?: number;
}

export const BadgeIconRenderer: React.FC<BadgeIconRendererProps> = ({
  iconName,
  className = '',
  size = 24
}) => {
  const normalized = (iconName || '').trim();

  switch (normalized) {
    case 'BookOpen':
      return <BookOpen size={size} className={className} />;
    case 'CheckCircle2':
      return <CheckCircle2 size={size} className={className} />;
    case 'MessageSquare':
      return <MessageSquare size={size} className={className} />;
    case 'Star':
      return <Star size={size} className={className} />;
    case 'FolderPlus':
      return <FolderPlus size={size} className={className} />;
    case 'Heart':
      return <Heart size={size} className={className} />;
    case 'Award':
      return <Award size={size} className={className} />;
    case 'Crown':
      return <Crown size={size} className={className} />;
    case 'Trophy':
      return <Trophy size={size} className={className} />;
    case 'Clock':
      return <Clock size={size} className={className} />;
    case 'Library':
      return <Library size={size} className={className} />;
    case 'Boxes':
      return <Boxes size={size} className={className} />;
    case 'PenTool':
      return <PenTool size={size} className={className} />;
    case 'Users':
      return <Users size={size} className={className} />;
    case 'Compass':
      return <Compass size={size} className={className} />;
    case 'Globe2':
      return <Globe2 size={size} className={className} />;
    case 'Moon':
      return <Moon size={size} className={className} />;
    case 'Calendar':
      return <Calendar size={size} className={className} />;
    case 'ShieldCheck':
      return <ShieldCheck size={size} className={className} />;
    case 'Medal':
      return <Medal size={size} className={className} />;
    case 'Gem':
      return <Gem size={size} className={className} />;
    case 'Sun':
      return <Sun size={size} className={className} />;
    case 'Shield':
      return <Shield size={size} className={className} />;
    default:
      // If it's an emoji or unmapped string
      if (normalized.length <= 2) {
        return <span className={className} style={{ fontSize: size }}>{normalized}</span>;
      }
      return <Award size={size} className={className} />;
  }
};
