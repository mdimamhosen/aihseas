#!/usr/bin/env node
// node build.mjs             preview: missing details show as yellow tags
// node build.mjs --publish   refuses while required details are missing, hides empty optional parts
// node build.mjs --content other.json --out otherdir   (used for testing)
import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url)), arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const publish = process.argv.includes('--publish'), out = resolve(root, arg('--out') || 'dist');
if (out === root || root.startsWith(out + '/')) { console.error('Refusing to write there.'); process.exit(1); }
const c = JSON.parse(readFileSync(resolve(root, arg('--content') || 'content.json'), 'utf8'));
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const url = u => /^(https?:|mailto:|images\/)/.test(u) ? esc(u) : (console.error('Not a valid link: ' + u), process.exit(1));
const { lab, supervisor: s } = c, missing = [];
const need = (v, label, required) => { if (v === null || v === undefined || v === '' || v === false || v === 0) { missing.push([label, required]); return false; } return true; };
need(lab.university, 'University name'); need(lab.email, 'Lab email', true); need(s.title, "Supervisor's title");
need(s.nameChecked, "Supervisor's name spelling confirmed (set nameChecked to true)", true); need(c.textApproved, 'Supervisor approved the text (set textApproved to true)', true);
need(s.bio, "Supervisor's short biography"); need(s.photo, "Supervisor's photo"); need(Object.values(s.links).some(Boolean), "Supervisor's profile links"); need(c.people.length, 'Lab members'); need(c.publications.length, 'Publications'); need(lab.address, 'Address'); need(lab.siteUrl, 'Website address');
const blockers = missing.filter(m => m[1]);
if (publish && blockers.length) { console.error('\nNot ready to publish. Still needed in content.json:\n' + blockers.map(m => '  - ' + m[0]).join('\n') + '\n'); process.exit(1); }

const val = v => v ? esc(v) : '';
const mail = (label, subject) => lab.email ? `<a class="btn" href="mailto:${esc(lab.email)}?subject=${encodeURIComponent(subject)}">${esc(label)}</a>` : `<span class="btn off">${esc(label)}</span>`;
const fieldName = Object.fromEntries(c.fields.map(f => [f.id, f.name]));
for (const p of c.publications) for (const f of p.fields || []) if (!fieldName[f]) { console.error(`Unknown field "${f}" in: ${p.title}`); process.exit(1); }
const hasPubs = c.publications.length > 0, showPubs = true, showPeople = c.people.length > 0;
const links = Object.entries(s.links).filter(([, v]) => v);
const initials = s.name.replace(/^(MD|Md|Dr|Prof)\.?\s+/g, '').split(/\s+/).map(w => w[0]).join('').slice(0, 3);

