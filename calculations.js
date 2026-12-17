// this file holds the math calculations (in functions) for planner.html

// *LEVEL 4 on javascript rubric (#7 variables, expressions, and state): used const variable 
// race planning constants
const SEGMENT_METERS = 500; // 500m per segment
// fastest and slowest split time limits (in seconds)
const MIN_SPLIT = 60;   
const MAX_SPLIT = 300; 

// converts time in minutes : seconds to only seconds
function parseTime(text) {
  // splits text at the colon, "8:30" becomes "8" and "30"
  let parts = text.split(":");

  // if not exactly two parts, return NaN
  if (parts.length !== 2) {
    return NaN; 
  }
  let minutes = Number(parts[0]);
  let seconds = Number(parts[1]);

  // if negative or 60 seconds or more, return NaN
  if (minutes < 0 || seconds < 0 || seconds >= 60) {
    return NaN;
  }
  // changes to seconds
  return minutes * 60 + seconds;
}

// changes seconds to minutes : seconds formatting
function formatTime(totalSeconds) {
  // rounds to one decimal place first
  let rounded = Math.round(totalSeconds * 10) / 10;
  let minutes = Math.floor(rounded / 60);
  let seconds = rounded - minutes * 60;
  // keeps one decimal place in the seconds 
  let secondsText = seconds.toFixed(1);
  // adds zero in front when seconds under 10
  if (seconds < 10) {
    secondsText = "0" + secondsText; 
  }
  // returns properly formatted time
  return minutes + ":" + secondsText;
}

// checks if split is within valid range
function isValidSplit(splitSeconds) {
  return splitSeconds >= MIN_SPLIT && splitSeconds <= MAX_SPLIT;
}

// functions for rowing calculations

// converts split --> watts (Concept2 formula)
function splitToWatts(splitSeconds) {
  let secondsPerMeter = splitSeconds / 500;
  return 2.8 / Math.pow(secondsPerMeter, 3);
}

// functions for race segment feature

// creates race plan with distance, goal time, & pacing strategy
function generateSegments(distanceMeters, targetSeconds, strategy) {
  let count = distanceMeters / SEGMENT_METERS; // calculates how many 500m segments in race
  let baseSplit = targetSeconds / count; // calculates avg split needed
  let offsets = []; // stores pacing adjustments for each segment
  let offsetSum = 0; // adds up the adjustments
  for (let i = 0; i < count; i++) {
    // *LEVEL 4 on javascript rubric (#8 decisions): used switch
    switch (strategy) {
      // even-splitting strategy
      case "even":
        offsets.push(0);
        break;
      // negative-splitting (gets faster) strategy
      case "negative":
        // starts 3 seconds slower, drops 6 seconds in equal steps
        offsets.push(3 - 6 * i / (count - 1));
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
    offsetSum = offsetSum + offsets[i];
  }
  // find avg pacing adjustment
  let meanOffset = offsetSum / count;
  // builds race segments 
  let segments = [];
  for (let i = 0; i < count; i++) {
    // adjusts avg split according to race strategy
    let split = baseSplit + offsets[i] - meanOffset;
    // if segment has invalid split, stop
    if (!isValidSplit(split)) {
      return null; 
    }
    // updates segment array info
    segments.push({
      index: i,
      splitSeconds: split
    });
  }
  return segments;
}
// analyzes race plan 

// object that contains function to analyze segments
const planAnalyzer = {
  summarize: function (segments) {
    let totalSeconds = 0;
    let fastest = segments[0];
    // adds up time of every segment, a split is the time for 500m
    // keeps track of the fastest segment
    for (let i = 0; i < segments.length; i++) {
      totalSeconds = totalSeconds + segments[i].splitSeconds;
      if (segments[i].splitSeconds < fastest.splitSeconds) {
        fastest = segments[i];
      }
    }

    // finds all segments that share the fastest split
    // *LEVEL 4 on javascript rubric (#9 loops and arrays): used filter
    // *LEVEL 4 on javascript rubric (#10 functions and objects): passed a function into filter
    let tiedSegments = segments.filter(function (segment) {
      return segment.splitSeconds === fastest.splitSeconds;
    });
    // returns full race plan strategy
    return {
      totalSeconds: totalSeconds,
      averageSplit: totalSeconds / segments.length,
      fastest: fastest,
      tiedCount: tiedSegments.length
    };
  }
};