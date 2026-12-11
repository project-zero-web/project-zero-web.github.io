(() => {
  "use strict";
  if (window.self !== window.top) {
    document.documentElement.hidden = true;
    try {
      window.top.location.replace(window.location.href);
    } catch {
      window.location.replace("about:blank");
    }
  }
})();
