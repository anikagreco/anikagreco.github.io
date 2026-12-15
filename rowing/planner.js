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
  showMessage("");
  buildTable();
  updateResults();
}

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
  activePlan.segments[index] = newSegment;
  return true;
}

  const previous = activePlan.segments[index];
  const newSplit = previous.splitSeconds + delta;
  if (updateSegment(index, newSplit, previous.rateSPM)) {
    showMessage("");
    updateResults();
  } else {
    showMessage("A split cannot go past the 1:00.0 to 5:00.0 limits.");
  }

function changeSegmentRate(index, newRate) {
  const previous = activePlan.segments[index];
  updateSegment(index, previous.splitSeconds, newRate);
  showMessage("Rate changed to " + newRate + " SPM. The finish time did not change, because the split decides the speed.");
  updateResults();
}

function buildTable() {
  let rateOptions = "";
  for (let rate = MIN_RATE; rate <= MAX_RATE; rate++) {
    rateOptions += "<option>" + rate + "</option>";
  }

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

function showMessage(text) {
  document.getElementById("message").textContent = text;
}

function showSetupError(text) {
  document.getElementById("setup-error").textContent = text;
}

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
  event.preventDefault(); 
  handleSetupChange();
});
document.getElementById("reset-button").addEventListener("click", resetPlan);

buildTable();
updateResults();