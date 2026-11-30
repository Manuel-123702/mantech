'use client';

import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';

export type Lang = 'en' | 'fr';

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: 'en',
  setLang: () => {},
  t: (k) => k,
});

export function useI18n() {
  return useContext(I18nContext);
}

const KEY_TRANSLATIONS: Record<Lang, Record<string, string>> = {
  en: {
    'nav.jobs': 'Jobs',
    'nav.internships': 'Internships',
    'nav.organizations': 'Employers',
    'nav.resources': 'Resources',
    'nav.postFree': 'Post Free',
    'nav.signIn': 'Sign In',
    'nav.getStarted': 'Get Started',
    'nav.signOut': 'Sign Out',
    'nav.dashboard': 'Dashboard',
    'nav.myPassport': 'My Passport',
    'nav.securityPrivacy': 'Security & Privacy',
  },
  fr: {
    'nav.jobs': 'Emplois',
    'nav.internships': 'Stages',
    'nav.organizations': 'Employeurs',
    'nav.resources': 'Ressources',
    'nav.postFree': 'Publier Gratuit',
    'nav.signIn': 'Connexion',
    'nav.getStarted': 'Commencer',
    'nav.signOut': 'Déconnexion',
    'nav.dashboard': 'Tableau de bord',
    'nav.myPassport': 'Mon Passeport',
    'nav.securityPrivacy': 'Sécurité & Confidentialité',
  },
};

/**
 * Full-system English -> French phrase dictionary used by the live DOM
 * translator so both client and server-rendered pages switch cleanly.
 */
const PHRASE_MAP_FR: Record<string, string> = {
  // Navigation & Auth
  'Jobs': 'Emplois',
  'Internships': 'Stages',
  'Employers': 'Employeurs',
  'Organizations': 'Organisations',
  'Resources': 'Ressources',
  'Post Free': 'Publier Gratuit',
  'Post a Job / Internship Free': 'Publier une Offre Gratuitement',
  'Sign In': 'Connexion',
  'Get Started': 'Commencer',
  'Get Started (Register)': 'Commencer (Inscription)',
  'Sign Out': 'Déconnexion',
  'About MANTECH': 'À propos de MANTECH',
  'About Us': 'À propos',
  'Contact Us': 'Nous contacter',
  'How It Works': 'Comment ça marche',
  'How it works': 'Comment ça marche',
  'Services': 'Services',
  'Pricing': 'Tarifs',
  'Download Mobile App': 'Télécharger l’application',
  'All Cameroon Jobs': 'Tous les emplois au Cameroun',
  'All Internships': 'Tous les stages',
  'Find Jobs': 'Trouver un emploi',
  'Find Internships': 'Trouver un stage',
  'Notice Board (Flyers)': 'Tableau d’affichage (Affiches)',
  'Visual Notice Board': 'Tableau d’affichage visuel',
  'Post an Opportunity': 'Publier une opportunité',
  'Post Opportunity Free': 'Publier une offre gratuitement',
  'Intern Directory': 'Annuaire des candidats',
  'Talent Discovery': 'Découverte de talents',
  'Security & Privacy': 'Sécurité & Confidentialité',

  // Candidate Dashboard & Passport
  'Candidate Career Workspace': 'Espace Carrière Candidat',
  'Overview': 'Vue d’ensemble',
  'Browse Internships': 'Parcourir les stages',
  'Browse Jobs': 'Parcourir les emplois',
  'Browse Opportunities': 'Parcourir les offres',
  'Browse opportunities': 'Parcourir les offres',
  'Opportunity Tracker': 'Suivi des opportunités',
  'Saved Opportunities': 'Offres sauvegardées',
  'My Passport': 'Mon Passeport',
  'My Journey': 'Mon Parcours',
  'Notifications': 'Notifications',
  'Settings': 'Paramètres',
  'Account Settings': 'Paramètres du compte',
  'Profile information': 'Informations du profil',
  'Notification preferences': 'Préférences de notification',
  'Security & authentication': 'Sécurité & authentification',
  'Recent notifications': 'Notifications récentes',
  'MANTECH support': 'Support MANTECH',
  'Save changes': 'Enregistrer',
  'Save preferences': 'Enregistrer les préférences',
  'Edit Profile': 'Modifier le profil',
  'Passport QR': 'QR du Passeport',
  'Candidate Passport QR': 'QR Code du Passeport',
  'Download QR': 'Télécharger QR',
  'Download QR Code': 'Télécharger le QR Code',
  'Share Link': 'Partager le lien',
  'Share QR': 'Partager QR',
  'Share on WhatsApp': 'Partager sur WhatsApp',
  'Profile Readiness': 'Préparation du profil',
  'Profile readiness': 'Préparation du profil',
  'Profile Complete': 'Profil complet',
  'Profile Setup Required': 'Configuration du profil requise',
  'MANTECH Verified Candidate': 'Candidat vérifié MANTECH',
  'Tracked': 'Suivies',
  'Matches': 'Correspondances',
  'Passport views': 'Vues du passeport',
  'Recommended for you': 'Recommandé pour vous',
  'Tracked Opportunities': 'Opportunités suivies',
  'How MANTECH Works': 'Comment fonctionne MANTECH',
  'Explore Opportunities': 'Explorer les offres',
  'Your journey': 'Votre parcours',
  'View full journey': 'Voir tout le parcours',
  'Invite friends': 'Inviter des amis',
  'Copy invite link': 'Copier le lien d’invitation',
  'Next actions': 'Prochaines actions',
  'View all →': 'Tout voir →',
  'View Details': 'Voir les détails',
  'Apply Externally': 'Postuler sur le site',
  'Apply on Official Website': 'Postuler sur le site officiel',
  'Apply on Employer Website': 'Postuler sur le site de l’employeur',
  'Apply on Company Site': 'Postuler sur le site de l’entreprise',
  'How to Apply Directly': 'Comment postuler directement',
  'How to Apply Yourself': 'Comment postuler vous-même',
  'Direct Application Guide': 'Guide de candidature directe',
  'Physical / In-Person Application': 'Candidature sur place / physique',
  'Physical / Walk-in Application': 'Candidature sur place / dépôt physique',
  'Save to Opportunity Tracker': 'Sauvegarder dans le suivi',
  'Saved in Opportunity Tracker': 'Sauvegardé dans le suivi',
  'Contact Employer on WhatsApp': 'Contacter l’employeur sur WhatsApp',
  'How to apply': 'Comment postuler',
  'No saved opportunities yet': 'Aucune offre sauvegardée pour le moment',
  'Discover Opportunities': 'Découvrir des opportunités',
  'CV & Documents (Online Preview)': 'CV & Documents (Aperçu en ligne)',
  'View CV': 'Voir le CV',
  'Achievements & Certifications': 'Réalisations & Certifications',
  'Verified Experience': 'Expérience vérifiée',
  'Talent Shortlist': 'Liste de talents',
  'Shortlist': 'Présélectionner',
  'Shortlisted': 'Présélectionné',
  'Save to shortlist': 'Ajouter à la liste',
  'Applied Online': 'Candidaté en ligne',
  'Applied in Person': 'Candidaté en personne',
  'Closing Soon': 'Se termine bientôt',
  'Instant Matching Alerts': 'Alertes d’offres correspondantes',
  'WhatsApp Instant Alerts': 'Alertes instantanées WhatsApp',
  'Back to Candidate Directory': 'Retour à l’annuaire des candidats',

  // Admin Dashboard
  'Verification': 'Vérification',
  'Moderation': 'Modération',
  'Reports': 'Signalements',
  'Testimonials': 'Témoignages',
  'Featured': 'À la une',
  'Boosts': 'Boosts',
  'Users': 'Utilisateurs',
  'Candidates & Passports': 'Candidats & Passeports',
  'Packages': 'Forfaits',
  'Support': 'Support',
  'Audit trail': 'Journal d’audit',
  'Configuration': 'Configuration',
  'Analytics': 'Analytiques',

  // Footer
  'Resource Center': 'Centre de ressources',
  'Success Stories': 'Histoires de réussite',
  'Security': 'Sécurité',
  'Privacy Policy': 'Politique de confidentialité',
  'Terms of Service': 'Conditions d’utilisation',
  'Accessibility': 'Accessibilité',
};

