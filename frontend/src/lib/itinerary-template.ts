export type ItineraryWizardDay = {
  id: number;
  title: string;
  desc: string;
  hotel: string;
  meals: string;
  transport: string;
  activities: string;
  supplier: string;
  rooming: string;
  dayCost: number;
  inclusions: string[];
  exclusions: string[];
};

export type ItineraryTemplateDay = {
  dayNumber: number;
  title: string;
  description: string | null;
  activities: string[];
  meals: string;
};

export function mapTemplateDaysToWizard(
  days: ItineraryTemplateDay[],
): ItineraryWizardDay[] {
  return [...days]
    .sort((a, b) => a.dayNumber - b.dayNumber)
    .map((day, index) => ({
      id: index + 1,
      title: day.title,
      desc: day.description ?? "",
      hotel: "",
      meals: day.meals,
      transport: "",
      activities: day.activities.join(", "),
      supplier: "",
      rooming: "",
      dayCost: 0,
      inclusions: [],
      exclusions: [],
    }));
}
