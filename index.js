(function () {
    const group = state.groupFilter;
    const candidates = state.profiles
      .filter(p => p.enabled !== false)
      .filter(p => !group || (p.group || '默认') === group)
      .filter(p => p.status?.ok)
      .sort((a, b) => (a.status.ms || 999999) - (b.status.ms || 999999) || Number(b.priority || 0) - Number(a.priority || 0));
    if (!candidates.length) { alert('当前分组没有最近查活成功的配置。先批量查活一次。'); return; }
    applyProfile(candidates[0], true);
  }

  function exportJson(masked) {
    const data = JSON.parse(JSON.stringify(state));
    if (masked) data.profiles.forEach(p => { p.key = redact(p.key); });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = D.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = masked ? 'st-api-manager-masked.json' : 'st-api-manager-full.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importFile(file) {
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const profiles = Array.isArray(data.profiles) ? data.profiles : Array.isArray(data) ? data : null;
      if (!profiles) throw new Error('没有 profiles 数组');
      state.profiles = profiles.map(p => ({ ...emptyForm(), ...p, id: p.id || uid() }));
      save(); render(); toast('导入完成。');
    } catch (err) { alert(`导入失败：${err.message}`); }
  }

  function boot() {
    render();
    observer = new MutationObserver(scheduleRender);
    observer.observe(D.body || D.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
    console.log('[API管理器] extension loaded');
  }

  W[STOP_KEY] = () => {
    if (observer) observer.disconnect();
    clearTimeout(renderTimer);
    const root = D.getElementById(APP_ID);
    if (root) root.remove();
    delete W[STOP_KEY];
  };

  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', () => setTimeout(boot, 600), { once: true });
  else setTimeout(boot, 600);
})();