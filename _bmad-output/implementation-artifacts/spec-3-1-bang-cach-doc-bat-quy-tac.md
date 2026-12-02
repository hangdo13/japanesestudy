---
title: 'Story 3.1: Bảng cách đọc bất quy tắc'
type: 'feature'
created: '2026-12-02'
status: 'in-review'
baseline_commit: '007a33a670ac2b7e5bb85d1814aae85405e1c29f'
route: 'dispatch'
review_loop_iteration: 0
context:
  - '{project-root}/content/SCHEMA.md'
  - '{project-root}/_bmad-output/implementation-artifacts/epic-3-context.md'
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Sách chỉ đưa ra các cách đọc như 一日 ついたち, 四月 しがつ, 一人 ひとり mà không giải thích, nên Hannah thấy như học vẹt. Hiện chưa có chỗ nào trong app gom các cách đọc này thành bảng (FR4).

**Approach:** AI soạn `content-vi/readings.json` (nháp). Build sinh `content/readings.json` gồm 7 nhóm: ngày 1–31, tháng 1–12, giờ 1–12, phút 1–10/15/20/30, đếm người 1–10, đếm đồ vật つ 1–10, trợ số từ 本/枚/個 1–10. Màn `#/cach-doc` liệt kê 7 nhóm bằng SkillTile màu kanji. Màn `#/cach-doc/<nhóm>` hiện bảng: mỗi mục trên ô thẻ trắng, có chữ, cách đọc và nút phát âm. Mục ngoại lệ có Chip "Ngoại lệ" kèm câu giải thích.

**Quyết định (Hannah, 02/12): tách hai mức.**
- Mức 1, **Ngoại lệ** (`ngoaiLe: true`): các cách đọc phải thuộc lòng, ví dụ ついたち, はつか, よっか, ひとり, よにん, しがつ, よじ. Có Chip "Ngoại lệ" màu kanji và câu `giaiThich` riêng của từng mục.
- Mức 2, **Biến âm** (`bienAm: true`): đổi âm theo quy luật っ/ぷ/ぼ, ví dụ いっぷん, さんぼん. Có Chip viền "Biến âm". Quy luật chung của nhóm (`moTa`) hiện ở đầu bảng, không cần giải thích riêng từng mục.
- Một mục không được vừa là ngoại lệ vừa là biến âm.
- Story 3.2 sẽ quyết định có tạo thẻ ôn cho mục biến âm hay không.

## Boundaries & Constraints

**Always:**
- Nội dung đi qua build-content, app chỉ đọc qua `core/content`.
- Build báo lỗi khi một nhóm thiếu mục, có id trùng, hoặc một ngoại lệ thiếu câu giải thích.
- id mục có dạng `<nhóm>-<số 2 chữ số>`, ví dụ `day-01`. Riêng nhóm trợ số từ dùng thêm tên đơn vị (`counter-hon-01`) để id không trùng; id này phải giữ cố định vì Story 3.2 dùng làm khoá thẻ `reading:<id>`.
- Nút phát âm đọc **chuỗi kana** của cách đọc, không đọc chữ (TTS đọc 一日 thành いちにち). Không có giọng Nhật thì ẩn nút và hiện hướng dẫn tải giọng, giống màn kana.
- Mỗi lần phát âm gọi `studyClock.activity()`.
- Có nhãn "do AI soạn, chưa duyệt" khi `reviewStatus` khác `approved`.
- Chỉ dùng token và component Kotoba UI. Chữ Nhật có `kt-jp` + `lang="ja"`.

