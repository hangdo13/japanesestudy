import './cach-doc.css';
import { readingGroups, readingGroup, readingsReviewStatus } from '../../core/content.js';
import { toHash } from '../../core/router.js';
import { studyClock } from '../../core/study-clock.js';
import { renderEmptyState } from '../../ui/empty-state.js';
import { speakJa, canSpeakJapanese, onVoicesChanged } from '../../ui/speech.js';

export const ROUTE = 'cach-doc';
const NO_VOICE = 'Máy chưa có giọng đọc tiếng Nhật nên chưa phát âm được. Trên iPhone: Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói, tải giọng tiếng Nhật.';
const PLAY_FAILED = 'Không phát được âm thanh. Bấm lại thử nhé.';
const DRAFT = 'Bảng cách đọc và câu giải thích do AI soạn, chưa duyệt.';

function el(tag, className, text) {
  const n = document.createElement(tag);
  if (className) n.className = className;
  if (text != null) n.textContent = text;
  return n;
}
function jp(tag, className, text) {
  const n = el(tag, `${className || ''} kt-jp`.trim(), text);
  n.lang = 'ja';
  return n;
}
const JP_RUN = /([\u3000-\u303f\u3040-\u30ff\u3400-\u9fff\uff00-\uffef]+)/u;
/** Câu tiếng Việt có chen chữ Nhật: mỗi đoạn chữ Nhật bọc trong span kt-jp lang="ja". */
function mixed(tag, className, text) {
  const n = el(tag, className);
  for (const [i, part] of String(text).split(JP_RUN).entries()) {
    if (!part) continue;
    n.append(i % 2 ? jp('span', null, part) : document.createTextNode(part));
  }
  return n;
}
const soNgoaiLe = (g) => g.muc.filter((m) => m.ngoaiLe).length;
/** Chữ trên SkillTile: đơn vị đầu tiên của nhóm (日, 月, 時, 分, 人, つ, 本). */
const glyphOf = (g) => [...g.donVi][0];

/** Màn #/cach-doc: danh sách 7 nhóm. */
function renderList() {
  const wrap = el('div', 'kt-stack');
  const head = el('div', 'kt-sechead');
  head.append(el('h2', null, 'Cách đọc bất quy tắc'));
  wrap.append(head, el('p', 'kt-muted cach-doc-text', 'Ngày, tháng, giờ, phút và cách đếm. Mỗi bảng tách riêng mục phải thuộc lòng (ngoại lệ) và mục đổi âm theo quy luật (biến âm).'));
  if (readingsReviewStatus() !== 'approved') wrap.append(el('p', 'kt-muted cach-doc-text', DRAFT));
  const list = el('div', 'kt-list');
  for (const g of readingGroups()) {
    const item = el('a', 'kt-item app-link-plain');
    item.href = toHash(ROUTE, g.id);
    const skill = jp('span', 'kt-skill kt-skill--kanji', glyphOf(g));
    skill.setAttribute('aria-hidden', 'true');
    const body = el('div', 'kt-item__body');
    const n = soNgoaiLe(g);
    body.append(el('p', 'kt-item__title', g.ten), el('p', 'kt-item__sub', `${g.muc.length} mục · ${n ? `${n} ngoại lệ` : 'không có ngoại lệ'}`));
    item.append(skill, body);
    list.append(item);
  }
  wrap.append(list);
  return wrap;
}

/**
 * Màn #/cach-doc/<nhóm>: bảng cách đọc, mỗi mục một ô thẻ, có nút phát âm chuỗi kana.
 * deps: speak, canSpeak, onVoicesChanged, activity
 */
