const CATEGORY_COLORS: Record<string, string> = {
  Hostel: '#2563eb',
  Academic: '#7c3aed',
  Sports: '#16a34a',
  Food: '#ea580c',
  Services: '#0891b2',
  Campus: '#171717',
}

export const categoryColor = (category: string) => CATEGORY_COLORS[category] ?? '#171717'
