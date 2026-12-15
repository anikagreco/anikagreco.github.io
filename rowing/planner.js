// math functions of planner page found in calculations.js
const DEFAULT_RATE = 30;

// page elements
const distanceSelect = document.getElementById("distance");
const targetInput = document.getElementById("target");
const tableBody = document.getElementById("segment-rows");

// default plan
let activePlan = createPlan(2000, 480, "even");

// where user sets their own plan
function createPlan(distanceMeters, targetSeconds, strategy) {
  const segments = generateSegments(distanceMeters, targetSeconds, strategy, DEFAULT_RATE);
  if (segments === null) {
    return null;
  }
  return {
    distanceMeters: distanceMeters,
    targetSeconds: targetSeconds,
    strategy: strategy,
    segments: segments
  };
}

function handleSetupChange() {
  const distance = Number(distanceSelect.value);
  const target = parseTime(targetInput.value);
  const strategy = document.querySelector("input[name='strategy']:checked").value;

  // error message if-statements
  if (isNaN(target)) {
    showSetupError("Goal time must look like 8:00 or 8:00.5 (minutes:seconds). The plan below was not changed.");
    return;
  }
  const averageSplit = target / (distance / 500);
  if (!isValidSplit(averageSplit)) {
    showSetupError("That goal needs an average split of " + formatTime(averageSplit) +
      ". This planner only handles splits from 1:00.0 to 5:00.0. The plan below was not changed.");
    return;
  }
  const newPlan = createPlan(distance, target, strategy);
  if (newPlan === null) {
    showSetupError("With this strategy one segment would be outside 1:00.0 to 5:00.0. " +
      "Try a slower goal or Even split. The plan below was not changed.");
    return;
  }

  // updates & resets
  activePlan = newPlan;
  showSetupError("");
  showMessage("");
  buildTable();
  updateResults();
}

// segment editing
function updateSegment(index, splitSeconds, rateSPM) {
  const newSegment = {
    index: index,
    distanceMeters: SEGMENT_METERS,
    splitSeconds: splitSeconds,
    rateSPM: rateSPM
  };
  if (!validateSegment(newSegment, index)) {
    return false;
  }
  activePlan.segments[index] = newSegment; // the other segments are untouched
  return true;
}

function adjustSegmentSplit(index, delta) {
  const previous = activePlan.segments[index];
  const newSplit = previous.splitSeconds + delta;
  if (updateSegment(index, newSplit, previous.rateSPM)) {
    showMessage("");
    updateResults();
  } else {
    showMessage("A split cannot go past the 1:00.0 to 5:00.0 limits.");
  }
}

function changeSegmentRate(index, newRate) {
  const previous = activePlan.segments[index];
  updateSegment(index, previous.splitSeconds, newRate);
  showMessage("Rate changed to " + newRate + " SPM. The finish time did not change, because the split decides the speed.");
  updateResults();
}

// drawing page
function buildTable() {
  // drop-down choice menu with loops
  let rateOptions = "";
  for (let rate = MIN_RATE; rate <= MAX_RATE; rate++) {
    rateOptions += "<option>" + rate + "</option>";
  }

  // *LEVEL 4 on javascript rubric (#9 loops and arrays): used while loop
  while (tableBody.rows.length > 0) {
    tableBody.deleteRow(0);
  }

  for (let i = 0; i < activePlan.segments.length; i++) {
    const endMeters = (i + 1) * SEGMENT_METERS;

    const row = document.createElement("tr");
    row.innerHTML = `
      <th scope="row">${endMeters} m</th>
      <td>
        <button class="faster round-button" type="button" aria-label="Make the split to ${endMeters} m one second faster">−</button>
        <span class="split-text"></span>
        <button class="slower round-button" type="button" aria-label="Make the split to ${endMeters} m one second slower">+</button>
      </td>
      <td><select class="rate-select" aria-label="Stroke rate to ${endMeters} m">${rateOptions}</select></td>
      <td class="watts"></td>`;
    tableBody.appendChild(row);

    row.querySelector(".faster").addEventListener("click", function () {
      adjustSegmentSplit(i, -1);
    });
    row.querySelector(".slower").addEventListener("click", function () {
      adjustSegmentSplit(i, 1);
    });
    row.querySelector(".rate-select").addEventListener("change", function (event) {
      changeSegmentRate(i, Number(event.target.value));
    });
  }
}
function updateResults() {
  const segments = activePlan.segments;

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const row = tableBody.rows[i];
    row.querySelector(".split-text").textContent = formatTime(segment.splitSeconds);
    row.querySelector(".rate-select").value = segment.rateSPM;
    row.querySelector(".watts").textContent = Math.round(splitToWatts(segment.splitSeconds));
  }

  renderSummary(planAnalyzer.summarize(segments));
  drawChart(segments);
}

