function parseTime(text) {
  const pattern = /^(\d+):([0-5]\d)(\.\d)?$/;
  const match = text.trim().match(pattern);
  if (match === null) {
    return NaN;
  }
  const minutes = Number(match[1]);
  const seconds = Number(match[2]);
  let tenths = 0;
  if (match[3] !== undefined) {
    tenths = Number(match[3]);
  }
  return minutes * 60 + seconds + tenths;
}

function formatTime(totalSeconds) {
  const totalTenths = Math.round(totalSeconds * 10);
  const minutes = Math.floor(totalTenths / 600);
  const leftoverTenths = totalTenths - minutes * 600;
  let secondsText = (leftoverTenths / 10).toFixed(1);
  if (leftoverTenths < 100) {
    secondsText = "0" + secondsText;
  }
  return minutes + ":" + secondsText;
}

function parseWholeNumber(text) {
  const trimmed = text.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  return NaN;
}

function splitToWatts(splitSeconds) {
  const secondsPerMeter = splitSeconds / 500;
  return 2.8 / Math.pow(secondsPerMeter, 3);
}

function powerToSplit(watts) {
  return 500 * Math.cbrt(2.8 / watts);
}