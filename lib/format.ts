/** "42 soat 10 daq" — TZ reyting / profil. */
export function formatHoursMinutes(totalSeconds: number): string {
    const sec = Math.max(0, Math.floor(totalSeconds || 0));
    const hours = Math.floor(sec / 3600);
    const minutes = Math.floor((sec % 3600) / 60);
    return `${hours} soat ${minutes} daq`;
}

export function timeOfDayGreeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Xayrli tong';
    if (h < 18) return 'Xayrli kun';
    return 'Xayrli kech';
}

export function firstName(full?: string | null): string {
    return (full || '').trim().split(/\s+/)[0] || '';
}