function renderGroup(g, deps) {
  const speak = deps.speak || speakJa;
  const can = deps.canSpeak || canSpeakJapanese;
  const activity = deps.activity || (() => studyClock().activity());
  const speakButtons = [];
  let failed = false;

  const wrap = el('div', 'kt-stack');
  const back = el('a', 'kt-link', '‹ Cách đọc');
  back.href = toHash(ROUTE);
  const head = el('div', 'kt-sechead');
  head.append(el('h2', null, g.ten));
  const rule = el('section', 'kt-card kt-card--tinted kt-stack');
  rule.setAttribute('aria-label', 'Quy luật của nhóm');
  rule.append(mixed('p', 'cach-doc-text', g.moTa));
  wrap.append(back, head, rule);
  if (readingsReviewStatus() !== 'approved') wrap.append(el('p', 'kt-muted cach-doc-text', DRAFT));
  const status = el('p', 'kt-muted cach-doc-text');
  status.setAttribute('role', 'status');
  wrap.append(status);

  const syncVoice = () => {
    const ok = can();
    for (const b of speakButtons) b.hidden = !ok;
    if (!ok) status.textContent = NO_VOICE;
    else status.textContent = failed ? PLAY_FAILED : '';
  };
  const fail = () => {
    failed = true;
    status.textContent = PLAY_FAILED;
  };

  const speakBtn = (m) => {
    const b = el('button', 'kt-iconbtn kt-iconbtn--sm');
    b.type = 'button';
    b.setAttribute('aria-label', `Nghe ${m.chu}: ${m.doc}`);
    const i = document.createElement('i');
    i.dataset.icon = 'volume';
    b.append(i);
    b.addEventListener('click', () => {
      activity();
      // đọc chuỗi kana: TTS đọc chữ 一日 thành いちにち
      if (speak(m.doc, { onError: fail }) === false) fail();
      else if (failed) {
        failed = false;
        status.textContent = '';
      }
    });
    speakButtons.push(b);
    return b;
  };

  const row = (m) => {
    const li = el('li', 'kt-card cach-doc-muc');
    li.id = `doc-${m.id}`;
    const body = el('div', 'cach-doc-muc__body');
    const top = el('div', 'cach-doc-muc__head');
    top.append(jp('span', 'cach-doc-muc__chu', m.chu), jp('span', 'cach-doc-muc__doc', m.doc));
    body.append(top);
    if (m.docKhac.length) {
      const khac = el('p', 'kt-muted cach-doc-muc__khac', 'cũng đọc: ');
      khac.append(jp('span', null, m.docKhac.join('、')));
      body.append(khac);
    }
    if (m.ngoaiLe || m.bienAm) {
      const chips = el('div', 'cach-doc-muc__chips');
      if (m.ngoaiLe) chips.append(el('span', 'kt-chip kt-chip--kanji', 'Ngoại lệ'));
      if (m.bienAm) chips.append(el('span', 'kt-chip kt-chip--outline', 'Biến âm'));
      body.append(chips);
    }
    if (m.ngoaiLe && m.giaiThich) body.append(mixed('p', 'cach-doc-muc__giai-thich', m.giaiThich));
    li.append(body, speakBtn(m));
    return li;
  };

  // nhóm trợ số từ có nhiều đơn vị (本/枚/個): mỗi đơn vị một bảng
  const units = [...new Set(g.muc.map((m) => m.donVi))];
  for (const u of units) {
    const list = el('ul', 'cach-doc-list');
    for (const m of g.muc.filter((x) => x.donVi === u)) list.append(row(m));
    if (units.length > 1) {
      const sec = el('section', 'kt-stack');
      const h = jp('h3', 'cach-doc-unit', u);
      sec.append(h, list);
      wrap.append(sec);
    } else wrap.append(list);
  }

  syncVoice();
  const offVoices = (deps.onVoicesChanged || onVoicesChanged)(syncVoice);
  return {
    node: wrap,
    cleanup: () => {
      if (typeof offVoices === 'function') offVoices();
    },
  };
}

export function mount(root, { param } = {}, deps = {}) {
  if (!param) {
    root.append(renderList());
    return;
  }
  const g = readingGroup(param);
  if (g) {
    const view = renderGroup(g, deps);
    root.append(view.node);
    return view.cleanup;
  }
  root.append(
    renderEmptyState({
      title: 'Không tìm thấy nhóm này',
      text: 'Nhóm cách đọc này không có trong Kotoba.',
      actionLabel: 'Về danh sách',
      onAction: () => {
        window.location.hash = toHash(ROUTE);
      },
    }),
  );
}