**Never:**
- Không làm bài luyện, không tạo thẻ ôn (thuộc Story 3.2).
- Không thêm các nhóm của Story 3.3 (số lớn, 台/冊/匹…).
- Không đặt tên module mới trùng hoặc dễ nhầm với `core/reading-quiz.js`.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Danh sách nhóm | mở `#/cach-doc` | 7 SkillTile, mỗi ô có tên nhóm và số ngoại lệ, dẫn tới `#/cach-doc/<nhóm>` | — |
| Bảng nhóm | `#/cach-doc/day` | 31 mục; 一日 ついたち có Chip "Ngoại lệ" và câu giải thích; 十一日 じゅういちにち không có chip | — |
| Nhiều cách đọc | 七人 | cách đọc chính しちにん, dòng phụ "cũng đọc: ななにん" | — |
| Nhóm lạ | `#/cach-doc/abc` | EmptyState "Không tìm thấy nhóm này" + nút về danh sách | — |
| Không có giọng | canSpeak false | ẩn mọi nút phát + hướng dẫn tải giọng; giọng nạp muộn thì hiện lại | speak trả false → báo "Không phát được âm thanh" |
| Biến âm | 一分 いっぷん | Chip viền "Biến âm", không có Chip "Ngoại lệ"; quy luật っ/ぷ ở đầu bảng nhóm phút | — |
| Build | nhóm thiếu số / id trùng / ngoại lệ thiếu giaiThich / vừa ngoaiLe vừa bienAm / doc không phải kana | báo lỗi, mã thoát 1 | — |

</frozen-after-approval>

## Code Map

- `content-vi/readings.json` -- MỚI. Nguồn do AI soạn: `{ reviewStatus, nhom: [{ id, ten, donVi, moTa, muc: [{ so, chu, doc, docKhac?, ngoaiLe, bienAm, giaiThich? }] }] }`
- `scripts/build-content.mjs` -- thêm `buildReadings(vi, kanaItems)` (đặt theo mẫu `buildKanaSounds`): kiểm tra đủ dãy số của mỗi nhóm, sinh id, kiểm tra `doc` chỉ gồm kana bằng bảng kana, kiểm tra ngoại lệ có `giaiThich`. Ghi `content/readings.json` trong `main()`. Test trong `scripts/build-content.test.js`.
- `src/core/content.js` -- thêm `readingGroups()` và `readingGroup(id)` (deep-freeze như các loại khác).
- `src/core/router.js` -- thêm `ROUTES['cach-doc'] = { title: 'Cách đọc', tab: 'luyen-tap' }`. `src/main.js` -- đăng ký feature.
- `src/features/cach-doc/index.js` + `cach-doc.css` + `cach-doc.test.js` -- MỚI. `mount(el, { param }, deps)`, nhận deps `speak`/`canSpeak`/`onVoicesChanged`/`activity` theo mẫu `features/kana/rules.js` (speakBtn, syncVoice, cleanup offVoices).
- `src/features/luyen-tap/index.js` -- thêm mục "Cách đọc bất quy tắc" (glyph 日, skill kanji) vào `PHAN`, sau dòng Kanji.
- `content/SCHEMA.md` -- mục `content/readings.json`.
- Tái dùng: `ui/speech.js`, `ui/empty-state.js`, class `kt-skill--kanji`, `kt-chip--kanji`, `kt-iconbtn--sm`, `kt-card`. Không sửa `core/reading-quiz.js`.

## Tasks & Acceptance

**Execution:**
- [x] `content-vi/readings.json` -- soạn 7 nhóm, 118 mục -- nội dung theo AC
- [x] `scripts/build-content.mjs` + test -- `buildReadings`, ghi file -- AC build
- [x] `src/core/content.js` + test -- accessor
- [x] `src/core/router.js`, `src/main.js` -- route
- [x] `src/features/cach-doc/*` -- màn danh sách, màn bảng, EmptyState, phát âm + test các dòng của ma trận I/O
- [x] `src/features/luyen-tap/index.js` -- liên kết vào
- [x] `content/SCHEMA.md`, `NOTICES.md` nếu cần

**Acceptance Criteria:**
- Given màn đã xong, when đối chiếu `preview.html` của SkillTile, Chip, IconButton, then khớp thiết kế ở cả theme sáng và tối.
- Given bất kỳ màn nào của tính năng, when chỉ dùng bàn phím, then đi tới được mọi nhóm và mọi nút phát âm.

## Implementation Notes

