import { BookOpen, CircleHelp, MessageSquareText, Settings, Sparkles } from 'lucide-react'

export const links = [
  { to: '/bibliotheque', label: 'Documents', shortLabel: 'Docs', icon: BookOpen },
  { to: '/analyse', label: 'Résumé et fiche', shortLabel: 'Résumé', icon: Sparkles },
  { to: '/quiz', label: 'Quiz', shortLabel: 'Quiz', icon: CircleHelp },
  { to: '/assistant', label: 'Assistant', shortLabel: 'Assistant', icon: MessageSquareText },
  { to: '/parametres', label: 'Réglages', shortLabel: 'Réglages', icon: Settings },
]
