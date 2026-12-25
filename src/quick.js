// The browser's own hypot is many times slower than this and leaves garbage behind, and the game asks for thousands of distances a frame. Has to be the first import of main.js
Math.hypot = (a, b = 0, c = 0) => Math.sqrt(a * a + b * b + c * c)
// And the loading screen has to be on the glass before the game takes the page for itself. A page nobody looks at paints nothing, so it does not wait for long
await new Promise(go => { requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 100) })
