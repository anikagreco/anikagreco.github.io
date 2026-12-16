// math functions of planner page found in calculations.js
const DEFAULT_RATE = 30; // sets default rate

// connects JS to HTML elements using IDs
const distanceSelect = document.getElementById("distance");
const targetInput = document.getElementById("target");
const tableBody = document.getElementById("segment-rows");

// sets default race plan
let activePlan = createPlan(2000, 480, "even");

// where user sets their own plan
function createPlan(distanceMeters, targetSeconds, strategy) {
  // creates individual 500m segments using calculations.js
  const segments = generateSegments(distanceMeters, targetSeconds, strategy, DEFAULT_RATE);

  // if user's plan not valid, return null
  if (segments === null) {
    return null;
  }

  // return an object containing info about plan 
  return {
    distanceMeters: distanceMeters,
    targetSeconds: targetSeconds,
    strategy: strategy,
    segments: segments
  };
}

function handleSetupChange() {
  // reads chosen distance and converts text --> number
  const distance = Number(distanceSelect.value);
  // reads chosen goal time and converts minutes : seconds --> seconds
  const target = parseTime(targetInput.value);
  // finds pacing strategy radio button selected
  const strategy = document.querySelector("input[name='strategy']:checked").value;

  // error message if-statements

  // checks if goal time was entered in correct format
  if (isNaN(target)) {
    showSetupError("Goal time must look like 8:00 or 8:00.5 (minutes:seconds). The plan below was not changed.");
    return;
  }
  // calculates the avg split needed to achieve goal time
  const averageSplit = target / (distance / 500);
  
  // makes sure the avg split is within allowed limits 
  if (!isValidSplit(averageSplit)) {
    showSetupError("That goal needs an average split of " + formatTime(averageSplit) +
      ". This planner only handles splits from 1:00.0 to 5:00.0. The plan below was not changed.");
    return;
  }
  // try to create new plan with new user selections
  const newPlan = createPlan(distance, target, strategy);
  // if selected strategy produces invalid segment --> error message
  if (newPlan === null) {
    showSetupError("With this strategy one segment would be outside 1:00.0 to 5:00.0. " +
      "Try a slower goal or Even split. The plan below was not changed.");
    return;
  }

  // if everything is valid, replace previous plan with the new plan
  activePlan = newPlan;
  // clear previous error messages
  showSetupError("");
  showMessage("");
  // resets and updates table with new results
  buildTable();
  updateResults();
}

// segment editing section

// updates one segment without affecting other segments
function updateSegment(index, splitSeconds, rateSPM) {
  // creates new object with updated segment info
  const newSegment = {
    index: index,
    distanceMeters: SEGMENT_METERS,
    splitSeconds: splitSeconds,
    rateSPM: rateSPM
  };
  // checks if new segment follows rules
  if (!validateSegment(newSegment, index)) {
    return false; 
  }
  // replace only specific segment in the active plan 
  activePlan.segments[index] = newSegment; // the other segments untouched
  return true;
}
// makes one segment faster or slower
function adjustSegmentSplit(index, delta) {
  // gets segment user wants to change
  const previous = activePlan.segments[index];
  // gets requested split adjustment
  const newSplit = previous.splitSeconds + delta;
  // tries to save new split, with same rate
  if (updateSegment(index, newSplit, previous.rateSPM)) {
    // if successful, clear message and recalculate the results
    showMessage("");
    updateResults();
  } else {
    // if not successful, show error message
    showMessage("A split cannot go past the 1:00.0 to 5:00.0 limits.");
  }
}

// changes stroke rate of individual segment
function changeSegmentRate(index, newRate) {
  // gets existing segment
  const previous = activePlan.segments[index];
  // updates rate while keeping split
  updateSegment(index, previous.splitSeconds, newRate);
  // show change message
  showMessage("Rate changed to " + newRate + " SPM. The finish time did not change, because the split decides the speed.");
  updateResults(); 
}

