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

check("formatTime 480", formatTime(480), "8:00.0");
check("formatTime 59.96 carries to 1:00.0", formatTime(59.96), "1:00.0");
check("formatTime 479.96", formatTime(479.96), "8:00.0");
check("formatTime 118.75", formatTime(118.75), "1:58.8");
check("formatTime 119.75", formatTime(119.75), "1:59.8");

check("splitToWatts 120", splitToWatts(120), 202.546296296);
check("splitToWatts 125", splitToWatts(125), 179.2);
check("powerToSplit 179.2", powerToSplit(179.2), 125);
check("powerToSplit 200", powerToSplit(200), 120.5071132);

check("TOTAL failed checks", failed, 0);
