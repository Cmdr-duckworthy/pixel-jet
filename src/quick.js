// The browser's own hypot is many times slower than this and leaves garbage behind, and the game asks for thousands of distances a frame. Has to be the first import of main.js
Math.hypot = (a, b = 0, c = 0) => Math.sqrt(a * a + b * b + c * c)
