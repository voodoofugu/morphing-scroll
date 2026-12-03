import { createApp } from "nexus-dom";
import { MorphScroll } from "../../src/index.js";

const pages = Array.from({ length: 5 }, (_, index) => <div key={index}>{index}</div>);
const thumb = <span style={{ display: "block", width: "12px", height: "12px", background: "black" }} />;
createApp(<div>
  <div id="vertical"><MorphScroll size={[180, 100]} objects={{ size: [180, 50] }} controls={{ bar: { element: thumb, reverse: true, edgeGap: 6 } }}>{pages}</MorphScroll></div>
  <div id="right"><MorphScroll fromRight size={[180, 100]} objects={{ size: [180, 50] }} controls={{ bar: { element: thumb, reverse: true, edgeGap: 6 } }}>{pages}</MorphScroll></div>
  <div id="horizontal"><MorphScroll direction="x" size={[180, 100]} objects={{ size: [50, 100], lines: 1 }} controls={{ bar: { element: thumb, reverse: true, edgeGap: 6 } }}>{pages}</MorphScroll></div>
  <div id="hover"><MorphScroll size={[180, 100]} objects={{ size: [180, 50] }} controls={{ bar: { element: thumb, showOnHover: true } }}>{pages}</MorphScroll></div>
  <div id="markers"><MorphScroll direction="x" mode="sliderMenu" size={[180, 100]} controls={{ bar: { element: [<span>A</span>, <span>B</span>, <span>C</span>], reverse: true, showOnHover: true, edgeGap: 5 } }}>
    <div>A</div><div>B</div><div>C</div>
  </MorphScroll></div>
  <div id="vertical-markers"><MorphScroll mode="sliderMenu" size={[180, 100]} controls={{ bar: { element: [<span>A</span>, <span>B</span>, <span>C</span>], reverse: true, edgeGap: 5 } }}>
    <div>A</div><div>B</div><div>C</div>
  </MorphScroll></div>
</div>, "#app");