- Nhóm trợ số từ: đơn vị lấy từ chữ cuối của `chu` (本→hon, 枚→mai, 個→ko, khai báo trong `READING_GROUPS`), nên nguồn không cần thêm trường. Màn bảng chia 3 bảng con theo đơn vị.
- Đầu ra mỗi mục có thêm `donVi`; `docKhac` luôn là mảng; `giaiThich` là `null` khi không phải ngoại lệ.
- Thêm accessor `readingsReviewStatus()` cho nhãn "chưa duyệt".
- Nhóm `thing` (つ): みっつ/よっつ/むっつ/やっつ đánh `bienAm` (chèn っ), とお đánh `ngoaiLe` (không có つ). Nhóm phút và 本/枚/個 không có ngoại lệ, chỉ có biến âm. Hannah cần duyệt các lựa chọn này.
- Chữ Nhật chen trong câu `moTa`/`giaiThich` được bọc span `kt-jp` + `lang="ja"`.
- Kiểm tra kana bằng `romanize()` trên bảng kana (chấp nhận っ, ー, âm ghép).

## Spec Change Log

## Review Triage Log

3 agent review: Blind Hunter (BH), Edge Case Hunter (ECH), Verification Gap (VG).

| # | Phát hiện | Nguồn | Verdict | Quyết định |
|---|---|---|---|---|
| 1 | Thiếu dạng hỏi (なんにち, なんぼん…) | BH | low | reject: intent chỉ gồm 7 nhóm; dạng hỏi thuộc Story 3.3 |
| 2 | Thiếu 半, phút trên 30, khoảng thời gian | BH | low | reject: thuộc Story 3.3 (thời gian đầy đủ) |
| 3 | Thiếu trợ số từ 冊/杯/匹/階/歳… | BH | low | reject: thuộc Story 3.3 |
| 4 | Cách đọc khác của 7 không đều: 七分 có しちふん, 七本/七枚/七個 không có しち | BH | low | patch: thêm しちほん, しちまい, しちこ vào docKhac |
| 5 | Giải thích 一日 sai gốc từ ("trăng bắt đầu mọc"; đúng là 月立ち, tháng mới bắt đầu) | BH | low | patch nội dung |
| 6 | "ようか có ô dài" sai từ | BH | false | "ô dài" là cách gọi trường âm đã dùng ở màn kana (ou = ô dài) |
| 7 | moTa nhóm つ thiếu とお; moTa trợ số từ không nói よんほん khác よんぷん | BH | low | patch nội dung |
| 8 | Build không kiểm `chu` khớp `so` | BH | low | reject: dữ liệu hiện đúng, thêm kiểm tra là thêm nhánh; khó gặp |
| 9 | `giaiThich` ở mục không phải ngoại lệ vẫn được ghi ra, trái SCHEMA | BH, ECH, VG | low | patch: build báo lỗi + test |
| 10 | Màn bảng không chú thích ý nghĩa chip | BH | false | chip là chữ tiếng Việt "Ngoại lệ"/"Biến âm", quy luật nhóm hiện ở đầu bảng |
| 11 | `docKhac` không kiểm trùng | BH, ECH | low | reject: khó gặp, sửa là thêm kiểm tra |
| 12 | aria-label trộn tiếng Việt và kana; danh sách thiếu tên | BH | low | reject: cùng cách làm các màn trước; ít gặp |
| 13 | Test không gọi cleanup() | BH | low | reject: không làm test sai |
| 14 | Lỗi phát rồi mất giọng rồi có lại giọng: dòng "chưa có giọng" không xoá | ECH | low | patch: có giọng lại thì hiện lại lỗi phát hoặc xoá |
| 15 | JP_RUN thiếu dấu câu tiếng Nhật (。「」〜, chữ toàn khổ) | ECH | low | patch: mở rộng dải ký tự (sửa trực tiếp) |
| 16 | Đường lỗi bất đồng bộ `onError` và xoá lỗi sau lần phát thành công chưa có test | VG | medium | patch: thêm test theo mẫu kana/sounds.test.js |

## Verification

**Commands:**
- `npm test` -- expected: toàn bộ test qua, gồm test mới
- `npm run build` -- expected: thành công, in số mục readings

**Manual checks:**
- Chụp màn `#/cach-doc` và `#/cach-doc/day` ở theme sáng và tối, so với preview.html.
