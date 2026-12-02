import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { start } from './main.js';
import { ROUTES, toHash } from './core/router.js';

const flush = () => new Promise((r) => setTimeout(r, 0));

// Nội dung thật mà mỗi route phải hiện, đi qua bảng feature trong start()
const EXPECTED = {
  '': 'Hôm nay:',
  kanji: 'Kanji N5',
  'hoc-ngay': null, // chuyển thẳng tới việc kế tiếp (xem test riêng bên dưới)
  'luyen-tap': 'Học theo lộ trình N5',
  kana: 'Bảng chữ cái',
  'cach-doc': 'Cách đọc bất quy tắc',
  'on-tap': 'Chưa có thẻ kanji để ôn',
  'tu-vung': 'Từ vựng theo chủ đề',
  'cai-dat': 'Sao lưu tiến độ',
  'gioi-thieu': 'Nguồn nội dung',
};

describe('start(): nối route với tính năng thật', () => {
  let router;
  beforeEach(async () => {
    document.body.innerHTML = '<div id="app"></div>';
    window.location.hash = '';
    await flush();
    router = start(document.getElementById('app'));
  });
  afterEach(() => router.stop());

  it('mọi route trong ROUTES đều có nội dung mong đợi', () => {
    expect(Object.keys(EXPECTED).sort()).toEqual(Object.keys(ROUTES).sort());
  });

  it('route #/tu-vung/1 mở trang chủ đề, giữ tab Luyện tập', async () => {
    window.location.hash = toHash('tu-vung', '1');
    await flush();
    const main = document.querySelector('.app-main');
    expect(main.textContent).toContain('Danh sách từ');
    expect(main.querySelector('.kt-course h2').textContent).toBe('Chào hỏi, giao tiếp');
    expect(document.querySelector('[aria-current="page"]').textContent).toContain('Luyện tập');
  });

  it('route "hoc-ngay" chuyển sang việc kế tiếp hoặc báo xong', async () => {
    window.location.hash = toHash('hoc-ngay');
    await flush();
    await flush();
    const main = document.querySelector('.app-main');
    const moved = window.location.hash !== '#/hoc-ngay';
    expect(moved || main.textContent.includes('Xong việc hôm nay!')).toBe(true);
    expect(main.textContent.trim()).not.toBe('');
  });

  for (const [name, text] of Object.entries(EXPECTED)) {
    if (text == null) continue;
    it(`route "${name || 'trang chủ'}" hiện "${text}"`, async () => {
      window.location.hash = toHash(name);
      await flush();
      await flush(); // #/hoc-ngay chuyển tiếp thêm một lần
      const main = document.querySelector('.app-main');
      expect(main.textContent).toContain(text);
      expect(main.textContent).not.toContain('Không tìm thấy trang này');
    });
  }

  it('link Giới thiệu ở Cài đặt mở trang Giới thiệu và giữ tab Cài đặt', async () => {
    window.location.hash = toHash('cai-dat');
    await flush();
    document.querySelector('.app-main a.kt-link').click();
    await vi.waitFor(() => expect(window.location.hash).toBe('#/gioi-thieu'));
    await flush();
    expect(window.location.hash).toBe('#/gioi-thieu');
    expect(document.querySelector('.app-main').textContent).toContain('JLPTSuccess');
    const tab = document.querySelector('[data-route="cai-dat"]');
    expect(tab.getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('.kt-topbar__title').textContent).toBe('Giới thiệu');
  });

  it('route chi tiết #/kanji/日 đi qua router tới trang chi tiết', async () => {
    window.location.hash = toHash('kanji', '日');
    await flush();
    expect(document.querySelector('.app-main').textContent).toContain('NHẬT');
  });

  it('route #/kanji/hoc-moi mở màn học chữ mới', async () => {
    localStorage.clear();
    window.location.hash = toHash('kanji', 'hoc-moi');
    await flush();
    expect(document.querySelector('.app-main .kt-session')).not.toBeNull();
  });

  it('Luyện tập → Kana mở bảng chữ cái và đánh dấu tab Luyện tập', async () => {
    window.location.hash = toHash('luyen-tap');
    await flush();
    const kanaLink = [...document.querySelectorAll('.app-main a.kt-item')].find((a) => a.textContent.includes('Kana'));
    expect(kanaLink.getAttribute('href')).toBe('#/kana');
    kanaLink.click();
    await vi.waitFor(() => expect(window.location.hash).toBe('#/kana'));
    await flush();
    expect(document.querySelector('.app-main').textContent).toContain('Bảng chữ cái');
    expect(document.querySelector('[data-route="luyen-tap"]').getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('.kt-topbar__title').textContent).toBe('Kana');
  });

  it('Luyện tập → Cách đọc bất quy tắc mở danh sách nhóm, rồi bảng nhóm ngày', async () => {
    window.location.hash = toHash('luyen-tap');
    await flush();
    const link = [...document.querySelectorAll('.app-main a.kt-item')].find((a) => a.textContent.includes('Cách đọc bất quy tắc'));
    expect(link.getAttribute('href')).toBe('#/cach-doc');
    window.location.hash = toHash('cach-doc', 'day');
    await flush();
    expect(document.querySelector('.app-main').textContent).toContain('ついたち');
    expect(document.querySelector('[data-route="luyen-tap"]').getAttribute('aria-current')).toBe('page');
    expect(document.querySelector('.kt-topbar__title').textContent).toBe('Cách đọc');
  });
});
