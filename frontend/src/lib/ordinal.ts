// 1 -> "1st", 2 -> "2nd", 11 -> "11th", 23 -> "23rd"
export const ordinal = (n: number) => n + (['st', 'nd', 'rd'][((((n + 90) % 100) - 10) % 10) - 1] || 'th');