const originalTextMap = new WeakMap<Text, string>();

function translateTextNode(node: Text, lang: Lang) {
  const parent = node.parentElement;
  if (!parent) return;
  if (
    parent.closest(
      'script, style, noscript, code, pre, textarea, input, select, [data-no-translate="true"]'
    )
  ) {
    return;
  }

  if (!originalTextMap.has(node)) {
    originalTextMap.set(node, node.nodeValue ?? '');
  }
  const original = originalTextMap.get(node) ?? '';

  if (lang === 'en') {
    if (node.nodeValue !== original) {
      node.nodeValue = original;
    }
    return;
  }

  const trimmed = original.trim();
  if (!trimmed) return;

  const translated = PHRASE_MAP_FR[trimmed];
  if (translated) {
    const leading = original.slice(0, original.indexOf(trimmed));
    const trailing = original.slice(original.indexOf(trimmed) + trimmed.length);
    const nextVal = `${leading}${translated}${trailing}`;
    if (node.nodeValue !== nextVal) {
      node.nodeValue = nextVal;
    }
  }
}

function walkAndTranslate(root: Node, lang: Lang) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let current = walker.nextNode();
  while (current) {
    translateTextNode(current as Text, lang);
    current = walker.nextNode();
  }
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('mantech-lang') as Lang | null;
      if (saved === 'en' || saved === 'fr') {
        setLangState(saved);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;

    walkAndTranslate(document.body, lang);

    if (lang === 'en') return;

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
          translateTextNode(m.target as Text, lang);
        }
        m.addedNodes.forEach((added) => {
          if (added.nodeType === Node.TEXT_NODE) {
            translateTextNode(added as Text, lang);
          } else if (added.nodeType === Node.ELEMENT_NODE) {
            walkAndTranslate(added, lang);
          }
        });
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, [lang]);

  function setLang(l: Lang) {
    setLangState(l);
    try {
      localStorage.setItem('mantech-lang', l);
    } catch {}
  }

  function t(key: string): string {
    return KEY_TRANSLATIONS[lang]?.[key] ?? KEY_TRANSLATIONS.en[key] ?? key;
  }

  return (
    <I18nContext.Provider value={{ lang, setLang, t }}>
      {children}
    </I18nContext.Provider>
  );
}
