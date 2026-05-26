const statusText = document.getElementById('statusText');
const runtimeBadge = document.getElementById('runtimeBadge');
const statusDetails = document.getElementById('statusDetails');
const token = document.getElementById('token');
const guildId = document.getElementById('guildId');
const channelId = document.getElementById('channelId');
const title = document.getElementById('title');
const content = document.getElementById('content');
const previewTitle = document.getElementById('previewTitle');
const previewContent = document.getElementById('previewContent');

const buttons = {
  load: document.getElementById('loadBtn'),
  save: document.getElementById('saveBtn'),
  publish: document.getElementById('publishBtn'),
  stop: document.getElementById('stopBtn')
};

function updatePreview() {
  previewTitle.textContent = title.value.trim() || 'قوانين السيرفر';
  previewContent.textContent = content.value.trim() || 'سيظهر النص هنا فوراً...';
}

function setBadge(status, details) {
  statusText.textContent = status;
  runtimeBadge.textContent = status;
  statusDetails.textContent = details;
}

async function fetchRunning() {
  try {
    const res = await fetch('/api/running');
    const data = await res.json();
    const rulesBot = data.running.find(item => item.botId === 'rules');
    if (!rulesBot) {
      setBadge('البوت متوقف', 'لا يوجد بوت قيد التشغيل حالياً.');
      return;
    }

    setBadge('البوت شغال', `PID: ${rulesBot.pid} | Guild: ${rulesBot.guildId || 'غير محدد'} | Channel: ${rulesBot.channelId || 'غير محدد'}`);
    if (rulesBot.guildId) guildId.value = rulesBot.guildId;
    if (rulesBot.channelId) channelId.value = rulesBot.channelId;
  } catch (err) {
    setBadge('غير متصل', 'تعذّر جلب حالة البوت');
  }
}

async function loadSavedRules() {
  const gid = guildId.value.trim();
  if (!gid) {
    alert('أدخل Guild ID أولاً');
    return;
  }

  const res = await fetch(`/api/rules/${gid}`);
  const data = await res.json();
  if (data.rules) {
    title.value = data.rules.title || 'قوانين السيرفر';
    content.value = data.rules.content || '';
    updatePreview();
    setBadge('تم التحميل', 'تم تحميل المحتوى المحفوظ للـ Guild المحدد.');
  } else {
    setBadge('لا توجد مسودة', 'لا يوجد محتوى محفوظ لهذا الـ Guild، يمكنك كتابة جديد.');
  }
}

async function saveDraft() {
  const gid = guildId.value.trim();
  if (!gid) {
    alert('أدخل Guild ID أولاً');
    return;
  }

  const res = await fetch(`/api/rules/${gid}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: title.value.trim(), content: content.value.trim() })
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.error || 'حدث خطأ أثناء حفظ المسودة');
    return;
  }

  setBadge('تم حفظ المسودة', 'تم حفظ النص داخل قاعدة البيانات ويمكنك نشره الآن.');
  updatePreview();
}

async function publishNow() {
  if (!token.value.trim() || !guildId.value.trim() || !channelId.value.trim()) {
    alert('يرجى إدخال التوكن و Guild ID و Channel ID');
    return;
  }

  const res = await fetch('/api/rules-dashboard/publish', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      token: token.value.trim(),
      guildId: guildId.value.trim(),
      channelId: channelId.value.trim(),
      title: title.value.trim(),
      content: content.value.trim()
    })
  });

  const data = await res.json();
  if (!res.ok) {
    alert(data.error || 'تعذّر نشر القوانين');
    return;
  }

  setBadge('تم النشر', `تم نشر الرسالة. PID: ${data.pid} | القناة: ${channelId.value.trim()}`);
  await fetchRunning();
}

async function stopBot() {
  const res = await fetch('/api/rules-dashboard/stop', { method: 'POST' });
  const data = await res.json();
  if (!res.ok) {
    alert(data.error || 'تعذّر إيقاف البوت');
    return;
  }

  setBadge('البوت متوقف', 'تم إيقاف البوت بنجاح.');
  await fetchRunning();
}

buttons.load.addEventListener('click', loadSavedRules);
buttons.save.addEventListener('click', saveDraft);
buttons.publish.addEventListener('click', publishNow);
buttons.stop.addEventListener('click', stopBot);
[title, content].forEach(el => el.addEventListener('input', updatePreview));

updatePreview();
fetchRunning();
setInterval(fetchRunning, 4000);
