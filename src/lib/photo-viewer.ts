import PhotoSwipe from "photoswipe";
import css from "photoswipe/style.css?inline";

// Keep the viewer and its styles in the same on-demand module.
const style = document.createElement("style");
style.textContent = css;
document.head.append(style);

export default PhotoSwipe;
