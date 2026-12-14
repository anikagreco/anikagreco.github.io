const DEFAULT_RATE = 30;

const distanceSelect = document.getElementById("distance");
const targetInput = document.getElementById("target");
const tableBody = document.getElementById("segment-rows");

let activePlan = createPlan(2000, 480, "even");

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

  activePlan = newPlan;
  showSetupError("");
  buildTable();
  updateResults();
}

function buildTable() {
  tableBody.innerHTML = ""; 

  for (let i = 0; i < activePlan.segments.length; i++) {
    const endMeters = (i + 1) * SEGMENT_METERS;

    const row = document.createElement("tr");
    row.innerHTML = `
      <th scope="row">${endMeters} m</th>
      <td><span class="split-text"></span></td>
      <td class="rate-text"></td>
      <td class="watts"></td>`;
    tableBody.appendChild(row);
  }
}

function updateResults() {
  const segments = activePlan.segments;

  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const row = tableBody.rows[i];
    row.querySelector(".split-text").textContent = formatTime(segment.splitSeconds);
    row.querySelector(".rate-text").textContent = segment.rateSPM;
    row.querySelector(".watts").textContent = Math.round(splitToWatts(segment.splitSeconds));
  }

  renderSummary(planAnalyzer.summarize(segments));
}

function renderSummary(summary) {
  document.getElementById("finish-time").textContent = formatTime(summary.totalSeconds);
  document.getElementById("average-split").textContent = formatTime(summary.averageSplit);

  const result = classifyGoalDifference(summary.totalSeconds, activePlan.targetSeconds);
  const seconds = Math.abs(result.difference).toFixed(1);
  let statusText = "Exactly on target";
  if (result.status === "ahead") {
    statusText = seconds + " s faster than the goal";
  } else if (result.status === "behind") {
    statusText = seconds + " s slower than the goal";
  }
  document.getElementById("status").textContent = statusText;
}

function showSetupError(text) {
  document.getElementById("setup-error").textContent = text;
}

document.getElementById("setup-form").addEventListener("change", handleSetupChange);
document.getElementById("setup-form").addEventListener("submit", function (event) {
  event.preventDefault(); 
  handleSetupChange();
});

buildTable();
updateResults();