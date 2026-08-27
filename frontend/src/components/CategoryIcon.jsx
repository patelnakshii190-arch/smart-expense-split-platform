import React from 'react';
import { Plane, Home, PartyPopper, Briefcase, Layers, Utensils, Car, ShoppingBag, Receipt, Film } from 'lucide-react';

const categoryMap = {
  // Group Categories
  Trip: {
    icon: Plane,
    color: 'text-indigo-400',
    bg: 'bg-indigo-500/10 border-indigo-500/30',
    glow: 'shadow-indigo-500/20'
  },
  Home: {
    icon: Home,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10 border-emerald-500/30',
    glow: 'shadow-emerald-500/20'
  },
  Event: {
    icon: PartyPopper,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10 border-amber-500/30',
    glow: 'shadow-amber-500/20'
  },
  Project: {
    icon: Briefcase,
    color: 'text-purple-400',
    bg: 'bg-purple-500/10 border-purple-500/30',
    glow: 'shadow-purple-500/20'
  },

  // Expense Categories
  Food: {
    icon: Utensils,
    color: 'text-orange-400',
    bg: 'bg-orange-500/10 border-orange-500/30',
    glow: 'shadow-orange-500/20'
  },
  Transport: {
    icon: Car,
    color: 'text-blue-400',
    bg: 'bg-blue-500/10 border-blue-500/30',
    glow: 'shadow-blue-500/20'
  },
  Shopping: {
    icon: ShoppingBag,
    color: 'text-pink-400',
    bg: 'bg-pink-500/10 border-pink-500/30',
    glow: 'shadow-pink-500/20'
  },
  Bills: {
    icon: Receipt,
    color: 'text-teal-400',
    bg: 'bg-teal-500/10 border-teal-500/30',
    glow: 'shadow-teal-500/20'
  },
  Entertainment: {
    icon: Film,
    color: 'text-rose-400',
    bg: 'bg-rose-500/10 border-rose-500/30',
    glow: 'shadow-rose-500/20'
  },

  // Fallback
  General: {
    icon: Layers,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/30',
    glow: 'shadow-cyan-500/20'
  },
  Other: {
    icon: Layers,
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10 border-cyan-500/30',
    glow: 'shadow-cyan-500/20'
  }
};

export function getCategoryConfig(category) {
  return categoryMap[category] || categoryMap.Other;
}

export default function CategoryIcon({ category, className = "w-5 h-5" }) {
  const config = getCategoryConfig(category);
  const IconComponent = config.icon;

  return <IconComponent className={`${className} ${config.color}`} />;
}

export function CategoryBadge({ category, showLabel = true, size = "md" }) {
  const config = getCategoryConfig(category);
  const IconComponent = config.icon;

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5'
  };

  const badgePadding = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-xs'
  };

  return (
    <span className={`inline-flex items-center space-x-1.5 rounded-full border font-bold ${config.bg} ${config.color} ${badgePadding[size]}`}>
      <IconComponent className={iconSizes[size]} />
      {showLabel && <span>{category}</span>}
    </span>
  );
}