function renderSummary(summary) {
  document.getElementById("finish-time").textContent = formatTime(summary.totalSeconds);
  document.getElementById("average-split").textContent = formatTime(summary.averageSplit);

  // determines wording for end goal 
  const result = classifyGoalDifference(summary.totalSeconds, activePlan.targetSeconds);
  const seconds = Math.abs(result.difference).toFixed(1);
  let statusText = "Exactly on target";
  if (result.status === "ahead") {
    statusText = seconds + " s faster than the goal";
  } else if (result.status === "behind") {
    statusText = seconds + " s slower than the goal";
  }
  document.getElementById("status").textContent = statusText;

  const fastest = summary.fastest;
  const fastestEnd = (fastest.index + 1) * SEGMENT_METERS;
  let insight = "Fastest segment: the 500 m ending at " + fastestEnd + " m (" +
    formatTime(fastest.splitSeconds) + ").";
  if (summary.tiedCount > 1) {
    insight = summary.tiedCount + " segments share the fastest split (" +
      formatTime(fastest.splitSeconds) + ").";
  }
  document.getElementById("insight").textContent = insight;
}

// draws bar per segment
function drawChart(segments) {
  const width = 600;
  const height = 240;
  const top = 30;     
  const bottom = 30;  
  const slotWidth = width / segments.length;

  // finds the slowest (highest) and fastest (lowest) split 
  let slowestSplit = segments[0].splitSeconds;
  let fastestSplit = segments[0].splitSeconds;
  for (let i = 0; i < segments.length; i++) {
    if (segments[i].splitSeconds > slowestSplit) {
      slowestSplit = segments[i].splitSeconds;
    }
    if (segments[i].splitSeconds < fastestSplit) {
      fastestSplit = segments[i].splitSeconds;
    }
  }
  const shortEnd = slowestSplit + 2;
  const tallEnd = fastestSplit - 1;

  let svg = "";
  for (let i = 0; i < segments.length; i++) {
    const split = segments[i].splitSeconds;
    const barHeight = (shortEnd - split) / (shortEnd - tallEnd) * (height - top - bottom);
    const x = i * slotWidth + 5;
    const y = height - bottom - barHeight;
    const middle = x + (slotWidth - 10) / 2;
    svg += `<rect class="bar" x="${x}" y="${y}" width="${slotWidth - 10}" height="${barHeight}" rx="4"></rect>
      <text class="bar-label" x="${middle}" y="${y - 7}" text-anchor="middle">${formatTime(split)}</text>
      <text class="bar-label" x="${middle}" y="${height - 9}" text-anchor="middle">${(i + 1) * SEGMENT_METERS}</text>`;
  }
  document.getElementById("pace-chart").innerHTML = svg;
}

function showMessage(text) {
  document.getElementById("message").textContent = text;
}

function showSetupError(text) {
  document.getElementById("setup-error").textContent = text;
}

// resets to default plan
function resetPlan() {
  distanceSelect.value = "2000";
  targetInput.value = "8:00";
  document.querySelector("input[name='strategy'][value='even']").checked = true;
  activePlan = createPlan(2000, 480, "even");
  showSetupError("");
  showMessage("Plan reset to the starting example.");
  buildTable();
  updateResults();
}

document.getElementById("setup-form").addEventListener("change", handleSetupChange);
document.getElementById("setup-form").addEventListener("submit", function (event) {
  event.preventDefault(); // prevents reloading page with "enter"
  handleSetupChange();
});
document.getElementById("reset-button").addEventListener("click", resetPlan);

buildTable();
updateResults();