import {eventDate, numericDate} from './experience.js';

const read = (key, fallback) => {
  try { return JSON.parse(localStorage.getItem('atlas.' + key)) ?? fallback; }
  catch { return fallback; }
};

function write(key, value) {
  try { localStorage.setItem('atlas.' + key, JSON.stringify(value)); return true; }
  catch { return false; }
}

export const study = {
  theme: read('theme', 'light'),
  enabled: read('study', false),
  importance: read('importance', {}),
  markings: read('markings', [])
};

export const saveStudy = key => write(key === 'enabled' ? 'study' : key, study[key]);

export function applyTheme(theme = study.theme) {
  study.theme = ['light', 'night', 'dark'].includes(theme) ? theme : 'light';
  document.documentElement.dataset.theme = study.theme;
  document.querySelector('meta[name=theme-color]').content =
    { light: '#f3f4f2', night: '#1c2731', dark: '#121212' }[study.theme];
}

const citiesDatabase = new Promise((resolve, reject) => {
  try {
    const request = indexedDB.open('front-vo-vremeni-study', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('events', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Хранилище занято'));
  } catch (error) { reject(error); }
});

async function withEvents(mode, action) {
  const database = await citiesDatabase;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction('events', mode);
    const request = action(transaction.objectStore('events'));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error);
  });
}

export const loadLocalEvents = () => withEvents('readonly', store => store.getAll());
export const saveLocalEvent = event => withEvents('readwrite', store => store.put(event));
export const deleteLocalEvent = id => withEvents('readwrite', store => store.delete(id));

export function parseEventDates(value) {
  const parts=value.trim().split(/\s*[-–—]\s*(?=\d{2}\.)/);
  if(!parts[0] || parts.length>2)return null;
  const normalized=parts.map(part=>{
    const match=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(part);
    return match?`${match[3]}-${match[2]}-${match[1]}`:part;
  });
  const [start,end=start]=normalized;
  for(const iso of [start,end]){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso<'1941-06-22'||iso>'1942-04-20')return null;
    const date=new Date(iso+'T12:00:00Z');
    if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==iso)return null;
  }
  return start<=end?{start,end}:null;
}

const fields = {
  text: '<label>Текст<textarea name="body" rows="5" required maxlength="16000"></textarea></label>',
  heading: '<label>Подзаголовок<input name="body" required maxlength="180"></label>',
  photo: '<label>Фотография<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" required></label><label>Подпись к фотографии<input name="label" required maxlength="240"></label>',
  file: '<label>Файл<input name="file" type="file" required></label><label>Название файла<input name="label" required maxlength="240"></label><label>Категория<select name="category"><option value="documents">Документы</option><option value="maps">Карты</option></select></label>',
  source: '<label>Название источника<input name="label" required maxlength="240"></label><label>Ссылка<input name="url" type="url" placeholder="https://" required></label>'
};

const labels = { text: 'Абзац', heading: 'Подзаголовок', photo: 'Фото', file: 'Файл', source: 'Источник' };

