const SEGMENT_METERS = 500;
const MIN_SPLIT = 60;   
const MAX_SPLIT = 300; 
const MIN_RATE = 10;    
const MAX_RATE = 60;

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

function isValidSplit(splitSeconds) {
  return typeof splitSeconds === "number" &&
    splitSeconds >= MIN_SPLIT && splitSeconds <= MAX_SPLIT;
}

function isValidRate(rateSPM) {
  return Number.isInteger(rateSPM) && rateSPM >= MIN_RATE && rateSPM <= MAX_RATE;
}

function validateSegment(segment, expectedIndex) {
  if (segment === null || typeof segment !== "object") {
    return false;
  }
  return segment.index === expectedIndex &&
    segment.distanceMeters === SEGMENT_METERS &&
    isValidSplit(segment.splitSeconds) &&
    isValidRate(segment.rateSPM);
}

function splitToWatts(splitSeconds) {
  const secondsPerMeter = splitSeconds / 500;
  return 2.8 / Math.pow(secondsPerMeter, 3);
}

function powerToSplit(watts) {
  return 500 * Math.cbrt(2.8 / watts);
}

function segmentDuration(segment) {
  return segment.splitSeconds * segment.distanceMeters / 500;
}

function generateSegments(distanceMeters, targetSeconds, strategy, baseRate) {
  const count = distanceMeters / SEGMENT_METERS;
  const baseSplit = targetSeconds / count; // the average split we need

  const offsets = [];
  for (let i = 0; i < count; i++) {
    switch (strategy) {
      case "even":
        offsets.push(0);
        break;
      case "negative":
        offsets.push(3 * (count - 1 - 2 * i) / (count - 1));
        break;
      case "fast-start-finish":
        if (i === 0) {
          offsets.push(-2);
        } else if (i === count - 1) {
          offsets.push(-3);
        } else {
          offsets.push(1);
        }
        break;
      default:
        return null; 
    }
  }
  let offsetSum = 0;
  for (let i = 0; i < count; i++) {
    offsetSum = offsetSum + offsets[i];
  }
  const meanOffset = offsetSum / count;

  const segments = [];
  for (let i = 0; i < count; i++) {
    const split = baseSplit + offsets[i] - meanOffset;
    if (!isValidSplit(split)) {
      return null; 
    }
    segments.push({
      index: i,
      distanceMeters: SEGMENT_METERS,
      splitSeconds: split,
      rateSPM: baseRate
    });
  }
  return segments;
}
const planAnalyzer = {
  summarize: function (segments) {
    let totalSeconds = 0;
    let totalMeters = 0;
    let fastest = segments[0];
    for (let i = 0; i < segments.length; i++) {
      totalSeconds = totalSeconds + segmentDuration(segments[i]);
      totalMeters = totalMeters + segments[i].distanceMeters;
      if (segments[i].splitSeconds < fastest.splitSeconds) {
        fastest = segments[i];
      }
    }

    const tiedSegments = segments.filter(function (segment) {
      return segment.splitSeconds === fastest.splitSeconds;
    });

    return {
      totalSeconds: totalSeconds,
      averageSplit: 500 * totalSeconds / totalMeters,
      fastest: fastest,
      tiedCount: tiedSegments.length
    };
  }
};

function classifyGoalDifference(projectedSeconds, targetSeconds) {
  const difference = projectedSeconds - targetSeconds;
  let status = "on-target";
  if (difference < -(0.05 + 1e-9)) {
    status = "ahead";
  } else if (difference > 0.05 + 1e-9) {
    status = "behind";
  }
  return { status: status, difference: difference };
}