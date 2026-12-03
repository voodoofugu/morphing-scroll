import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const pages = [<div key="one">One</div>, <div key="two">Two</div>, <div key="three">Three</div>];
createApp(<div>
  <div id="horizontal"><MorphScroll direction="x" mode="slider" size={[300, 100]}
    controls={{ arrows: { size: 40, reserveSpace: true } }}>{pages}</MorphScroll></div>
  <div id="right"><MorphScroll direction="x" fromRight mode="slider" size={[300, 100]}
    controls={{ arrows: { size: 40, reserveSpace: true } }}>{pages}</MorphScroll></div>
  <div id="vertical"><MorphScroll mode="slider" size={[120, 240]}
    controls={{ arrows: { size: 30, reserveSpace: true } }}>{pages}</MorphScroll></div>
  <div id="responsive" style={{ width: "300px", height: "100px" }}><MorphScroll direction="x" mode="slider" size="auto"
    controls={{ arrows: { reserveSpace: true } }}>{pages}</MorphScroll></div>
</div>, "#app");
