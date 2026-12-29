const minutesPerDay = 1440;
const millisecondsPerDay = 86_400_000;
const radiansPerDegree = Math.PI / 180;
const nycLatitude = 40.7128 * radiansPerDegree;
const nycLongitude = -74.006;

export function nycSolarElevation(now: Date) {
  // NOAA solar position equations. Starting from UTC makes the result independent of the visitor's time zone and DST.
  // https://gml.noaa.gov/grad/solcalc/solareqns.PDF
  const year = now.getUTCFullYear();
  const yearStart = Date.UTC(year, 0, 1);
  const daysInYear = (Date.UTC(year + 1, 0, 1) - yearStart) / millisecondsPerDay;
  const elapsedDays = (now.getTime() - yearStart) / millisecondsPerDay;
  const utcMinutes = (elapsedDays % 1) * minutesPerDay;
  const yearAngle = 2 * Math.PI * (elapsedDays - 0.5) / daysInYear;
  const sin = Math.sin(yearAngle);
  const cos = Math.cos(yearAngle);
  const sin2 = Math.sin(2 * yearAngle);
  const cos2 = Math.cos(2 * yearAngle);
  const timeCorrection = 229.18 * (0.000075 + 0.001868 * cos - 0.032077 * sin - 0.014615 * cos2 - 0.040849 * sin2);
  const declination = 0.006918 - 0.399912 * cos + 0.070257 * sin - 0.006758 * cos2 + 0.000907 * sin2
    - 0.002697 * Math.cos(3 * yearAngle) + 0.00148 * Math.sin(3 * yearAngle);
  const hourAngle = ((utcMinutes + timeCorrection + 4 * nycLongitude) / 4 - 180) * radiansPerDegree;
  const elevationSine = Math.sin(nycLatitude) * Math.sin(declination)
    + Math.cos(nycLatitude) * Math.cos(declination) * Math.cos(hourAngle);
  return Math.asin(elevationSine) / radiansPerDegree;
}
