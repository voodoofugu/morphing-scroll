import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const pages = Array.from({ length: 10 }, (_, index) => <div key={index}>Page {index + 1}</div>);
const markers = Array.from({ length: 10 }, (_, index) => <span>{index + 1}</span>);
const handle = { current: null as MorphScrollHandle | null };
Object.assign(window, { sliderWindowHandle: handle });
createApp(<div>
  <div id="five"><MorphScroll ref={handle} direction="x" mode="sliderMenu" size={[200, 100]}
    controls={{ bar: { element: markers, maxItems: 5 } }}>{pages}</MorphScroll></div>
  <div id="two"><MorphScroll direction="x" mode="sliderMenu" size={[200, 100]}
    controls={{ bar: { element: markers, maxItems: 1.5 } }}>{pages}</MorphScroll></div>
  <div id="right"><MorphScroll direction="x" fromRight mode="sliderMenu" size={[200, 100]} initialPosition="end"
    controls={{ bar: { element: markers, maxItems: 5 } }}>{pages}</MorphScroll></div>
  <div id="vertical"><MorphScroll mode="sliderMenu" size={[200, 100]}
    controls={{ bar: { element: markers, maxItems: 5 } }}>{pages}</MorphScroll></div>
</div>, "#app");
