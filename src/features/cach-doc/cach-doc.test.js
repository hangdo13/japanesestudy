import { describe, it, expect, vi, afterEach } from 'vitest';
import { mount } from './index.js';
import { readingGroups } from '../../core/content.js';

function setup(param, extra = {}) {
  const root = document.createElement('div');
  document.body.replaceChildren(root);
  const deps = { canSpeak: () => true, speak: vi.fn(() => true), onVoicesChanged: () => () => {}, activity: vi.fn(), ...extra };
  const cleanup = mount(root, { param }, deps);
  return { root, deps, cleanup };
}
const muc = (root, id) => root.querySelector(`#doc-${id}`);
const playBtn = (root, id) => muc(root, id).querySelector('button');

afterEach(() => {
  window.location.hash = '';
});

describe('#/cach-doc: danh sách nhóm', () => {
  it('7 SkillTile màu kanji, có tên nhóm và số ngoại lệ, dẫn tới #/cach-doc/<nhóm>', () => {
    const { root } = setup(null);
    const items = [...root.querySelectorAll('a.kt-item')];
    expect(items).toHaveLength(7);
    expect(items.map((a) => a.getAttribute('href'))).toEqual(readingGroups().map((g) => `#/cach-doc/${g.id}`));
    for (const a of items) {
      const tile = a.querySelector('.kt-skill.kt-skill--kanji.kt-jp');
      expect(tile).not.toBeNull();
      expect(tile.lang).toBe('ja');
    }
    expect(items[0].textContent).toContain('Ngày trong tháng');
    expect(items[0].textContent).toContain('15 ngoại lệ');
    expect(items[0].querySelector('.kt-skill').textContent).toBe('日');
    expect(root.textContent).toContain('chưa duyệt');
  });
});

