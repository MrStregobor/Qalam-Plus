const show = QPAppearance.render(document.body);
QPDisplay.read().then(show).catch(()=>{
  document.querySelector('[role=status]').textContent = 'Settings unavailable';
});
chrome.storage.onChanged.addListener((changes,area)=>{
  if (area === 'local' && changes[QPDisplay.key])
    show(QPDisplay.normalize(changes[QPDisplay.key].newValue));
});
