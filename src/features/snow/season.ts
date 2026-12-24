/** 1 December to 6 January, by the device's clock: snow, and Rad's hat. */
export const snowSeason = (d = new Date()) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
/** 18 to 26 December: the homepage's card. */
export const christmas = (d = new Date()) => d.getMonth() === 11 && d.getDate() >= 18 && d.getDate() <= 26;
