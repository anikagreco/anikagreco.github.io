let passed = 0;
let failed = 0;

function check(name, actual, expected) {
  let ok = actual === expected;
  if (typeof actual === "number" && typeof expected === "number") {
    ok = Math.abs(actual - expected) < 1e-6 || (isNaN(actual) && isNaN(expected));
  }
  if (ok) {
    passed = passed + 1;
  } else {
    failed = failed + 1;
  }
  const line = (ok ? "PASS  " : "FAIL  ") + name + (ok ? "" : "  (got " + actual + ", expected " + expected + ")");
  if (typeof document !== "undefined") {
    const item = document.createElement("li");
    item.textContent = line;
    document.getElementById("results").appendChild(item);
  } else {
    console.log(line);
  }
}

function splitsOf(distance, target, strategy) {
  const segments = generateSegments(distance, target, strategy, 30);
  if (segments === null) {
    return "null";
  }
  const splits = [];
  for (let i = 0; i < segments.length; i++) {
    splits.push(segments[i].splitSeconds);
  }
  return splits.join(",");
}

function totalOf(distance, target, strategy) {
  return planAnalyzer.summarize(generateSegments(distance, target, strategy, 30)).totalSeconds;
}

// Reading times
check("parseTime 8:00", parseTime("8:00"), 480);
check("parseTime with spaces and tenths", parseTime(" 8:00.5 "), 480.5);
check("parseTime rejects 8:60", parseTime("8:60"), NaN);
check("parseTime rejects blank", parseTime(""), NaN);
check("parseTime rejects -1:00", parseTime("-1:00"), NaN);
check("parseTime rejects 8", parseTime("8"), NaN);
check("parseTime rejects 8:00abc", parseTime("8:00abc"), NaN);
check("parseTime rejects 8:00.12", parseTime("8:00.12"), NaN);
check("parseWholeNumber rejects 30.5", parseWholeNumber("30.5"), NaN);
check("parseWholeNumber rejects blank", parseWholeNumber(""), NaN);

// Writing times
check("formatTime 480", formatTime(480), "8:00.0");
check("formatTime 59.96 carries to 1:00.0", formatTime(59.96), "1:00.0");
check("formatTime 479.96", formatTime(479.96), "8:00.0");
check("formatTime 118.75", formatTime(118.75), "1:58.8");
check("formatTime 119.75", formatTime(119.75), "1:59.8");

// Formulas
check("splitToWatts 120", splitToWatts(120), 202.546296296);
check("splitToWatts 125", splitToWatts(125), 179.2);
check("powerToSplit 179.2", powerToSplit(179.2), 125);
check("powerToSplit 200", powerToSplit(200), 120.5071132);
check("segmentDuration 500 m", segmentDuration({ distanceMeters: 500, splitSeconds: 120 }), 120);
check("segmentDuration 250 m", segmentDuration({ distanceMeters: 250, splitSeconds: 120 }), 60);

// Strategies
check("even 2K", splitsOf(2000, 480, "even"), "120,120,120,120");
check("negative 2K", splitsOf(2000, 480, "negative"), "123,121,119,117");
check("fast start/finish 2K", splitsOf(2000, 480, "fast-start-finish"), "118.75,121.75,121.75,117.75");
check("negative 2K total", totalOf(2000, 480, "negative"), 480);
check("fast 2K total", totalOf(2000, 480, "fast-start-finish"), 480);
check("5K has 10 segments", generateSegments(5000, 1200, "even", 30).length, 10);
check("6K has 12 segments", generateSegments(6000, 1440, "even", 30).length, 12);
check("negative 5K total", totalOf(5000, 1200, "negative"), 1200);
check("fast 5K total", totalOf(5000, 1200, "fast-start-finish"), 1200);
check("negative 6K total", totalOf(6000, 1440, "negative"), 1440);
check("fast 6K total", totalOf(6000, 1440, "fast-start-finish"), 1440);
check("even 2K in 4:00 is allowed", splitsOf(2000, 240, "even"), "60,60,60,60");
check("negative 2K in 4:00 is rejected", splitsOf(2000, 240, "negative"), "null");
check("unknown strategy is rejected", splitsOf(2000, 480, "zigzag"), "null");

// Goal status
check("479.9 is ahead", classifyGoalDifference(479.9, 480).status, "ahead");
check("480 is on target", classifyGoalDifference(480, 480).status, "on-target");
check("480.1 is behind", classifyGoalDifference(480.1, 480).status, "behind");
check("479.95 is on target", classifyGoalDifference(479.95, 480).status, "on-target");
check("480.05 is on target", classifyGoalDifference(480.05, 480).status, "on-target");

// Fastest segment
const mixedSplits = [122, 121, 119, 118];
const mixed = [];
for (let i = 0; i < mixedSplits.length; i++) {
  mixed.push({ index: i, distanceMeters: 500, splitSeconds: mixedSplits[i], rateSPM: 30 });
}
check("fastest of 122/121/119/118 is segment 4", planAnalyzer.summarize(mixed).fastest.index, 3);
check("original order is kept", mixed[0].splitSeconds, 122);
const tied = generateSegments(2000, 480, "even", 30);
check("tie picks the first segment", planAnalyzer.summarize(tied).fastest.index, 0);
check("tie counts all four", planAnalyzer.summarize(tied).tiedCount, 4);

check("TOTAL failed checks", failed, 0);