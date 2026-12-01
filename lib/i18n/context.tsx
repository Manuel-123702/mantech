'use client';

import { createContext, useContext, useState, useEffect, useRef, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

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

const LANG_STORAGE_KEY = 'mantech-lang';
const AUTO_CACHE_KEY_FR = 'mantech-auto-fr-v1';
const MAX_LOCAL_CACHE = 2500;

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
 * Instant curated English -> French dictionary for core navigation, buttons,
 * dashboards, badges, and PWA prompts (zero latency).
 * Any remaining text across the entire site & installed PWA is translated
 * automatically via /api/translate and persisted in localStorage.
 */
const PHRASE_MAP_FR: Record<string, string> = {
  // ── Navigation, Dropdowns & Auth ──
  'Jobs': 'Emplois',
  'Internships': 'Stages',
  'Employers': 'Employeurs',
  'Organizations': 'Organisations',
  'Resources': 'Ressources',
  'About': 'À propos',
  'Contact': 'Contact',
  'Post Free': 'Publier Gratuit',
  'Browse Passports': 'Parcourir les Passeports',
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
  '60 Professional Disciplines': '60 Filières Professionnelles',
  'Jobs by Region & City': 'Emplois par Région & Ville',
  'All Internships': 'Tous les stages',
  '60 Professional Fields': '60 Domaines Professionnels',
  'By Region & City': 'Par Région & Ville',
  'Register Talent Profile': 'Créer un Profil Talent',
  'Core Feature': 'Fonction Clé',
  'Host Enterprises & Academia': 'Entreprises & Universités',
  'Post an Opportunity': 'Publier une opportunité',
  'Post via Flyer, WhatsApp text or Career link (No login needed)': 'Publiez par affiche, texte WhatsApp ou lien (sans connexion)',
  'Express': 'Express',
  'Visual Notice Board': 'Tableau d’affichage visuel',
  'Recruitment posters & communiqués gallery': 'Galerie d’affiches et communiqués de recrutement',
  'How Recruitment Works': 'Comment fonctionne le recrutement',
  'End-to-end lifecycle from discovery to onboarding': 'Cycle complet de la découverte à l’intégration',
  'Pricing & Launch Access': 'Tarifs & Accès Lancement',
  '100% Free National Launch Access for candidates, job seekers & recruiters': 'Accès national 100 % gratuit pour candidats et recruteurs',
  'Editorial Career Guides': 'Guides Carrière Éditoriaux',
  'Articles and career advice from MANTECH editorial team': 'Articles et conseils carrière de l’équipe MANTECH',
  'Community Voice': 'Voix de la Communauté',
  'Real feedback from placed candidates, employers & universities': 'Retours réels des candidats, employeurs et universités',
  'Help & Knowledge Base': 'Aide & Base de Connaissances',
  'Frequently asked questions across all 16 core platform capabilities': 'Questions fréquentes sur les fonctionnalités de la plateforme',
  'Explore live graduate, tech, culinary, healthcare & artisanal vacancies': 'Explorez les offres diplômées, tech, santé, artisanat et plus',
  'Healthcare, teaching, cooking, sales, software, telecom & engineering': 'Santé, enseignement, cuisine, vente, logiciel, télécoms & ingénierie',
  'Douala, Yaoundé, Buea, Limbe, Bafoussam and all 10 national regions': 'Douala, Yaoundé, Buea, Limbé, Bafoussam et les 10 régions',
  'Explore live, verified student & graduate placements': 'Explorez les offres de stage vérifiées pour étudiants et diplômés',
  'Healthcare, Education, Hospitality, Trade, IT, Engineering & Agriculture': 'Santé, Éducation, Hôtellerie, Commerce, IT, Ingénierie & Agriculture',
  'Douala, Yaoundé, Buea, Limbe, Bafoussam and all 10 national territories': 'Douala, Yaoundé, Buea, Limbé, Bafoussam et tout le Cameroun',
  'Fill credentials to get your verified digital passport': 'Renseignez vos informations pour obtenir votre passeport numérique vérifié',
  'Post Opportunity Free': 'Publier une offre gratuitement',
  'Intern Directory': 'Annuaire des candidats',
  'Talent Discovery': 'Découverte de talents',
  'Security & Privacy': 'Sécurité & Confidentialité',
  'Dashboard': 'Tableau de bord',
  'Candidate Portal': 'Portail Candidat',
  'Admin Portal': 'Portail Admin',

  // ── PWA Install Prompt ──
  'Official Mobile App': 'Application Mobile Officielle',
  'Install MANTECH Nexus': 'Installer MANTECH Nexus',
  'Faster access to internships, instant WhatsApp alerts & works offline.': 'Accès rapide aux stages, alertes WhatsApp instantanées et mode hors ligne.',
  'To install on iPhone:': 'Pour installer sur iPhone :',
  'Add to Home Screen': 'Sur l’écran d’accueil',
  'Install App': 'Installer l’app',
  'Later': 'Plus tard',
  'Close install banner': 'Fermer la bannière d’installation',

  // ── Homepage Hero & Core Sections ──
  'Live Cameroon Professional Internship Ecosystem': 'Écosystème National de Stages & Emplois au Cameroun',
  'Enterprise': 'Entreprises',
  'Jobs & Internships': 'Emplois & Stages',
  'Marketplace': 'Plateforme',
  'students': 'étudiants',
  'institutions': 'institutions',
  'verified enterprises': 'entreprises vérifiées',
  'all 10 regions': 'les 10 régions',
  'Intern Passport': 'Passeport Stagiaire',
  'Role, skill, keywords...': 'Poste, compétence, mots-clés...',
  'All Fields': 'Tous les domaines',
  'All Regions': 'Toutes les régions',
  'Explore across IT, Engineering, Finance, Law & Healthcare': 'Explorez en IT, Ingénierie, Finance, Droit & Santé',
  'Search Internships': 'Rechercher des Stages',
  'Browse All Openings': 'Parcourir Toutes les Offres',
  'WhatsApp Job Alerts': 'Alertes Emploi WhatsApp',
  'Enter Portal': 'Accéder au Portail',
  'Receive live alerts directly on WhatsApp — fast, convenient, and free.': 'Recevez des alertes en direct sur WhatsApp — rapide, pratique et gratuit.',
  'Zero-Trust Identity Shield': 'Protection d’Identité Zero-Trust',
  'ACID Relational Core': 'Architecture Relationnelle ACID',
  'All 10 Cameroon Regions': 'Les 10 Régions du Cameroun',
  'Live Opportunities': 'Offres Actives',
  'Verified Enterprises': 'Entreprises Vérifiées',
  'Verified Institutions': 'Institutions Vérifiées',
  'Placed Interns': 'Stagiaires Placés',

  // ── Homepage Sections ──
  'Recruitment Posters & Visual Announcements': 'Affiches de Recrutement & Annonces Visuelles',
  'Direct Apply via Official Corporate Portals': 'Candidature Directe via Portails Officiels',
  'Essential Careers & Academic Placements': 'Carrières Essentielles & Stages Académiques',
  'Priority Enterprise Placements & Active Hiring': 'Offres Prioritaires & Recrutement Actif',
  'Explore Top Openings by Industry Sector': 'Explorer les Offres par Secteur d’Activité',
  'Instant Public Posting · 100% Free · No Sign-In Required': 'Publication Publique Instantanée · 100 % Gratuit · Sans Inscription',
  'Have an Opening to Post?': 'Vous avez une Offre à Publier ?',
  'Publish it in 30 Seconds.': 'Publiez-la en 30 Secondes.',
  '1. Poster / Flyer Drop': '1. Dépôt d’Affiche / Flyer',
  '2. Announcement & Quick Form': '2. Annonce & Formulaire Rapide',
  '3. External Career Link': '3. Lien Carrière Externe',
  'Post a Job Free': 'Publier un Emploi Gratuit',
  'Post an Internship Free': 'Publier un Stage Gratuit',
  'Post an Internship Free (10s)': 'Publier un Stage Gratuit (10s)',
  'Pre-Screened Job Seekers & Interns': 'Candidats & Stagiaires Présélectionnés',
  'Streamlined Portals for Candidates, Recruiters & Governance': 'Portails Unifiés pour Candidats, Recruteurs & Gouvernance',
  'The MANTECH Differentiator': 'La Différence MANTECH',
  'Complete End-to-End Internship Lifecycle': 'Cycle Complet du Stage de Bout en Bout',
  'Discovery & Match': 'Découverte & Correspondance',
  'Verified Application': 'Candidature Vérifiée',
  'Review & Interview': 'Évaluation & Entretien',
  'Selection & Placement': 'Sélection & Placement',
  'Active Follow-Up': 'Suivi Actif',
  'The Intern Passport': 'Le Passeport Stagiaire',
  'INTERN PASSPORT': 'PASSEPORT STAGIAIRE',
  'Curriculum Alignment & Professional Fields': 'Alignement Académique & Filières Professionnelles',
  'Internships Across All 10 Regions': 'Des Stages dans les 10 Régions',
  "Built for Cameroon's Entire Professional Ecosystem": 'Conçu pour Tout l’Écosystème Professionnel du Cameroun',
  'Interns & Internship Seekers': 'Stagiaires & Chercheurs d’Emploi',
  'Host Enterprises': 'Entreprises d’Accueil',
  'Universities & Institutions': 'Universités & Institutions',
  'MANTECH Talent Services': 'Services Talents MANTECH',
  'Explore Portal': 'Explorer le Portail',
  'Security and privacy': 'Sécurité et confidentialité',
  'Server-Side Access Controls': 'Contrôles d’Accès Côté Serveur',
  'Server-Enforced RBAC': 'Contrôle d’Accès RBAC Côté Serveur',
  'Organizational Tenant Isolation': 'Isolation Multi-Organisations',
  'Injection & Traversal Armor': 'Protection Anti-Injection',
  'Audited Activity': 'Activité Auditée',
  'Transparent XAF Invoicing': 'Facturation Transparente en FCFA',
  'Zero Automated Card Charges': 'Zéro Prélèvement Automatique',
  'Internships are 100% Free for Candidates': 'Les Stages sont 100 % Gratuits pour les Candidats',
  'For Interns & Students': 'Pour Stagiaires & Étudiants',
  'Always Free · 0 FCFA Lifetime': 'Toujours Gratuit · 0 FCFA à Vie',
  'For Employers & Faculties': 'Pour Employeurs & Facultés',
  'Manual XAF Tiers · Pay per term': 'Forfaits en FCFA · Paiement par période',
  'Experiences from Cameroon Interns & Recruiters': 'Témoignages de Stagiaires & Recruteurs au Cameroun',
  'Live WhatsApp Desk': 'Assistance WhatsApp en Direct',
  'Have a specific question?': 'Une question spécifique ?',
  'Chat on WhatsApp': 'Discuter sur WhatsApp',
  'Free Launch Access': 'Accès Lancement Gratuit',
  'Zero Fees Across Cameroon': 'Zéro Frais partout au Cameroun',
  'Register Free Passport': 'Créer un Passeport Gratuit',
  'Tripartite Agreements': 'Conventions Tripartites',
  'Partner With Us': 'Devenir Partenaire',
  'National Cameroon Internship Infrastructure': 'Infrastructure Nationale de Stages au Cameroun',
  'Ready to Take Your Next': 'Prêt à Franchir Votre Prochaine',
  'Professional Step?': 'Étape Professionnelle ?',
  'For Students & Seekers': 'Pour Étudiants & Candidats',
  'Get Your Free Intern Passport': 'Obtenez Votre Passeport Stagiaire Gratuit',
  'Register as Intern Free': 'S’inscrire Gratuitement',
  'For Hosts & Faculties': 'Pour Entreprises & Facultés',
  'Recruit & Supervise Talent': 'Recruter & Encadrer les Talents',
  'Recruiter Concierge': 'Concierge Recruteur',

  // ── Listings & Detail Pages ──
  'National Cameroon Career Marketplace': 'Marché National des Carrières au Cameroun',
  'Explore Professional Jobs in Cameroon': 'Explorez les Emplois Professionnels au Cameroun',
  'Verified Professional Internships in Cameroon': 'Stages Professionnels Vérifiés au Cameroun',
  'Structured Vacancies (Cards)': 'Offres Structurées (Cartes)',
  'Visual Posters & Flyers': 'Affiches & Flyers Visuels',
  'Official Career Links': 'Liens Carrière Officiels',
  'Search by job title, enterprise, skill, or town...': 'Rechercher par titre, entreprise, compétence ou ville...',
  'All Cities': 'Toutes les villes',
  'All Work Modes': 'Tous les modes',
  'On-Site': 'Sur site',
  'On-site': 'Sur site',
  'ONSITE': 'SUR SITE',
  'ON SITE': 'SUR SITE',
  'ON_SITE': 'SUR SITE',
  'Hybrid': 'Hybride',
  'HYBRID': 'HYBRIDE',
  'Remote': 'Télétravail',
  'REMOTE': 'TÉLÉTRAVAIL',
  'Reset Filters': 'Réinitialiser les filtres',
  'Reset All Filters': 'Réinitialiser tous les filtres',
  'Clear All Filters': 'Effacer tous les filtres',
  'Advanced Filters': 'Filtres avancés',
  'Specialization': 'Spécialisation',
  'Industry': 'Secteur',
  'City / Town': 'Ville / Localité',
  'Any Duration': 'Toute durée',
  'Available Positions': 'Postes Disponibles',
  'No matching internships found': 'Aucun stage correspondant trouvé',
  'No vacancies found': 'Aucune offre trouvée',
  'Featured Enterprise': 'Entreprise à la Une',
  'Active': 'Active',
  'Expired': 'Expirée',
  'Closing Soon': 'Se termine bientôt',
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

  // ── Candidate Dashboard, Tracker & Passports ──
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
  'Save Alert Preferences': 'Enregistrer les préférences d’alerte',
  'Edit Profile': 'Modifier le profil',
  'Passport QR': 'QR du Passeport',
  'Candidate Passport QR': 'QR Code du Passeport',
  'Download QR': 'Télécharger QR',
  'Download QR Code': 'Télécharger le QR Code',
  'Share Link': 'Partager le lien',
  'Share QR': 'Partager QR',
  'Share on WhatsApp': 'Partager sur WhatsApp',
  'Share passport': 'Partager le passeport',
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
  'How to apply': 'Comment postuler',
  'No saved opportunities yet': 'Aucune offre sauvegardée pour le moment',
  'Discover Opportunities': 'Découvrir des opportunités',
  'CV & Documents (Online Preview)': 'CV & Documents (Aperçu en ligne)',
  'CV & Resume (Read-Only Preview)': 'CV & Résumé (Aperçu en lecture seule)',
  'View CV': 'Voir le CV',
  'View Passport': 'Voir le Passeport',
  'Passport': 'Passeport',
  'Achievements & Certifications': 'Réalisations & Certifications',
  'Passport Achievements': 'Réalisations du Passeport',
  'Verified Experience': 'Expérience vérifiée',
  'Talent Shortlist': 'Liste de talents',
  'Shortlist': 'Présélectionner',
  'Shortlisted': 'Présélectionné',
  'Save to shortlist': 'Ajouter à la liste',
  'Saved to shortlist': 'Ajouté à la liste',
  'Saved': 'Enregistré',
  'Applied Online': 'Candidaté en ligne',
  'Applied in Person': 'Candidaté en personne',
  'Instant Matching Alerts': 'Alertes d’offres correspondantes',
  'WhatsApp Instant Alerts': 'Alertes instantanées WhatsApp',
  'Recommended': 'Recommandé',
  'Back to Candidate Directory': 'Retour à l’annuaire des candidats',
  'Back to Intern Passports': 'Retour aux passeports stagiaires',
  'Find More Talent': 'Trouver plus de talents',
  'Your shortlist is empty': 'Votre liste de sélection est vide',
  'Browse Intern Passports': 'Parcourir les passeports',
  'Passport Number': 'Numéro de Passeport',
  'Contact Information': 'Coordonnées',
  'Qualification': 'Qualification',
  'Skills': 'Compétences',
  'Education': 'Éducation',

  // ── Admin Dashboard ──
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

  // ── WhatsApp Float & Footer ──
  'Questions? WhatsApp us': 'Des questions ? Écrivez-nous',
  'WhatsApp Concierge 👋': 'Concierge WhatsApp 👋',
  'The fastest way to reach us': 'Le moyen le plus rapide de nous joindre',
  'Chat with support': 'Discuter avec le support',
  'Fast reply 8am–6pm': 'Réponse rapide 8h–18h',
  'WhatsApp job alerts': 'Alertes emploi WhatsApp',
  'Internships matching you': 'Offres correspondant à votre profil',
  'Invite a friend': 'Inviter un ami',
  'Share via WhatsApp': 'Partager sur WhatsApp',
  'Platform': 'Plateforme',
  'Discover': 'Découvrir',
  'Legal': 'Légal',
  'Internships are free for candidates': 'Les stages sont gratuits pour les candidats',
  'Resource Center': 'Centre de ressources',
  'Success Stories': 'Histoires de réussite',
  'Security': 'Sécurité',
  'Privacy': 'Confidentialité',
  'Terms': 'Conditions',
  'Support Desk': 'Support',
  'Privacy Policy': 'Politique de confidentialité',
  'Terms of Service': 'Conditions d’utilisation',
  'Accessibility': 'Accessibilité',
};

const REGEX_PATTERNS_FR: Array<[RegExp, (...args: string[]) => string]> = [
  [/^Closing in (\d+)d$/i, (_, d) => `Se termine dans ${d}j`],
  [/^Saved (.+)$/i, (_, dt) => `Sauvegardé le ${dt}`],
  [/^Readiness: (\d+)%$/i, (_, p) => `Préparation : ${p}%`],
  [/^(\d+)% Readiness$/i, (_, p) => `${p}% Préparation`],
  [/^Showing (\d+) live verified openings$/i, (_, n) => `${n} offres vérifiées en direct`],
  [/^Showing (\d+) matching vacancies$/i, (_, n) => `${n} offres correspondantes affichées`],
  [/^All Postings \((\d+)\)$/i, (_, n) => `Toutes les offres (${n})`],
  [/^Active \((\d+)\)$/i, (_, n) => `Actives (${n})`],
  [/^Past \/ Expired \((\d+)\)$/i, (_, n) => `Expirées (${n})`],
  [/^(\d+) candidates?$/i, (_, n) => `${n} candidat${n === '1' ? '' : 's'}`],
  [/^Alert Regions \((\d+) selected\)$/i, (_, n) => `Régions d’alerte (${n} sélectionnée${n === '1' ? '' : 's'})`],
  [/^Alert Regions \(All Cameroon\)$/i, () => `Régions d’alerte (Tout le Cameroun)`],
  [/^Work Modes \((\d+) selected\)$/i, (_, n) => `Modes de travail (${n} sélectionné${n === '1' ? '' : 's'})`],
  [/^Work Modes \(Any mode\)$/i, () => `Modes de travail (Tous modes)`],
  [/^\+(\d+) more$/i, (_, n) => `+${n} de plus`],
  [/^(\d+) months or less$/i, (_, n) => `${n} mois ou moins`],
  [/^Up to (\d+) months$/i, (_, n) => `Jusqu’à ${n} mois`],
  [/^([\d,.\s]+) FCFA \/ mo$/i, (_, amt) => `${amt} FCFA / mois`],
  [/^Diploma: (.+)$/i, (_, d) => `Diplôme : ${d}`],
  [/^Academic Level: (.+)$/i, (_, l) => `Niveau académique : ${l}`],
  [/^Availability: (.+)$/i, (_, a) => `Disponibilité : ${a}`],
  [/^Location: (.+)$/i, (_, loc) => `Localisation : ${loc}`],
  [/^Phone: (.+)$/i, (_, ph) => `Téléphone : ${ph}`],
  [/^Go to (.+) Dashboard$/i, (_, role) => `Accéder au tableau de bord ${role}`],
  [/^Clear (\d+) filters?$/i, (_, n) => `Effacer ${n} filtre${n === '1' ? '' : 's'}`],
];

const SKIP_AUTO_WORDS = new Set([
  'MANTECH',
  'MANTECH Nexus',
  'CAMEROON',
  "CAMEROON'S",
  'WhatsApp',
  'PWA',
  'QR',
  'PDF',
  'CV',
  'FCFA',
  'XAF',
  'EN',
  'FR',
  'OK',
  'ID',
  'MTN MoMo',
  'Orange Money',
]);

function shouldAutoTranslate(normalized: string): boolean {
  if (normalized.length < 2 || normalized.length > 1500) return false;
  if (SKIP_AUTO_WORDS.has(normalized)) return false;
  if (!/[A-Za-zÀ-ÿ]{2,}/.test(normalized)) return false;
  if (/^https?:\/\//i.test(normalized)) return false;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) return false;
  if (/^[+\d\s().-]{6,}$/.test(normalized)) return false;
  if (/^[\d,.\s]+(FCFA|XAF|USD|EUR|\$)$/i.test(normalized)) return false;
  if (/^[A-Z0-9_-]{1,3}$/.test(normalized)) return false;
  return true;
}

function readPersistedLang(): Lang {
  try {
    const ls = localStorage.getItem(LANG_STORAGE_KEY);
    if (ls === 'en' || ls === 'fr') return ls;
  } catch {}
  try {
    const match = document.cookie.match(/(?:^|;\s*)mantech-lang=(en|fr)/);
    if (match && (match[1] === 'en' || match[1] === 'fr')) return match[1];
  } catch {}
  return 'en';
}

function persistLang(l: Lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, l);
  } catch {}
  try {
    document.cookie = `${LANG_STORAGE_KEY}=${l}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {}
}

const originalTextMap = new WeakMap<Text, string>();
const appliedTextMap = new WeakMap<Text, string>();
const originalAttrMap = new WeakMap<Element, Record<string, string>>();
const appliedAttrMap = new WeakMap<Element, Record<string, string>>();
const TRANSLATABLE_ATTRS = ['placeholder', 'title', 'aria-label'] as const;

export function I18nProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [lang, setLangState] = useState<Lang>('en');
  const activeLangRef = useRef<Lang>('en');
  const autoCacheRef = useRef<Record<string, string>>({});
  const pendingTextsRef = useRef<Set<string>>(new Set());
  const inFlightRef = useRef<Set<string>>(new Set());
  const failedRef = useRef<Set<string>>(new Set());
  const flushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const originalTitleRef = useRef<string | null>(null);
  const appliedTitleRef = useRef<string | null>(null);

  // Hydrate persisted language and cached translations on client mount
  useEffect(() => {
    const initial = readPersistedLang();
    try {
      const rawCache = localStorage.getItem(AUTO_CACHE_KEY_FR);
      if (rawCache) {
        const parsed = JSON.parse(rawCache);
        if (parsed && typeof parsed === 'object') {
          autoCacheRef.current = parsed as Record<string, string>;
        }
      }
    } catch {}
    activeLangRef.current = initial;
    setLangState(initial);
  }, []);

  useEffect(() => {
    activeLangRef.current = lang;
    if (typeof document === 'undefined') return;
    document.documentElement.lang = lang;

    if (document.title && document.title !== appliedTitleRef.current) {
      originalTitleRef.current = document.title;
    }

    function lookupSync(raw: string): string | null {
      const normalized = raw.trim().replace(/\s+/g, ' ');
      if (!normalized) return null;

      if (PHRASE_MAP_FR[normalized]) return PHRASE_MAP_FR[normalized];

      for (const [pattern, replacer] of REGEX_PATTERNS_FR) {
        const m = normalized.match(pattern);
        if (m) return replacer(...m);
      }

      if (autoCacheRef.current[normalized]) {
        return autoCacheRef.current[normalized];
      }

      return null;
    }

    function enqueueAutoTranslate(raw: string) {
      const normalized = raw.trim().replace(/\s+/g, ' ');
      if (!shouldAutoTranslate(normalized)) return;
      if (autoCacheRef.current[normalized]) return;
      if (inFlightRef.current.has(normalized)) return;
      if (failedRef.current.has(normalized)) return;
      pendingTextsRef.current.add(normalized);
      scheduleFlush();
    }

    function saveLocalAutoCache() {
      try {
        const entries = Object.entries(autoCacheRef.current);
        if (entries.length > MAX_LOCAL_CACHE) {
          autoCacheRef.current = Object.fromEntries(entries.slice(-MAX_LOCAL_CACHE));
        }
        localStorage.setItem(AUTO_CACHE_KEY_FR, JSON.stringify(autoCacheRef.current));
      } catch {}
    }

    async function flushPending() {
      flushTimerRef.current = null;
      if (activeLangRef.current !== 'fr') return;

      const batch = Array.from(pendingTextsRef.current).slice(0, 60);
      if (batch.length === 0) return;

      for (const t of batch) {
        pendingTextsRef.current.delete(t);
        inFlightRef.current.add(t);
      }

      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ texts: batch, target: 'fr' }),
        });

        if (res.ok) {
          const data = (await res.json()) as { translations?: Record<string, string> };
          const map = data?.translations ?? {};
          let added = 0;
          for (const src of batch) {
            inFlightRef.current.delete(src);
            const tr = map[src];
            if (tr && typeof tr === 'string') {
              autoCacheRef.current[src] = tr;
              added++;
            } else {
              failedRef.current.add(src);
            }
          }
          if (added > 0) {
            saveLocalAutoCache();
            if (activeLangRef.current === 'fr') {
              applyPass(document.body, 'fr');
              if (originalTitleRef.current) {
                const trTitle = lookupSync(originalTitleRef.current);
                if (trTitle) {
                  appliedTitleRef.current = trTitle;
                  document.title = trTitle;
                }
              }
            }
          }
        } else {
          for (const src of batch) {
            inFlightRef.current.delete(src);
            failedRef.current.add(src);
          }
        }
      } catch {
        for (const src of batch) {
          inFlightRef.current.delete(src);
        }
      }

      // If more queued strings remain, continue flushing smoothly
      if (pendingTextsRef.current.size > 0 && activeLangRef.current === 'fr') {
        scheduleFlush();
      }
    }

    function scheduleFlush() {
      if (flushTimerRef.current) return;
      flushTimerRef.current = setTimeout(() => {
        void flushPending();
      }, 90);
    }

    function processTextNode(node: Text, targetLang: Lang) {
      const parent = node.parentElement;
      if (!parent) return;
      if (
        parent.closest(
          'script, style, noscript, code, pre, textarea, input, [data-no-translate="true"]'
        )
      ) {
        return;
      }

      if (!originalTextMap.has(node)) {
        originalTextMap.set(node, node.nodeValue ?? '');
      }
      const original = originalTextMap.get(node) ?? '';

      if (targetLang === 'en') {
        if (node.nodeValue !== original) {
          node.nodeValue = original;
        }
        appliedTextMap.delete(node);
        return;
      }

      const trimmed = original.trim();
      if (!trimmed) return;

      const translated = lookupSync(original);
      if (translated) {
        const leading = original.slice(0, original.indexOf(trimmed[0]));
        const trailingMatch = original.match(/\s+$/);
        const trailing = trailingMatch ? trailingMatch[0] : '';
        const nextVal = `${leading}${translated}${trailing}`;
        if (node.nodeValue !== nextVal) {
          appliedTextMap.set(node, nextVal);
          node.nodeValue = nextVal;
        }
      } else {
        enqueueAutoTranslate(original);
      }
    }

    function processElementAttrs(el: Element, targetLang: Lang) {
      if (el.closest('[data-no-translate="true"], script, style')) return;

      let saved = originalAttrMap.get(el);
      if (!saved) {
        saved = {};
        for (const attr of TRANSLATABLE_ATTRS) {
          const val = el.getAttribute(attr);
          if (val) saved[attr] = val;
        }
        if (
          el instanceof HTMLInputElement &&
          (el.type === 'submit' || el.type === 'button') &&
          el.value
        ) {
          saved['value'] = el.value;
        }
        if (Object.keys(saved).length > 0) {
          originalAttrMap.set(el, saved);
        } else {
          return;
        }
      }

      let applied = appliedAttrMap.get(el);
      if (!applied) {
        applied = {};
        appliedAttrMap.set(el, applied);
      }

      for (const [attr, origVal] of Object.entries(saved)) {
        if (targetLang === 'en') {
          if (attr === 'value' && el instanceof HTMLInputElement) {
            if (el.value !== origVal) el.value = origVal;
          } else if (el.getAttribute(attr) !== origVal) {
            el.setAttribute(attr, origVal);
          }
          delete applied[attr];
        } else {
          const translated = lookupSync(origVal);
          if (translated) {
            applied[attr] = translated;
            if (attr === 'value' && el instanceof HTMLInputElement) {
              if (el.value !== translated) el.value = translated;
            } else if (el.getAttribute(attr) !== translated) {
              el.setAttribute(attr, translated);
            }
          } else {
            enqueueAutoTranslate(origVal);
          }
        }
      }
    }

    function applyPass(root: Node, targetLang: Lang) {
      if (root.nodeType === Node.ELEMENT_NODE) {
        processElementAttrs(root as Element, targetLang);
        const elWalker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT);
        let el = elWalker.nextNode();
        while (el) {
          processElementAttrs(el as Element, targetLang);
          el = elWalker.nextNode();
        }
      }

      const textWalker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let current = textWalker.nextNode();
      while (current) {
        processTextNode(current as Text, targetLang);
        current = textWalker.nextNode();
      }
    }

    // Apply document title
    if (originalTitleRef.current) {
      if (lang === 'en') {
        appliedTitleRef.current = null;
        document.title = originalTitleRef.current;
      } else {
        const trTitle = lookupSync(originalTitleRef.current);
        if (trTitle) {
          appliedTitleRef.current = trTitle;
          document.title = trTitle;
        } else {
          enqueueAutoTranslate(originalTitleRef.current);
        }
      }
    }

    // Initial full DOM pass
    applyPass(document.body, lang);

    if (lang === 'en') {
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
      pendingTextsRef.current.clear();
      return;
    }

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target.nodeType === Node.TEXT_NODE) {
          const txt = m.target as Text;
          // Skip our own DOM mutation
          if (txt.nodeValue === appliedTextMap.get(txt)) continue;
          // React/client updated text in-place -> update source string & re-translate
          originalTextMap.set(txt, txt.nodeValue ?? '');
          processTextNode(txt, lang);
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((added) => {
            if (added.nodeType === Node.TEXT_NODE) {
              processTextNode(added as Text, lang);
            } else if (added.nodeType === Node.ELEMENT_NODE) {
              applyPass(added, lang);
            }
          });
        }
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    const titleEl = document.querySelector('title');
    let titleObserver: MutationObserver | null = null;
    if (titleEl) {
      titleObserver = new MutationObserver(() => {
        if (document.title && document.title !== appliedTitleRef.current) {
          originalTitleRef.current = document.title;
          const trTitle = lookupSync(originalTitleRef.current);
          if (trTitle) {
            appliedTitleRef.current = trTitle;
            document.title = trTitle;
          } else {
            enqueueAutoTranslate(originalTitleRef.current);
          }
        }
      });
      titleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    }

    return () => {
      observer.disconnect();
      titleObserver?.disconnect();
      if (flushTimerRef.current) {
        clearTimeout(flushTimerRef.current);
        flushTimerRef.current = null;
      }
    };
  }, [lang, pathname]);

  function setLang(l: Lang) {
    activeLangRef.current = l;
    setLangState(l);
    persistLang(l);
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