const v = {
  title: `${lab.short}: ${lab.full}`, short: esc(lab.short), full: esc(lab.full), intro: esc(lab.intro), closing: esc(c.closing),
  canonical: lab.siteUrl ? `<link rel="canonical" href="${url(lab.siteUrl)}"><meta property="og:url" content="${url(lab.siteUrl)}">` : '',
  robots: publish ? '' : '<meta name="robots" content="noindex">',
  jsonld: JSON.stringify({ '@context': 'https://schema.org', '@type': 'ResearchOrganization', name: lab.short, alternateName: lab.full, ...(lab.siteUrl && { url: lab.siteUrl }), ...(lab.email && { email: lab.email }), ...(lab.university && { parentOrganization: { '@type': 'CollegeOrUniversity', name: lab.university } }) }).replace(/</g, '\\u003c'),
  nav: [['#research', 'Research'], ['#people', 'People'], ...(showPubs ? [['#publications', 'Publications']] : []), [c.doors.join.url ? url(c.doors.join.url) : '#join', 'Join']].map(([h, t]) => `<a href="${h}">${t}</a>`).join(''),
  chapters: c.fields.map((f, i) => `<section class="ch" data-ch="${f.id}" id="${i ? f.id : 'research'}"><div class="cap"><h2>${esc(f.name)}</h2><p>${esc(f.text)}</p>${f.id === 'speech' ? '<div class="voice" hidden><button class="btn" id="mic" type="button">Say something</button><p class="note" id="micnote" role="status">Your voice stays in this browser. Nothing is recorded or sent.</p></div>' : ''}</div></section>`).join('\n'),
  photo: s.photo ? `<svg viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" vector-effect="non-scaling-stroke" d="M0 80H34c8 0 10-9 18-9s10 9 18 9h12l6 10 12-84 12 100 8-26h20c10 0 14-18 26-18s16 18 26 18H400"/></svg><img src="${url(s.photo)}" alt="${esc(s.name)}" width="213" height="256" loading="lazy">` : `<div class="ph"><span aria-hidden="true">${esc(initials)}</span></div>`,
  sname: esc(s.name), role: [s.title, ...(s.affiliation ? [s.affiliation] : [lab.department, lab.university])].filter(Boolean).map(esc).join(', '),
  sbio: s.bio ? `<p class="bio">${esc(s.bio)}</p>` : '',
  slinks: links.length ? `<p class="links">${links.map(([k, u]) => `<a href="${url(u)}">${esc(k)}</a>`).join('')}</p>` : '',
  people: !showPeople ? '' : `<div class="team"><h3>Members</h3>${c.people.length ? `<ul>${c.people.map(p => `<li><b>${p.link ? `<a href="${url(p.link)}">${esc(p.name)}</a>` : esc(p.name)}</b><span>${esc(p.role || '')}</span></li>`).join('')}</ul>` : ''}</div>`,
  pubs: !showPubs ? '' : `<section id="publications" class="sec"><h2>Publications</h2>${hasPubs ? `${c.fields.filter(f => c.publications.some(p => (p.fields || []).includes(f.id))).length < 2 ? '' : `<div class="filter" role="group" aria-label="Filter by field" hidden>${[['all', 'All'], ...c.fields.filter(f => c.publications.some(p => (p.fields || []).includes(f.id))).map(f => [f.id, f.name])].map(([id, n], i) => `<button type="button" data-f="${id}" aria-pressed="${!i}">${esc(n)}</button>`).join('')}</div><p class="count" role="status"></p>`}<ol class="pubs">${[...c.publications].sort((a, b) => b.year - a.year).map(p => `<li data-f="${(p.fields || []).join(' ')}"><span class="yr">${esc(p.year)}</span><div><h3>${p.url ? `<a href="${url(p.url)}">${esc(p.title)}</a>` : esc(p.title)}</h3><p>${esc((p.authors || []).join(', '))}</p><p class="ven">${esc(p.venue || '')}${p.code ? ` <a href="${url(p.code)}">Code</a>` : ''}</p></div><span class="fl">${(p.fields || []).map(f => esc(fieldName[f])).join(', ')}</span></li>`).join('')}</ol>` : `<p class="empty">Publications will be listed here.</p>`}</section>`,
  doors: [`<div><h3>${esc(c.doors.join.title)}</h3><p>${esc(c.doors.join.text)}</p>${c.doors.join.url ? `<a class="btn" href="${url(c.doors.join.url)}">${esc(c.doors.join.button)}</a>` : mail(c.doors.join.button, 'Joining ' + lab.short)}</div>`, `<div><h3>${esc(c.doors.collaborate.title)}</h3><p>${esc(c.doors.collaborate.text)}</p>${mail(c.doors.collaborate.button, 'Working with ' + lab.short)}</div>`, showPubs ? `<div><h3>${esc(c.doors.read.title)}</h3><p>${esc(c.doors.read.text)}</p><a class="btn" href="#publications">${esc(c.doors.read.button)}</a></div>` : ''].join(''),
  ways: c.fields.map((f, i) => `<a href="#${i ? f.id : 'research'}">${esc(f.name)}</a>`).join(''),
  letters: [...lab.short].map(ch => `<span>${esc(ch)}</span>`).join(''),
  mailbig: lab.email ? `<a class="mail" href="mailto:${esc(lab.email)}">${esc(lab.email)}</a><button class="copy" type="button" data-copy="${esc(lab.email)}" hidden>Copy address</button>` : '',
  place: [lab.department, lab.university, lab.address].filter(Boolean).map(esc).join(', '),
  joinurl: c.doors.join.url ? url(c.doors.join.url) : '#join',
  year: new Date().getFullYear()
};
let html = readFileSync(join(root, 'src/index.template.html'), 'utf8').replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in v)) throw new Error('Unknown slot ' + m); return v[k]; });
if (existsSync(out)) rmSync(out, { recursive: true }); mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'index.html'), html);
for (const d of ['vendor', 'fonts', 'images']) cpSync(join(root, d), join(out, d), { recursive: true });
for (const f of ['style.css', 'scene.js', 'shapes.js', 'loader.js', 'rays.js', 'voice.js', 'page.js', 'footer.js', '_headers']) cpSync(join(root, 'src', f), join(out, f));
console.log(`Built ${publish ? 'PUBLISH' : 'preview'} version in ${out}` + (missing.length ? `\nStill missing (${missing.length}):\n` + missing.map(m => `  - ${m[0]}${m[1] ? '  [required]' : ''}`).join('\n') : ''));