export function openEditor(current, towns, onSave) {
  const dialog = document.querySelector('#studyDialog');
  if (dialog.open) return;
  dialog.innerHTML = `
    <header class="dossier-bar"><span>Режим обучения</span><button type="button" class="dossier-close" aria-label="Закрыть редактор">×</button></header>
    <form class="study-form">
      <h2 id="studyTitle">Создать своё событие</h2>
      <fieldset data-step="1">
        <legend>Шаг 1 из 2 · Карточка события</legend>
        <label>Название события<input name="title" required maxlength="180" autofocus></label>
        <label>Дата или период события<input name="date" value="${numericDate(current)}" maxlength="30" aria-describedby="eventDateHint" required>
          <small id="eventDateHint">Например, 05.12.1941 или 05.12.1941-08.12.1941</small>
        </label>
        <label>Город или место<input name="territory" list="studyTowns" required maxlength="220"></label>
        <datalist id="studyTowns"></datalist>
        <label>Краткое описание для карточки<textarea name="summary" required rows="4" maxlength="1200"></textarea></label>
        <button type="button" class="study-primary" data-next>Дальше</button>
      </fieldset>
      <fieldset data-step="2" hidden disabled>
        <legend>Шаг 2 из 2 · Статья и материалы</legend>
        <label>Заголовок статьи<input name="articleTitle" required maxlength="180"></label>
        <label>Дата статьи<input name="articleDate" type="date" required></label>
        <div class="study-blocks"></div>
        <div class="study-add" aria-label="Добавить в статью">${Object.entries(labels).map(([key, label]) => `<button type="button" data-add="${key}">+ ${label}</button>`).join('')}</div>
        <p class="note-text">Файлы хранятся в этом браузере и появляются в разделе «История и её источники». Для каждого файла выберите «Документы» или «Карты».</p>
        <label class="study-important"><input name="important" type="checkbox"> <strong>!</strong> Главное событие</label>
        <p class="study-error" role="alert" hidden></p>
        <div class="study-actions"><button type="button" data-back>Назад</button><button class="study-primary" type="submit">Сохранить событие</button></div>
      </fieldset>
    </form>`;
  const form = dialog.querySelector('form');
  const steps = [...form.querySelectorAll('[data-step]')];
  const blocks = form.querySelector('.study-blocks');
  const errorMessage = form.querySelector('.study-error');
  const submit = form.querySelector('[type=submit]');
  let saving = false;
  for (const name of towns) {
    const option = document.createElement('option');
    option.value = name;
    form.querySelector('datalist').append(option);
  }

  function displayStep(index) {
    steps.forEach((step, i) => { step.hidden = step.disabled = i !== index; });
    steps[index].querySelector('input').focus();
    dialog.scrollTop = 0;
  }

  function addBlock(type, focus = true) {
    const section = document.createElement('section');
    section.dataset.block = type;
    section.innerHTML = `<div class="study-block-head"><strong>${labels[type]}</strong><div><button type="button" data-move="-1" aria-label="Переместить выше">↑</button><button type="button" data-move="1" aria-label="Переместить ниже">↓</button><button type="button" data-remove>Удалить</button></div></div>${fields[type]}`;
    section.querySelector('[data-remove]').onclick = () => {
      section.remove();
      form.querySelector(`[data-add="${type}"]`).focus();
    };
    for (const button of section.querySelectorAll('[data-move]')) {
      button.onclick = () => {
        const sibling = button.dataset.move === '-1' ? section.previousElementSibling : section.nextElementSibling;
        if (!sibling) return;
        if (button.dataset.move === '-1') sibling.before(section); else sibling.after(section);
        button.focus();
      };
    }
    blocks.append(section);
    if (focus) section.querySelector('textarea,input').focus();
  }

  const dateField=form.elements.date;
  dateField.addEventListener('input',()=>dateField.setCustomValidity(''));
  const next = () => {
    const range=parseEventDates(dateField.value);
    dateField.setCustomValidity(range?'':'Введите дату или период по порядку, в пределах 22.06.1941–20.04.1942.');
    if (!form.reportValidity()) return;
    form.elements.articleTitle.value ||= form.elements.title.value.trim();
    form.elements.articleDate.value ||= range.start;
    displayStep(1);
  };
  form.querySelector('[data-next]').onclick = next;
  form.querySelector('[data-back]').onclick = () => { if (!saving) displayStep(0); };
  for (const button of form.querySelectorAll('[data-add]')) button.onclick = () => addBlock(button.dataset.add);
  dialog.querySelector('.dossier-close').onclick = () => { if (!saving) dialog.close(); };
  dialog.oncancel = event => { if (saving) event.preventDefault(); };
  addBlock('text', false);

  form.onsubmit = async event => {
    event.preventDefault();
    if (!steps[0].hidden) { next(); return; }
    if (saving) return;
    saving = submit.disabled = true;
    errorMessage.hidden = true;
    try {
      const values = form.elements;
      const article = { title: values.articleTitle.value.trim(), date: values.articleDate.value, blocks: [] };
      if (![values.title, values.territory, values.summary, values.articleTitle].every(field => field.value.trim())) {
        throw new Error('Заполните название, место, краткое описание и заголовок статьи.');
      }
      for (const section of blocks.children) {
        const value = name => section.querySelector(`[name="${name}"]`)?.value.trim();
        const type = section.dataset.block;
        const file = section.querySelector('[name="file"]')?.files[0];
        const url = value('url');
        if (url && !['http:', 'https:'].includes(new URL(url).protocol)) throw new Error('Используйте ссылки с http или https.');
        if (file && type === 'photo' && !/^image\/(jpeg|png|webp|avif|gif)$/.test(file.type)) throw new Error('Выберите фотографию в формате JPEG, PNG, WebP, AVIF или GIF.');
        article.blocks.push({type, body: value('body'), label: value('label'), category: value('category'), url, file});
      }
      if (!article.blocks.some(block => block.type === 'text' && block.body)) throw new Error('Добавьте хотя бы один абзац.');
      const {start,end}=parseEventDates(values.date.value);
      const created = {
        id: 'local-' + crypto.randomUUID(), title: values.title.value.trim(), start, end,
        dateLabel: eventDate({start,end}),
        territory: values.territory.value.trim(), description: values.summary.value.trim(),
        kind: values.important.checked ? 'main' : 'local', sources: [], article
      };
      await saveLocalEvent(created);
      dialog.close();
      onSave(created);
    } catch (error) {
      errorMessage.textContent = error.name === 'QuotaExceededError'
        ? 'В браузере не хватает места. Удалите крупное вложение и попробуйте снова.'
        : error.message || 'Не удалось сохранить событие в браузере.';
      errorMessage.hidden = false;
    } finally {
      saving = submit.disabled = false;
    }
  };
  dialog.showModal();
}

export const objectUrls = new WeakMap();
export function fileUrl(file) {
  if (!objectUrls.has(file)) objectUrls.set(file, URL.createObjectURL(file));
  return objectUrls.get(file);
}
