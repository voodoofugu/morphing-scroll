import { createApp } from "nexus-dom";
import { MorphScroll, type MorphScrollHandle } from "../../src/index.js";

const pages = Array.from({ length: 10 }, (_, index) => <div key={index}>Page {index + 1}</div>);
const markers = Array.from({ length: 10 }, (_, index) => <span>{index + 1}</span>);
const handle = { current: null as MorphScrollHandle | null };
const navigation: string[] = [];
Object.assign(window, { sliderWindowHandle: handle, sliderDragNavigation: navigation });
createApp(<div>
  <div id="five"><MorphScroll ref={handle} direction="x" mode="sliderMenu" size={[200, 100]}
    controls={{ drag: true, bar: { element: markers, maxItems: 5 } }}>{pages}</MorphScroll></div>
  <div id="two"><MorphScroll direction="x" mode="sliderMenu" size={[200, 100]}
    controls={{ bar: { element: markers, maxItems: 1.5 } }}>{pages}</MorphScroll></div>
  <div id="right"><MorphScroll direction="x" fromRight mode="sliderMenu" size={[200, 100]} initialPosition="end"
    controls={{ bar: { element: markers, maxItems: 5 } }}>{pages}</MorphScroll></div>
  <div id="vertical"><MorphScroll mode="sliderMenu" size={[200, 100]}
    controls={{ bar: { element: markers, maxItems: 5 } }}>{pages}</MorphScroll></div>
  <div id="drag-y"><MorphScroll mode="slider" size={[200, 100]}
    onNavigate={(event) => navigation.push(`${event.reason}:${event.axis}:${event.from}->${event.to}`)}
    controls={{ bar: { element: markers } }}>{pages}</MorphScroll></div>
  <div id="drag-x"><MorphScroll direction="x" fromRight mode="slider" size={[200, 100]}
    controls={{ bar: { element: markers } }}>{pages}</MorphScroll></div>
  <div id="drag-limited"><MorphScroll mode="slider" size={[200, 100]}
    controls={{ bar: { element: markers, maxItems: 4 } }}>{pages}</MorphScroll></div>
  <div id="drag-single"><MorphScroll mode="slider" size={[200, 100]}
    controls={{ bar: <span>•</span> }}>{pages}</MorphScroll></div>
</div>, "#app");