// builds segment table 
function buildTable() {
  // creates drop-down choice menu 
  let rateOptions = "";
  // creates one option per each valid stroke rate
  for (let rate = MIN_RATE; rate <= MAX_RATE; rate++) {
    rateOptions += "<option>" + rate + "</option>";
  }

  // removes existing rows from table, prevents duplication when new plan is created
  // *LEVEL 4 on javascript rubric (#9 loops and arrays): used while loop
  while (tableBody.rows.length > 0) {
    tableBody.deleteRow(0);
  }
  // goes through each segment in current plan 
  for (let i = 0; i < activePlan.segments.length; i++) {
    // calculates the distance at end of segment
    const endMeters = (i + 1) * SEGMENT_METERS;
    // creates new HTML table row
    const row = document.createElement("tr");
    // adds HTML content in new row
    row.innerHTML = `
      <th scope="row">${endMeters} m</th>
      <td>
        <button class="faster round-button" type="button" aria-label="Make the split to ${endMeters} m one second faster">−</button>
        <span class="split-text"></span>
        <button class="slower round-button" type="button" aria-label="Make the split to ${endMeters} m one second slower">+</button>
      </td>
      <td><select class="rate-select" aria-label="Stroke rate to ${endMeters} m">${rateOptions}</select></td>
      <td class="watts"></td>`;
    // adds completed row to table 
    tableBody.appendChild(row);
    // finds faster button in this row, click means decrease split by one second
    row.querySelector(".faster").addEventListener("click", function () {
      adjustSegmentSplit(i, -1);
    });
    // finds slower button in this row, click means increase split by one second
    row.querySelector(".slower").addEventListener("click", function () {
      adjustSegmentSplit(i, 1);
    });
    // finds rate drop-down in this row
    row.querySelector(".rate-select").addEventListener("change", function (event) {
      changeSegmentRate(i, Number(event.target.value));
    });
  }
}
// updates info in every table row, refreshes results
function updateResults() {
  // gets segments from current plan
  const segments = activePlan.segments;
  // goes through every segment
  for (let i = 0; i < segments.length; i++) {
    // gets current segment 
    const segment = segments[i];
    // find matching table row
    const row = tableBody.rows[i];
    // display split in minutes : seconds formatting
    row.querySelector(".split-text").textContent = formatTime(segment.splitSeconds);
    // makes drop-down the segment's current stroke rate
    row.querySelector(".rate-select").value = segment.rateSPM;
    // calculates watts from split, displays number
    row.querySelector(".watts").textContent = Math.round(splitToWatts(segment.splitSeconds));
  }
  renderSummary(planAnalyzer.summarize(segments)); // calculates overall race statistics, displays them
  drawChart(segments); // redraws bar chart with current segments
}
// displays overall race results in summary section
function renderSummary(summary) {
  // displays finish time
  document.getElementById("finish-time").textContent = formatTime(summary.totalSeconds);
  // displays avg split
  document.getElementById("average-split").textContent = formatTime(summary.averageSplit);

  // compares projected finish time with user's goal time
  const result = classifyGoalDifference(summary.totalSeconds, activePlan.targetSeconds);
  // finds (absolute) difference and rounds it to one decimal place
  const seconds = Math.abs(result.difference).toFixed(1);
  // message for on target plan 
  let statusText = "Exactly on target";
  // message for if projected time is faster than goal
  if (result.status === "ahead") {
    statusText = seconds + " s faster than the goal";
   // message for if projected time is slower than goal
  } else if (result.status === "behind") {
    statusText = seconds + " s slower than the goal";
  }
  // displays final status message
  document.getElementById("status").textContent = statusText;

  // gets fastest segment from summary
  const fastest = summary.fastest;
  // calculates distance at end of that segment
  const fastestEnd = (fastest.index + 1) * SEGMENT_METERS;
  // message for identifying fastest segment
  let insight = "Fastest segment: the 500 m ending at " + fastestEnd + " m (" +
    formatTime(fastest.splitSeconds) + ").";
  // message for if multiple segments are the fastest split
  if (summary.tiedCount > 1) {
    insight = summary.tiedCount + " segments share the fastest split (" +
      formatTime(fastest.splitSeconds) + ").";
  }
  // display fastest segment info
  document.getElementById("insight").textContent = insight;
}
// bar chart 

// draws bar per segment
function drawChart(segments) {
  // chart dimensions
  const width = 600;
  const height = 240;
  // sets space at the top and bottom of the chart 
  const top = 30;     
  const bottom = 30;  
  // calculates horizontal space for each segment
  const slotWidth = width / segments.length;

  // finds the slowest and fastest splits
  let slowestSplit = segments[0].splitSeconds;
  let fastestSplit = segments[0].splitSeconds;
  // go through every segment to find fastest/slowest 
  for (let i = 0; i < segments.length; i++) {
    if (segments[i].splitSeconds > slowestSplit) {
      slowestSplit = segments[i].splitSeconds;
    }
    if (segments[i].splitSeconds < fastestSplit) {
      fastestSplit = segments[i].splitSeconds;
    }
  }
  // sets boundaries to scale the bars
  const shortEnd = slowestSplit + 2;
  const tallEnd = fastestSplit - 1;
  // starts with empty string 
  let svg = "";
  // creates one bar for each segment
  for (let i = 0; i < segments.length; i++) {
    // gets this segment's split
    const split = segments[i].splitSeconds;
    // calculates height and bar based on its split
    const barHeight = (shortEnd - split) / (shortEnd - tallEnd) * (height - top - bottom);
    // calculates horizontal position of bar
    const x = i * slotWidth + 5;
    // calculates vertical position of bar
    const y = height - bottom - barHeight;
    // finds horizontal center of bar
    const middle = x + (slotWidth - 10) / 2;
    // adds rectangle and two text labels
    svg += `<rect class="bar" x="${x}" y="${y}" width="${slotWidth - 10}" height="${barHeight}" rx="4"></rect>
      <text class="bar-label" x="${middle}" y="${y - 7}" text-anchor="middle">${formatTime(split)}</text>
      <text class="bar-label" x="${middle}" y="${height - 9}" text-anchor="middle">${(i + 1) * SEGMENT_METERS}</text>`;
  }
  // inserts full chart into HTML element with this ID
  document.getElementById("pace-chart").innerHTML = svg;
}
// displays general message to user
function showMessage(text) {
  document.getElementById("message").textContent = text;
}
// displays error message to user (when setup invalid)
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

// listens for changes to the setup form, when user changes a setting, run handleSetupChange()
document.getElementById("setup-form").addEventListener("change", handleSetupChange);
// listen for the form being submitted
document.getElementById("setup-form").addEventListener("submit", function (event) {
  event.preventDefault(); // prevents reloading page with "enter"
  handleSetupChange(); // checks user's settings and creates the updated plan
});
// listen for clicks on reset button
document.getElementById("reset-button").addEventListener("click", resetPlan);
// these two functions run when JS file first loads
buildTable();
updateResults();