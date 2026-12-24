// Petites pastilles de statut et d'urgence, partagées par le tableau de bord
// et le tableau des interventions.

export type StylePastille = {
  label: string;
  classes: string;
};

export function estTermine(status: string | null | undefined): boolean {
  return status === "termine" || status === "terminé";
}

export function pastilleStatut(
  status: string | null | undefined
): StylePastille {
  switch (status) {
    case "nouveau":
      return { label: "Nouveau", classes: "bg-amber-100 text-amber-800" };
    case "rappelé":
    case "rappele":
      return { label: "Rappelé", classes: "bg-emerald-100 text-emerald-800" };
    case "termine":
    case "terminé":
      return { label: "Terminé", classes: "bg-blue-100 text-blue-800" };
    case "in_progress":
    case "en_cours":
      return { label: "En cours", classes: "bg-violet-100 text-violet-800" };
    default:
      return {
        label: status || "—",
        classes: "bg-slate-100 text-slate-600",
      };
  }
}

export function pastilleUrgence(
  urgency: string | null | undefined
): StylePastille {
  switch (urgency) {
    case "urgent":
      return { label: "Urgent", classes: "bg-red-100 text-red-700" };
    case "important":
      return { label: "Important", classes: "bg-orange-100 text-orange-700" };
    default:
      return { label: "Normal", classes: "bg-emerald-100 text-emerald-800" };
  }
}

export default function Pastille({ label, classes }: StylePastille) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${classes}`}
    >
      {label}
    </span>
  );
}