describe('#/cach-doc/<nhóm>: bảng', () => {
  it('nhóm ngày có 31 mục trên ô thẻ; 一日 có Chip Ngoại lệ + giải thích; 十一日 không có chip', () => {
    const { root } = setup('day');
    expect(root.querySelectorAll('li.kt-card.cach-doc-muc')).toHaveLength(31);
    const first = muc(root, 'day-01');
    expect(first.querySelector('.cach-doc-muc__chu').textContent).toBe('一日');
    expect(first.querySelector('.cach-doc-muc__doc').textContent).toBe('ついたち');
    expect(first.querySelector('.cach-doc-muc__chu').lang).toBe('ja');
    expect(first.querySelector('.kt-chip--kanji').textContent).toBe('Ngoại lệ');
    const why = first.querySelector('.cach-doc-muc__giai-thich');
    expect(why.textContent).toContain('ついたち');
    expect([...why.querySelectorAll('span.kt-jp[lang="ja"]')].map((s) => s.textContent)).toContain('ついたち');
    const eleven = muc(root, 'day-11');
    expect(eleven.querySelector('.cach-doc-muc__doc').textContent).toBe('じゅういちにち');
    expect(eleven.querySelector('.kt-chip')).toBeNull();
    expect(eleven.querySelector('.cach-doc-muc__giai-thich')).toBeNull();
    expect(root.textContent).toContain('chưa duyệt');
    expect(root.querySelector('a.kt-link').getAttribute('href')).toBe('#/cach-doc');
  });

  it('nhiều cách đọc: 七人 しちにん, dòng phụ "cũng đọc: ななにん"', () => {
    const { root } = setup('person');
    const m = muc(root, 'person-07');
    expect(m.querySelector('.cach-doc-muc__doc').textContent).toBe('しちにん');
    expect(m.querySelector('.cach-doc-muc__khac').textContent).toBe('cũng đọc: ななにん');
    expect(m.querySelector('.cach-doc-muc__khac [lang="ja"]').classList.contains('kt-jp')).toBe(true);
  });

  it('biến âm: 一分 いっぷん có Chip viền Biến âm, không có Chip Ngoại lệ; quy luật ở đầu bảng', () => {
    const { root } = setup('minute');
    const m = muc(root, 'minute-01');
    expect(m.querySelector('.cach-doc-muc__doc').textContent).toBe('いっぷん');
    const chip = m.querySelector('.kt-chip');
    expect(chip.textContent).toBe('Biến âm');
    expect(chip.classList.contains('kt-chip--outline')).toBe(true);
    expect(m.querySelector('.kt-chip--kanji')).toBeNull();
    expect(m.querySelector('.cach-doc-muc__giai-thich')).toBeNull();
    const rule = root.querySelector('.kt-card--tinted');
    expect(rule.textContent).toMatch(/ぷん/);
    expect(rule.compareDocumentPosition(m) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(root.querySelectorAll('li.cach-doc-muc')).toHaveLength(13);
  });

  it('trợ số từ: 3 bảng 本/枚/個, mỗi bảng 10 mục, id có tên đơn vị', () => {
    const { root } = setup('counter');
    expect([...root.querySelectorAll('h3.cach-doc-unit')].map((h) => h.textContent)).toEqual(['本', '枚', '個']);
    expect(root.querySelectorAll('li.cach-doc-muc')).toHaveLength(30);
    expect(muc(root, 'counter-hon-03').querySelector('.cach-doc-muc__doc').textContent).toBe('さんぼん');
    expect(muc(root, 'counter-mai-01')).not.toBeNull();
    expect(muc(root, 'counter-ko-01')).not.toBeNull();
  });

  it('nút phát âm đọc chuỗi kana và gọi studyClock.activity()', () => {
    const { root, deps } = setup('day');
    const b = playBtn(root, 'day-01');
    expect(b.classList.contains('kt-iconbtn')).toBe(true);
    expect(b.getAttribute('aria-label')).toBe('Nghe 一日: ついたち');
    b.click();
    expect(deps.speak).toHaveBeenCalledTimes(1);
    expect(deps.speak.mock.calls[0][0]).toBe('ついたち');
    expect(deps.activity).toHaveBeenCalledTimes(1);
  });

  it('speak trả false thì báo "Không phát được âm thanh"', () => {
    const { root, deps } = setup('day', { speak: vi.fn(() => false) });
    playBtn(root, 'day-02').click();
    expect(root.querySelector('[role="status"]').textContent).toContain('Không phát được âm thanh');
    expect(deps.activity).toHaveBeenCalled();
  });

  it('lỗi phát âm báo muộn (onError) thì báo, bấm lại phát được thì xoá', () => {
    let onError;
    const { root } = setup('day', { speak: (t, o) => ((onError = o.onError), true) });
    const status = root.querySelector('[role="status"]');
    playBtn(root, 'day-01').click();
    expect(status.textContent).toBe('');
    onError({ error: 'synthesis-failed' });
    expect(status.textContent).toContain('Không phát được');
    playBtn(root, 'day-02').click();
    expect(status.textContent).toBe('');
  });

  it('lỗi phát → mất giọng → có giọng lại: hiện lỗi phát, không hiện hướng dẫn tải giọng', () => {
    let ready = true;
    let notify;
    const { root } = setup('day', { speak: () => false, canSpeak: () => ready, onVoicesChanged: (cb) => ((notify = cb), () => {}) });
    const status = root.querySelector('[role="status"]');
    playBtn(root, 'day-01').click();
    expect(status.textContent).toContain('Không phát được');
    ready = false;
    notify();
    expect(status.textContent).toContain('Trợ năng');
    ready = true;
    notify();
    expect(status.textContent).toContain('Không phát được');
    expect(status.textContent).not.toContain('Trợ năng');
  });

  it('không có giọng: ẩn mọi nút phát + hướng dẫn tải giọng; giọng nạp muộn thì hiện lại', () => {
    let ready = false;
    let notify;
    const off = vi.fn();
    const { root, cleanup } = setup('month', { canSpeak: () => ready, onVoicesChanged: (cb) => ((notify = cb), off) });
    const buttons = [...root.querySelectorAll('.cach-doc-muc button')];
    expect(buttons).toHaveLength(12);
    expect(buttons.every((b) => b.hidden)).toBe(true);
    expect(root.querySelector('[role="status"]').textContent).toContain('Trợ năng');
    ready = true;
    notify();
    expect(buttons.every((b) => !b.hidden)).toBe(true);
    expect(root.querySelector('[role="status"]').textContent).toBe('');
    cleanup();
    expect(off).toHaveBeenCalled();
  });

  it('bàn phím: mọi nút phát là <button> và mọi nhóm là liên kết', () => {
    const { root } = setup('thing');
    for (const b of root.querySelectorAll('.cach-doc-muc button')) {
      expect(b.tagName).toBe('BUTTON');
      expect(b.type).toBe('button');
      expect(b.tabIndex).toBe(0);
    }
    const list = setup(null).root;
    for (const a of list.querySelectorAll('a.kt-item')) expect(a.hasAttribute('href')).toBe(true);
  });
});

describe('nhóm lạ', () => {
  it('EmptyState "Không tìm thấy nhóm này" + nút về danh sách', () => {
    const { root } = setup('abc');
    expect(root.querySelector('.kt-empty__title').textContent).toBe('Không tìm thấy nhóm này');
    const b = root.querySelector('.kt-empty button');
    expect(b.textContent).toBe('Về danh sách');
    b.click();
    expect(window.location.hash).toBe('#/cach-doc');
  });
});
