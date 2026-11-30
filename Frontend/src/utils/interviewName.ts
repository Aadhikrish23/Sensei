// "general" or "Behavioral" as stored, shown as "General interview".
export const interviewName = (category: string) =>
  `${category.charAt(0).toUpperCase()}${category.slice(1)} interview`;
