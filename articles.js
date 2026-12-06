import {articleAdditions, researchSources as originalSources} from './article-records.js';
import {additionalSources, eventResearch} from './article-research.js';
import {articleMedia, articleScans} from './article-media.js?v=local-images';
import {cityStories} from './city-stories.js';
import {fileUrl} from './study.js';

export function sourceKey(source) {
  const url = new URL(source.url);
  const domain=url.hostname.replace(/^www\./,'');
  const node=domain==='docs.historyrussia.org' && url.pathname.match(/^\/ru\/nodes\/(\d+)/);
  return node ? domain+'/ru/nodes/'+node[1] : domain+url.pathname.replace(/\/$/,'')+url.search+url.hash;
}
export function distinctSources(sources) {
  const seen=new Set();
  return sources.filter(source=>{
    const key=sourceKey(source);
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
const allSources = [...originalSources,...additionalSources];
export const researchSources = distinctSources(allSources);
const byId = new Map(allSources.map(source=>[source.id,source]));
const byKey = new Map(allSources.map(source=>[source.key,source]));

export function createArticles({escape, longDate, renderPhoto, renderSources, photos, photoIds}) {
  const text = value => escape(value || '');
  const paragraphs = values => values.filter(Boolean).map(value => `<p>${text(value)}</p>`).join('');
  const fileLink = block => `<a href="${fileUrl(block.file)}" download="${text(block.file.name)}">${text(block.label)}</a>`;

  function mediaView(item) {
    const link=(url,label)=>`<a href="${text(url)}" target="_blank" rel="noopener noreferrer">${text(label)}</a>`;
    const image=item.src?`<img src="${text(item.src)}" alt="${text(item.title)}" loading="eager">`:'';
    const caption=`<figcaption>${text(item.caption)} ${link(item.record,'Карточка источника')}</figcaption>`;
    if(item.type==='document'||item.type==='scan'){
      const pages=(item.pages || [item.src]).filter(Boolean).slice(0,3);
      const folios=pages.map((src,i)=>'<img src="'+text(src)+'" alt="'+text(item.title)+' · лист '+(i+1)+'">').join('');
      const stack=pages.length>1 ? '<div class="evidence-folios" data-pages="'+pages.length+'">'+folios+link(item.record,'К целому документу')+'</div>' : image;
      const notes = item.notes?.length ? '<div class="evidence-notes"><h4>О документе</h4>'+paragraphs(item.notes)+'</div>' : '';
      const translation=item.translation?link(item.translation,item.translationLabel||'Читать архивный перевод'):'';
      return '<figure class="evidence-media"><strong>'+text(item.title)+'</strong>'+stack+notes+translation+caption+'</figure>';
    }
    if(item.type==='photo')return `<figure class="evidence-media"><a href="${text(item.src)}" target="_blank" rel="noopener noreferrer">${image}</a><figcaption><strong>${text(item.title)}</strong></figcaption>${caption}</figure>`;
    if(item.type==='film'||item.type==='audio-record')return `<figure class="evidence-media"><strong>${text(item.title)}</strong><figcaption>${text(item.caption)} ${link(item.record,item.linkLabel||'Смотреть фильм в киноархиве')}</figcaption></figure>`;
    const player=item.type==='video'?'<video controls playsinline preload="none"':'<audio controls preload="none"';
    const transcript = item.transcript?.length ? '<div class="evidence-notes"><h4>Сокращённая речь</h4>'+paragraphs(item.transcript)+'</div>' : '';
    return `<figure class="evidence-media"><strong>${text(item.title)}</strong>${player} src="${text(item.src)}" aria-label="${text(item.title)}"></${item.type}>${transcript}${caption}</figure>`;
  }

  function outline(event) {
    const dossier = event.dossier;
    const archive = Boolean(dossier.image);
    const photo = photos[photoIds[event.id]];
    const entry = articleAdditions[event.id] || {};
    const sources = archive ? [{
      kind: 'Архивная карта · Президентская библиотека', title: dossier.title,
      url: dossier.source, preview: dossier.image, previewAlt: dossier.alt
    }] : [...dossier.sources];
    for (const id of entry.sources || []) {
      const source = byId.get(id);
      if (source && !sources.some(record => record.url === source.url)) sources.push(source);
    }
    const cityStory=cityStories[event.id];
    const research=eventResearch[event.id];
    const references=distinctSources(research ? research.keys.map(key=>byKey.get(key)).filter(Boolean) : dossier.research ? sources : []);
    const historicalContext=(research||dossier.research)?`<section class="article-research"><h3>Свидетельства и документы</h3>${paragraphs([research?.paragraph || dossier.research])}<ul>${references.map(source=>`<li><a href="${text(source.url)}" target="_blank" rel="noopener noreferrer">${text(source.title)}</a></li>`).join('')}</ul></section>`:'';
    const cityContext=cityStory?'<section class="article-research"><h3>'+text(cityStory.title)+'</h3>'+paragraphs(cityStory.paragraphs)+'</section>':'';
    const media=(articleMedia[event.id] || []).map(mediaView).join('');
    const scan=articleScans[event.id];
    const fields = event.fields || {};
    const rarelyDuplicated = (value, other) => value && other &&
      value.trim().toLocaleLowerCase('ru').replace(/\s+/g,' ') !== other.trim().toLocaleLowerCase('ru').replace(/\s+/g,' ');
    const context = archive ? [] : [dossier.context].flat();
    return {
      title: event.title, date: event.dateLabel, label: 'Хроника Московской битвы',
      hero: photo ? renderPhoto(photo) : '',
      intro: event.description,
      body: `
        ${media}
        ${paragraphs([...context, ...(entry.paragraphs || [])])}
        ${historicalContext}
        ${cityContext}
        ${scan ? mediaView(scan) : ''}
        ${fields['Содержание'] && !entry.paragraphs?.length && rarelyDuplicated(fields['Содержание'], event.description) ? paragraphs([fields['Содержание']]) : ''}
        ${event.keyDates ? `<h3>Хронология</h3><ul class="article-dates">${event.keyDates.split(';').filter(item => item.trim()).map(item => `<li>${text(item.trim().replace(/\.$/, ''))}</li>`).join('')}</ul>` : ''}
        ${event.participants ? `<h3>Участники</h3>${paragraphs([event.participants])}` : ''}
        ${event.consequences && !entry.paragraphs?.length ? `<h3>Итоги</h3>${paragraphs([event.consequences.replace(/^./u, letter => letter.toLocaleUpperCase('ru'))])}` : ''}
        ${archive ? `<h3>${text(dossier.title)}</h3><p>Дата документа: ${text(longDate(dossier.date))}.</p><p>Архивный шифр: ${text(dossier.reference)}.</p>` : ''}`,
      sources: renderSources(distinctSources([...references,...sources,...(cityStory?.sources || [])]))
    };
  }

  function custom(event) {
    const {title,date,blocks} = event.article;
    function renderBlock(block) {
      if (block.type === 'heading') return `<h3>${text(block.body)}</h3>`;
      if (block.type === 'text') return `<p class="article-user-text">${text(block.body)}</p>`;
      if (block.type === 'photo') return `<figure class="article-upload"><img src="${fileUrl(block.file)}" alt="${text(block.label)}"><figcaption>${text(block.label)}</figcaption></figure>`;
      return '';
    }
    const links = blocks.filter(block => block.type === 'source').map(block =>
      `<li><a href="${text(block.url)}" target="_blank" rel="noopener noreferrer"><strong>${text(block.label)}</strong></a></li>`);
    const files = blocks.filter(block => block.type === 'file').map(block =>
      `<li>${fileLink(block)}<span>${block.category === 'maps' ? 'Карты' : 'Документы'}</span></li>`);
    return { title, date: longDate(date), label: 'Событие из режима обучения', intro: event.description,
      hero: '', body: blocks.map(renderBlock).join(''),
      sources: links.length || files.length ? `<aside class="dossier-sources"><h3>Источники и материалы</h3><ul>${links.join('')}${files.join('')}</ul></aside>` : ''};
  }

  function cityArticle(event) {
    const {date,intro,sections,sources,media}=event.cityArticle;
    const body=sections.map(([heading,content,references])=>{
      const citations=references.map(index=>{
        const [title,url]=sources[index];
        return `<a href="${text(url)}" target="_blank" rel="noopener noreferrer">${text(title)}</a>`;
      }).join(' · ');
      return `<section><h3>${text(heading)}</h3>${paragraphs(content)}<p class="city-article-references">${citations}</p></section>`;
    }).join('');
    return {title:event.title,date,intro,label:'Жизнь города',hero:'',
      body:body+'<section><h3>Архивные фото и записи</h3>'+media.map(mediaView).join('')+'</section>',
      sources:renderSources(distinctSources([
        ...sources.map(([title,url])=>({title,url,kind:'История города'})),
        ...media.map(({title,record})=>({title,url:record,kind:'Медиаматериал'}))
      ]))
    };
  }

  function articleView(event, hasScene = false) {
    const article = event.cityArticle ? cityArticle(event) : event.article ? custom(event) : outline(event);
    return `
      <header class="dossier-bar">
        <span>Материалы события</span>
        <form method="dialog"><button class="dossier-close" aria-label="Закрыть материалы" autofocus>×</button></form>
      </header>
      <article class="full-article">
        <header class="article-header">
          <p class="dossier-meta">${article.label} <span aria-hidden="true">·</span> ${text(article.date)}</p>
          <h2 id="dossierTitle">${text(article.title)}</h2>
          <p class="dossier-intro">${text(article.intro)}</p>
          <p class="article-territory">${text(event.territory)}</p>
        </header>
        ${hasScene ? '<div class="article-scene"><button id="articleScene" class="stub-button scene-launch" type="button" aria-haspopup="dialog">Открыть 3D-сцену</button></div>' : ''}
        ${article.hero}
        <div class="article-body">${article.body}</div>
        ${article.sources}
      </article>`;
  }

  function catalogueFiles(events, tab) {
    const files = events.flatMap(event => (event.article?.blocks || [])
      .filter(block => block.type === 'file' && block.category === tab).map(block => ({block,event})));
    return files.length ? `<h3 class="local-file-heading">Материалы из режима обучения</h3><div class="source-list">${files.map(({block,event}) =>
      `<div class="source-entry">${fileLink(block)}<span>${text(event.title)} · ${text(event.dateLabel)}</span></div>`).join('')}</div>` : '';
  }
  return {articleView, catalogueFiles};
}
