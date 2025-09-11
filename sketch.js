/********
Ported from the Processing Sketch by
Bárbara Almeida
https://www.openprocessing.org/sketch/296103/
with minor changes

Added: previous/next pattern history (with animations)
Limited history to last 20 patterns
********/

var link;
var nlink;
var pg;
var bgcolor;
var kolam;
var gui_kolam;

var patterns = [];      // array of 2D arrays (history of patterns)
var currentIndex = 0;   // index in patterns for the currently displayed (stable) pattern
var idx;                // animation progress (0..1)

var MAX_HISTORY = 20;   // ✅ limit history size

function setup() {
  createCanvas(windowWidth, windowHeight);
  console.log("Canvas size: " + windowWidth + " x " + windowHeight);

  // make Dat.GUI control
  kolam = new Kolam();
  gui_kolam = new dat.GUI();

  gui_kolam.add(kolam, 'tsize', 30, 60).name('Size').onChange(function() {
    setupTiles();
  });  
  gui_kolam.add(kolam, 'tnumber').name('Tiles').min(3).max(20).step(1).onChange(function() {
    setupTiles();
  });
  gui_kolam.add(kolam, 'rotation').name('Rotation').min(0).max(2*Math.PI).step(QUARTER_PI/4).onChange(function() {
    setupTiles();
  });  

  // Next Pattern button (preserves history)
  kolam.nextPattern = function() {
    configTiles(); 
  };
  gui_kolam.add(kolam, 'nextPattern').name('Next Pattern');

  // Previous Pattern button
  kolam.prevPattern = function() {
    previousPattern();
  };
  gui_kolam.add(kolam, 'prevPattern').name('Previous Pattern');

  bgcolor = color(random(50), random(50), random(50));
  setupTiles();
}

/**/
function draw() {
  // draw tile animation while idx animates from 0 -> 1
  if (idx <= 1) drawTile();

  push();
  translate(width / 2, height / 2);
  rotate(kolam.rotation);
  imageMode(CENTER);
  image(pg, 0, 0);
  pop();
}

/**/
function Kolam() {
  this.tsize = 45;
  this.margin = 5;
  this.tnumber = 5;
  this.refreshRate = 100;
  this.rotation = QUARTER_PI;
}

/**/
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  setupTiles();
}

/* ---------- Pattern / history utilities ---------- */

// create an empty 2D array (size = kolam.tnumber + 1) filled with 1s
function createEmptyPattern() {
  var size = kolam.tnumber + 1;
  var out = [];
  for (var i = 0; i < size; i++) {
    var row = [];
    for (var j = 0; j < size; j++) row.push(1);
    out.push(row);
  }
  return out;
}

// deep copy a 2D array
function deepCopy2D(arr) {
  var out = [];
  for (var i = 0; i < arr.length; i++) {
    out.push(arr[i].slice());
  }
  return out;
}

// generate a new symmetric/random pattern (same logic as original)
function generateSymmetricPattern() {
  var size = kolam.tnumber + 1;
  var p = createEmptyPattern();

  var limit = random(0.4, 0.7);

  for (var i = 0; i < size; i++) {
    for (var j = 0; j < size / 2; j++) {
      var l = 0;
      if (random(1) > limit) l = 1;

      p[i][j] = l;
      p[i][size - j - 1] = l;
      p[j][i] = l;
      p[size - j - 1][i] = l;
      p[size - 1 - i][j] = l;
      p[size - 1 - i][size - j - 1] = l;
      p[j][size - 1 - i] = l;
      p[size - 1 - j][size - 1 - i] = l;
    }
  }
  return p;
}

/* ---------- Setup tiles and maintain history ---------- */

function setupTiles() {
  background(bgcolor);
  rectMode(CORNERS);
  textSize(32);
  fill(255);

  pg = createGraphics(
    kolam.tsize * kolam.tnumber + 2 * kolam.margin,
    kolam.tsize * kolam.tnumber + 2 * kolam.margin
  );

  // reset history whenever tilesize/tnumber change
  patterns = [];
  currentIndex = 0;

  var initial = generateSymmetricPattern();
  patterns.push(initial);

  link = deepCopy2D(initial);
  nlink = deepCopy2D(initial);
  idx = 1; // fully shown
}

/* Generate a new pattern and add to history */
function configTiles() {
  // if we had gone back in history and then create a new pattern, truncate forward history
  if (currentIndex < patterns.length - 1) {
    patterns = patterns.slice(0, currentIndex + 1);
  }

  var newPattern = generateSymmetricPattern();
  patterns.push(newPattern);

  var prevPattern = deepCopy2D(patterns[currentIndex]); 
  currentIndex++;

  // ✅ trim history if too long
  if (patterns.length > MAX_HISTORY) {
    patterns.shift();
    currentIndex--;
  }

  link = deepCopy2D(prevPattern);
  nlink = deepCopy2D(patterns[currentIndex]);

  idx = 0; // start animation
}

/* Move backwards in history */
function previousPattern() {
  if (currentIndex <= 0) {
    return;
  }

  var curr = deepCopy2D(patterns[currentIndex]);
  var prev = deepCopy2D(patterns[currentIndex - 1]);

  link = curr;
  nlink = prev;

  currentIndex--;
  idx = 0;
}

/* ---------- Drawing ---------- */

function drawTile() {
  pg.background(bgcolor);
  pg.noFill();
  pg.stroke(255);
  pg.strokeWeight(5);

  for (var i = 0; i < kolam.tnumber; i++) {
    for (var j = 0; j < kolam.tnumber; j++) {
      if ((i + j) % 2 == 0) {
        var top_left = kolam.tsize / 2 * lerp(link[i][j], nlink[i][j], idx);
        var top_right = kolam.tsize / 2 * lerp(link[i + 1][j], nlink[i + 1][j], idx);
        var bottom_right = kolam.tsize / 2 * lerp(link[i + 1][j + 1], nlink[i + 1][j + 1], idx);
        var bottom_left = kolam.tsize / 2 * lerp(link[i][j + 1], nlink[i][j + 1], idx);

        pg.rect(
          i * kolam.tsize + kolam.margin, 
          j * kolam.tsize + kolam.margin, 
          kolam.tsize, 
          kolam.tsize, 
          top_left, top_right, bottom_right, bottom_left
        );
        pg.point(
          i * kolam.tsize + kolam.tsize / 2 + kolam.margin, 
          j * kolam.tsize + kolam.tsize / 2 + kolam.margin
        );
      }
    }
  }

  idx += 0.02;
  idx = constrain(idx, 0, 1);
}
