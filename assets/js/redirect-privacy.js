(() => {
  const dest = `privacy/${location.search || ""}${location.hash || ""}`;
  location.replace(dest);
})();
