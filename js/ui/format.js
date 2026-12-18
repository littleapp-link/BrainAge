// Seconds shown as m:ss.
export const clock = (seconds        )         => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
