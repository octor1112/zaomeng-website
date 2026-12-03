(function () {
  const button = document.querySelector('[data-copy-wechat]');
  const status = document.getElementById('wechat-copy-status');
  if (!button || !status) return;

  button.addEventListener('click', async function () {
    const wechat = button.dataset.copyWechat;
    try {
      if (!navigator.clipboard || !window.isSecureContext) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(wechat);
      status.textContent = '微信号已复制，期待你的来信。';
    } catch (_) {
      // Keep the address selectable when clipboard permission is unavailable.
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(button.querySelector('span'));
      if (selection) {
        selection.removeAllRanges();
        selection.addRange(range);
      }
      status.textContent = '请长按或手动复制微信号：' + wechat;
    }
  });
})();
