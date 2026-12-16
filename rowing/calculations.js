// this file holds the math calculations (in functions) for planner.html

// race planning constants
const SEGMENT_METERS = 500; // 500m per segment
// fastest and slowest split time limits (in seconds)
const MIN_SPLIT = 60;   
const MAX_SPLIT = 300; 
// highest and lowest stroke rate caps
const MIN_RATE = 10;    
const MAX_RATE = 60;

// converts time in minutes : seconds to only seconds
function parseTime(text) {
  const pattern = /^(\d+):([0-5]\d)(\.\d)?$/;
  const match = text.trim().match(pattern);

// if number not in correct format, return NaN
  if (match === null) {
    return NaN; 
  }
  const minutes = Number(match[1]);
  const seconds = Number(match[2]);
  let tenths = 0;

  // reads decimals
  if (match[3] !== undefined) {
    tenths = Number(match[3]); 
  }
  // changes to seconds
  return minutes * 60 + seconds + tenths;
}

// changes seconds to minutes : seconds formatting
function formatTime(totalSeconds) {
  const totalTenths = Math.round(totalSeconds * 10);
  const minutes = Math.floor(totalTenths / 600);
  const leftoverTenths = totalTenths - minutes * 600;
  // keeps one decimal place in the seconds 
  let secondsText = (leftoverTenths / 10).toFixed(1);
  // adds zero in front when seconds under 10
  if (leftoverTenths < 100) {
    secondsText = "0" + secondsText; 
  }
  // returns properly formatted time
  return minutes + ":" + secondsText;
}

// checks for only whole numbers
function parseWholeNumber(text) {
  const trimmed = text.trim();
  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed);
  }
  return NaN; // return NaN if not a whole number 
}

// checks if split is within valid range
function isValidSplit(splitSeconds) {
  return typeof splitSeconds === "number" &&
    splitSeconds >= MIN_SPLIT && splitSeconds <= MAX_SPLIT;
}

// checks if split is within valid range
function isValidRate(rateSPM) {
  return Number.isInteger(rateSPM) && rateSPM >= MIN_RATE && rateSPM <= MAX_RATE;
}

// checks if race segment has valid info
function validateSegment(segment, expectedIndex) {
  if (segment === null || typeof segment !== "object") {
    return false;
  }
  return segment.index === expectedIndex &&
    segment.distanceMeters === SEGMENT_METERS &&
    isValidSplit(segment.splitSeconds) &&
    isValidRate(segment.rateSPM);
}

// functions for rowing calculations

// converts split --> watts (Concept2 formula)
function splitToWatts(splitSeconds) {
  const secondsPerMeter = splitSeconds / 500;
  return 2.8 / Math.pow(secondsPerMeter, 3);
}

// converts watts --> split 
function powerToSplit(watts) {
  return 500 * Math.cbrt(2.8 / watts);
}

// calculates time to complete a single segment
function segmentDuration(segment) {
  return segment.splitSeconds * segment.distanceMeters / 500;
}

// functions for race segment feature

// creates race plan with distance, goal time, & pacing strategy
function generateSegments(distanceMeters, targetSeconds, strategy, baseRate) {
  const count = distanceMeters / SEGMENT_METERS; // calculates how many 500m segments in race
  const baseSplit = targetSeconds / count; // calculates avg split needed
  const offsets = []; // stores pacing adjustments for each segment
  for (let i = 0; i < count; i++) {
    switch (strategy) {
      // even-splitting strategy
      case "even":
        offsets.push(0);
        break;
      // negative-splitting (gets faster) strategy
      case "negative":
        offsets.push(3 * (count - 1 - 2 * i) / (count - 1));
        break;
      // strong start, settling, strong end strategy
      case "fast-start-finish":
        if (i === 0) {
          offsets.push(-2);
        } else if (i === count - 1) {
          offsets.push(-3);
        } else {
          offsets.push(1);
        }
        break;
      default: // if strategy not recognized, return null
        return null; 
    }
  }
  // find avg pacing adjustment
  let offsetSum = 0;
  for (let i = 0; i < count; i++) {
    offsetSum = offsetSum + offsets[i];
  }
  const meanOffset = offsetSum / count;
  // builds race segments 
  const segments = [];
  for (let i = 0; i < count; i++) {
    // adjusts avg split according to race strategy
    const split = baseSplit + offsets[i] - meanOffset;
    // if segment has invalid split, stop
    if (!isValidSplit(split)) {
      return null; 
    }
    // updates segment array info
    segments.push({
      index: i,
      distanceMeters: SEGMENT_METERS,
      splitSeconds: split,
      rateSPM: baseRate
    });
  }
  return segments;
}
// analyzes race plan 

// object that contains function to analyze segments
const planAnalyzer = {
  summarize: function (segments) {
    let totalSeconds = 0;
    let totalMeters = 0;
    let fastest = segments[0];
    // adds up time and distance of every segment
    // keeps track of the fastest segment
    for (let i = 0; i < segments.length; i++) {
      totalSeconds = totalSeconds + segmentDuration(segments[i]);
      totalMeters = totalMeters + segments[i].distanceMeters;
      if (segments[i].splitSeconds < fastest.splitSeconds) {
        fastest = segments[i];
      }
    }

    // finds all segments that share the fastest split
    const tiedSegments = segments.filter(function (segment) {
      return segment.splitSeconds === fastest.splitSeconds;
    });
    // returns full race plan strategy
    return {
      totalSeconds: totalSeconds,
      averageSplit: 500 * totalSeconds / totalMeters,
      fastest: fastest,
      tiedCount: tiedSegments.length
    };
  }
};

// goal comparison
// compares the projected finish time with the user's goal time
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