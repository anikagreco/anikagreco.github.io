function setup() {
  createCanvas(500, 500);
}
let snowman1 = {
  x: 100,
  y: 200,
  color: "lavender"
}; 

let snowman2 = {
  x: 250,
  y: 200, 
  color: "lightblue"
};

let snowman3 = {
  x: 400, 
  y: 200,
  color: "pink"
};

function snowman(sticker){
  fill(sticker.color);
  circle(sticker.x, sticker.y, 50);
  circle(sticker.x, sticker.y + 60, 70);
  circle(sticker.x, sticker.y + 140, 90);
  rect(sticker.x - 25, sticker.y - 30, 50, 10);
  rect(sticker.x - 17.5, sticker.y - 70, 35, 40);
  circle(sticker.x - 10, sticker.y - 5, 5);
  circle(sticker.x + 9, sticker.y - 5, 5);
  rect(sticker.x - 10, sticker.y + 10, 20, 4);
  drawNose(sticker);
  
}
function drawNose(sticker) {
  fill("orange");
  circle(sticker.x + 0.5, sticker.y + 3, 10);
}
function draw() {
  background(220);
  snowman(snowman1);
  snowman(snowman2);
  snowman(snowman3);
  

}