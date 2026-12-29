/** Libellés français des énumérations de l'API, et tonalité visuelle des statuts. */

export type Tone = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

interface Entry {
  label: string;
  tone?: Tone;
}

export const LABELS = {
  role: {
    ADMIN: { label: 'Administrateur', tone: 'info' },
    SCOLARITE: { label: 'Scolarité', tone: 'info' },
    ENSEIGNANT: { label: 'Enseignant', tone: 'info' },
    ETUDIANT: { label: 'Étudiant', tone: 'info' },
  },
  audience: {
    ALL: { label: 'Tout le monde', tone: 'info' },
    ADMIN: { label: 'Administrateurs', tone: 'neutral' },
    SCOLARITE: { label: 'Scolarité', tone: 'neutral' },
    ENSEIGNANT: { label: 'Enseignants', tone: 'neutral' },
    ETUDIANT: { label: 'Étudiants', tone: 'neutral' },
  },
  enrollmentStatus: {
    PENDING: { label: 'En attente', tone: 'warning' },
    VALIDATED: { label: 'Validée', tone: 'success' },
    REJECTED: { label: 'Rejetée', tone: 'danger' },
  },
  sessionType: {
    CM: { label: 'Cours magistral', tone: 'info' },
    TD: { label: 'Travaux dirigés', tone: 'success' },
    TP: { label: 'Travaux pratiques', tone: 'warning' },
  },
  evaluationType: {
    CC: { label: 'Contrôle continu' },
    TP: { label: 'Travaux pratiques' },
    EXAM: { label: 'Examen' },
    RATTRAPAGE: { label: 'Rattrapage' },
  },
  degreeType: {
    LICENCE: { label: 'Licence' },
    MASTER: { label: 'Master' },
    DOCTORAT: { label: 'Doctorat' },
    BTS: { label: 'BTS' },
    DUT: { label: 'DUT' },
  },
  roomType: {
    AMPHI: { label: 'Amphithéâtre' },
    SALLE: { label: 'Salle de cours' },
    LABO: { label: 'Laboratoire' },
  },
  paymentMethod: {
    CASH: { label: 'Espèces' },
    MOBILE_MONEY: { label: 'Mobile Money' },
    BANK_TRANSFER: { label: 'Virement bancaire' },
    CHEQUE: { label: 'Chèque' },
  },
  claimStatus: {
    OPEN: { label: 'Ouverte', tone: 'warning' },
    IN_PROGRESS: { label: 'En cours', tone: 'info' },
    ACCEPTED: { label: 'Acceptée', tone: 'success' },
    REJECTED: { label: 'Rejetée', tone: 'danger' },
  },
  documentType: {
    ATTESTATION_INSCRIPTION: { label: "Attestation d'inscription" },
    RELEVE_NOTES: { label: 'Relevé de notes' },
    CERTIFICAT_SCOLARITE: { label: 'Certificat de scolarité' },
  },
  documentStatus: {
    REQUESTED: { label: 'Demandée', tone: 'warning' },
    IN_PROGRESS: { label: 'En traitement', tone: 'info' },
    READY: { label: 'Prête', tone: 'success' },
    DELIVERED: { label: 'Délivrée', tone: 'neutral' },
    REJECTED: { label: 'Rejetée', tone: 'danger' },
  },
  notificationType: {
    INFO: { label: 'Information' },
    GRADE: { label: 'Note' },
    ENROLLMENT: { label: 'Inscription' },
    ABSENCE: { label: 'Absence' },
    PAYMENT: { label: 'Paiement' },
    CLAIM: { label: 'Réclamation' },
    DOCUMENT: { label: 'Document' },
    EVENT: { label: 'Événement' },
  },
  gender: {
    M: { label: 'Masculin' },
    F: { label: 'Féminin' },
  },
} satisfies Record<string, Record<string, Entry>>;

export type LabelKind = keyof typeof LABELS;

export function labelOf(kind: LabelKind, value: string | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return (LABELS[kind] as Record<string, Entry>)[value]?.label ?? value;
}

export function toneOf(kind: LabelKind, value: string | null | undefined): Tone {
  if (!value) return 'neutral';
  return (LABELS[kind] as Record<string, Entry>)[value]?.tone ?? 'info';
}

/** Options {value,label} pour un <select>. */
export function optionsOf(kind: LabelKind): { value: string; label: string }[] {
  return Object.entries(LABELS[kind] as Record<string, Entry>).map(([value, e]) => ({ value, label: e.label }));
}

export const DAYS: { value: number; label: string; short: string }[] = [
  { value: 1, label: 'Lundi', short: 'Lun' },
  { value: 2, label: 'Mardi', short: 'Mar' },
  { value: 3, label: 'Mercredi', short: 'Mer' },
  { value: 4, label: 'Jeudi', short: 'Jeu' },
  { value: 5, label: 'Vendredi', short: 'Ven' },
  { value: 6, label: 'Samedi', short: 'Sam' },
  { value: 7, label: 'Dimanche', short: 'Dim' },
];
