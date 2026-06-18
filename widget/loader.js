(function () {
  "use strict";

  const currentScript = document.currentScript;
  if (!currentScript) {
    return;
  }

  const widgetOrigin = new URL(currentScript.src).origin;
  const dataset = currentScript.dataset;

  const SIZE_KEYS = ["width", "height"]; // box sizing
  const ALLOWED_PAGE_PARAMS = [
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "gclid",
    "fbclid",
  ];

  const hostParams = new URLSearchParams(window.location.search);
  const iframeParams = new URLSearchParams();
  hostParams.forEach(function (value, key) {
    if (ALLOWED_PAGE_PARAMS.indexOf(key) !== -1) {
      iframeParams.set(key, value);
    }
  });
  Object.keys(dataset).forEach(function (camelKey) {
    if (SIZE_KEYS.indexOf(camelKey) !== -1) {
      return;
    }
    const paramKey = camelKey.replace(/[A-Z]/g, function (letter) {
      return "_" + letter.toLowerCase();
    });
    iframeParams.set(paramKey, dataset[camelKey]);
  });
  iframeParams.set("page_url", window.location.href);

  const width = parseInt(dataset.width, 10) || 320;
  const height = parseInt(dataset.height, 10) || 180;

  const iframe = document.createElement("iframe");
  iframe.src = widgetOrigin + "/?" + iframeParams.toString();
  iframe.title = "Advertisement";
  iframe.setAttribute("allow", "autoplay");
  iframe.setAttribute("loading", "lazy");
  iframe.setAttribute("width", width);
  iframe.setAttribute("height", height);
  iframe.style.border = "none";
  iframe.style.display = "block";
  iframe.style.width = width + "px";
  iframe.style.height = height + "px";

  currentScript.parentNode.insertBefore(iframe, currentScript.nextSibling);
})();
