// math functions of planner page found in calculations.js

// connects JS to HTML elements using IDs
const distanceSelect = document.getElementById("distance");
const targetInput = document.getElementById("target");
const strategySelect = document.getElementById("strategy");
const tableBody = document.getElementById("segment-rows");

// sets default race plan
let activePlan = createPlan(2000, 480, "even");

// where user sets their own plan
function createPlan(distanceMeters, targetSeconds, strategy) {
  // creates individual 500m segments using calculations.js
  let segments = generateSegments(distanceMeters, targetSeconds, strategy);

  // if user's plan not valid, return null
  if (segments === null) {
    return null;
  }

  // return an object containing info about plan 
  return {
    targetSeconds: targetSeconds,
    segments: segments
  };
}

function handleSetupChange() {
  // reads chosen distance and converts text --> number
  let distance = Number(distanceSelect.value);
  // reads chosen goal time and converts minutes : seconds --> seconds
  let target = parseTime(targetInput.value);
  // reads chosen pacing strategy
  let strategy = strategySelect.value;

  // error message if-statements

  // checks if goal time was entered in correct format
  if (isNaN(target)) {
    showSetupError("Goal time must look like 8:00 or 8:00.5 (minutes:seconds). The plan below was not changed.");
    return;
  }
  // try to create new plan with new user selections
  let newPlan = createPlan(distance, target, strategy);
  // if any segment has an invalid split --> error message
  if (newPlan === null) {
    showSetupError("This goal needs a split outside 1:00.0 to 5:00.0. " +
      "Try another goal time or Even split. The plan below was not changed.");
    return;
  }

  // if everything is valid, replace previous plan with the new plan
  activePlan = newPlan;
  // clear previous error messages
  showSetupError("");
  showMessage("");
  // shows the new plan
  updateResults();
}

// segment editing section

// makes one segment faster or slower
function adjustSegmentSplit(index, delta) {
  // makes the new split from the previous split
  let newSplit = activePlan.segments[index].splitSeconds + delta;
  // checks if new split is within the limits
  if (!isValidSplit(newSplit)) {
    showMessage("A split cannot go past the 1:00.0 to 5:00.0 limits.");
    return;
  }
  // replaces only this segment in the active plan
  activePlan.segments[index] = { index: index, splitSeconds: newSplit };
  showMessage("");
  updateResults();
}

// builds segment table 
function buildTable() {
  // removes existing rows from table, prevents duplication when new plan is created
  // *LEVEL 4 on javascript rubric (#9 loops and arrays): used while loop
  while (tableBody.rows.length > 0) {
    tableBody.deleteRow(0);
  }
  // goes through each segment in current plan 
  for (let i = 0; i < activePlan.segments.length; i++) {
    // gets current segment
    let segment = activePlan.segments[i];
    // calculates the distance at end of segment
    let endMeters = (i + 1) * SEGMENT_METERS;
    // adds one row to the table
    // each button runs a function with the row number i
    tableBody.innerHTML += `
      <tr>
        <th scope="row">${endMeters} m</th>
        <td>
          <button class="round-button" type="button" onclick="adjustSegmentSplit(${i}, -1)" aria-label="Make the split to ${endMeters} m one second faster">−</button>
          <span class="split-text">${formatTime(segment.splitSeconds)}</span>
          <button class="round-button" type="button" onclick="adjustSegmentSplit(${i}, 1)" aria-label="Make the split to ${endMeters} m one second slower">+</button>
        </td>
        <td>${Math.round(splitToWatts(segment.splitSeconds))}</td>
      </tr>`;
  }
}
// shows the current plan: table, summary and chart
function updateResults() {
  buildTable(); // builds the table again with the current numbers
  renderSummary(planAnalyzer.summarize(activePlan.segments)); // calculates overall race statistics, displays them
  drawChart(activePlan.segments); // redraws bar chart with current segments
}
// displays overall race results in summary section
function renderSummary(summary) {
  // displays finish time
  document.getElementById("finish-time").textContent = formatTime(summary.totalSeconds);
  // displays avg split
  document.getElementById("average-split").textContent = formatTime(summary.averageSplit);

  // compares projected finish time with user's goal time
  let difference = summary.totalSeconds - activePlan.targetSeconds;
  let statusText = "Exactly on target";
  // message for if projected time is faster or slower than goal
  if (difference < -0.05) {
    statusText = (-difference).toFixed(1) + " s faster than the goal";
  } else if (difference > 0.05) {
    statusText = difference.toFixed(1) + " s slower than the goal";
  }
  // displays final status message
  document.getElementById("status").textContent = statusText;

  // gets fastest segment from summary
  let fastest = summary.fastest;
  // calculates distance at end of that segment
  let fastestEnd = (fastest.index + 1) * SEGMENT_METERS;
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
// *LEVEL 4 on javascript rubric (#6 interaction and feedback): made the chart with SVG
function drawChart(segments) {
  // chart dimensions
  let width = 600;
  let height = 240;
  // sets space at the bottom of the chart 
  let bottom = 30;  
  // calculates horizontal space for each segment
  let slotWidth = width / segments.length;

  // finds the slowest split
  let slowestSplit = segments[0].splitSeconds;
  // go through every segment to find slowest 
  for (let i = 0; i < segments.length; i++) {
    if (segments[i].splitSeconds > slowestSplit) {
      slowestSplit = segments[i].splitSeconds;
    }
  }
  // starts with empty string 
  let svg = "";
  // creates one bar for each segment
  for (let i = 0; i < segments.length; i++) {
    // gets this segment's split
    let split = segments[i].splitSeconds;
    // slowest bar is 60 tall, every second faster adds 10
    let barHeight = 60 + (slowestSplit - split) * 10;
    // stops bar from going off the top of the chart
    if (barHeight > 180) {
      barHeight = 180;
    }
    // calculates horizontal position of bar
    let x = i * slotWidth + 5;
    // calculates vertical position of bar
    let y = height - bottom - barHeight;
    // finds horizontal center of bar
    let middle = x + (slotWidth - 10) / 2;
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
  strategySelect.value = "even";
  handleSetupChange(); // builds the plan from the settings above
  showMessage("Plan reset to the starting example.");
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
// this function runs when JS file first loads
updateResults();