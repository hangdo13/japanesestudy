# Epic 3 Context: Làm chủ cách đọc bất quy tắc

<!-- Compiled from planning artifacts. Edit freely. Regenerate with compile-epic-context if planning docs change. -->

## Goal

Cách đọc bất quy tắc là một trong hai chỗ khiến Hannah hay bỏ học. Ví dụ 一日 đọc là ついたち, 二十日 là はつか, 四月 là しがつ, sách chỉ đưa ra mà không giải thích, nên học thấy như học vẹt. Epic này gom các nhóm cách đọc (ngày, tháng, giờ/phút, đếm người, đếm đồ vật, trợ số từ, số đếm, thời gian) thành bảng. Mỗi bảng tách rõ phần đọc theo quy tắc và phần ngoại lệ, ngoại lệ có câu giải thích tiếng Việt, và mỗi mục nghe được phát âm. Hannah luyện từng nhóm bằng trắc nghiệm. Các ngoại lệ tự vào lịch ôn FSRS hằng ngày của Epic 2, nên được ôn cho tới ngày thi. Mục tiêu đo được: đến tháng 3/2027 Hannah đọc đúng từ 90% kanji N5 trở lên, gồm cả các cách đọc ngày tháng. Epic này làm đầu tiên sau mốc 30/11, trước Epic 8 (Ngữ pháp).

## Stories

- Story 3.1: Bảng cách đọc bất quy tắc
- Story 3.2: Luyện cách đọc và đưa ngoại lệ vào lịch ôn
- Story 3.3: Số đếm, trợ số từ và thời gian đầy đủ

## Requirements & Constraints

- Mỗi nhóm có một bảng đầy đủ, tách rõ mục đọc theo quy tắc và mục ngoại lệ. Mỗi ngoại lệ bắt buộc có một câu giải thích tiếng Việt ngắn.
- Phạm vi nội dung:
  - Nhóm gốc: ngày trong tháng (1–31), tháng (1–12), giờ (1–12), phút (1–10, 15, 20, 30), đếm người (1–10), đếm đồ vật chung つ (1–10), trợ số từ 本/枚/個 (1–10).
  - Phần mở rộng theo lộ trình N5 (mục 5.2–5.5 của file `Lộ trình kiến thức tiếng Nhật N5.md` ở gốc repo):
    - Số đếm 1–10.000, có biến âm của 百/千 (さんびゃく, はっぴゃく, さんぜん…).
    - Đủ trợ số từ N5: つ, 人, 本, 枚, 個, 台, 冊, 匹, 杯, 回, 階, 歳, 円.
    - Thời gian: 曜日, 週/月/年 trước/này/sau, ～ごろ.
    - Các cách đọc đặc biệt, ví dụ じゅうよっか, はたち, dạng hỏi なんぼん/なんびき.
- Luyện từng nhóm: mỗi phiên 10 câu trắc nghiệm 4 lựa chọn (cho chữ, chọn cách đọc). Đáp án sai lấy từ các cách đọc dễ nhầm trong cùng nhóm, ví dụ よっか / よんにち / しにち.
- Mỗi mục có phát âm qua `speechSynthesis` giọng `ja-JP`, giống phần từ vựng. Không có giọng Nhật thì ẩn nút phát và hiện ghi chú.
- Nội dung tiếng Việt do AI soạn, mặc định `reviewStatus: "draft"`. Mọi chữ hiển thị viết tiếng Việt.
- Chỉ cần chạy online trên Safari iPhone. Không có server.

## Technical Decisions

- **Nội dung:** nguồn là `content-vi/readings.json`. `scripts/build-content.mjs` sinh ra `content/readings.json` theo `content/SCHEMA.md` (cập nhật schema cho loại nội dung mới). App chỉ đọc qua `core/content`. Script phải báo lỗi khi nhóm nào thiếu mục, hoặc ngoại lệ nào thiếu câu giải thích. Không sửa tay `content/`.
- **Mục cách đọc:** id dạng `<nhóm>-<số>` (ví dụ `day-01`). Mỗi mục có chữ, cách đọc, cờ `ngoaiLe: true/false`, và câu giải thích nếu là ngoại lệ.
- **Lịch ôn:** thẻ `reading:<id>` lên lịch qua `core/srs` (bọc ts-fsrs 6.0.0). Trạng thái thẻ ghi qua `core/progress` (khoá `kotoba:v1`). Đổi cấu trúc dữ liệu thì tăng `schemaVersion` và viết hàm chuyển đổi.
- **Hiển thị thẻ dùng chung:** `ui/cards/reading` là component dùng chung, phải đăng ký loại `reading` vào bảng thẻ `ui/cards/registry` để phiên ôn hằng ngày hiển thị được. Tính năng cách đọc không được import tính năng ôn tập hay trang chủ. Mọi tác động chéo đi qua `core/progress`.
- **Đồng hồ học:** mọi lần chọn đáp án hoặc phát âm đều gọi `studyClock.activity()`. Không tự đếm giờ riêng.
- **Điều hướng:** route `#/cach-doc` (danh sách nhóm) và `#/cach-doc/<nhóm>` (bảng của một nhóm). Chỉ khai báo route trong `core/router`. Tính năng xuất `mount(el, params)`.
- **Trùng tên:** `core/reading-quiz.js` đã có sẵn, nhưng là của bài đọc từ kana (Epic 7), không phải của cách đọc bất quy tắc. Đặt tên module mới sao cho không nhầm với nó.
- Tên file `kebab-case`, hàm `camelCase`. Phần dẫn xuất cần test (chọn đáp án nhiễu, chọn mục tạo thẻ) viết thành hàm thuần ở core, có test Vitest.

## UX & Interaction Patterns

- Danh sách nhóm dùng `SkillTile` màu `skill-kanji` (字). Cách đọc dùng chung màu kỹ năng với Kanji.
- Bảng nhóm: mọi mục nằm trên ô thẻ trắng. Mục ngoại lệ có `Chip` "Ngoại lệ" kèm câu giải thích. Không thêm mảng màu thứ hai trong cùng một khối. Nút phát âm dùng `IconButton`.
- Phiên luyện:
  - Câu hỏi dùng `QuizOption`.
  - Đầu phiên có `SegmentedProgress` màu `skill-kanji`.
  - Hộp phản hồi có Pyon (`happy` khi đúng, `oops` khi sai) và hiện câu giải thích của ngoại lệ.
  - Kết thúc phiên hiện `GoalComplete`. Màn trống hoặc lỗi dùng `EmptyState`.
- Chữ Nhật dùng `kt-jp` + `lang="ja"`. Chỉ dùng token trong `tokens.css`. Mỗi màn một Pyon, một khối `surface-tint`. Phải đối chiếu với `preview.html` của SkillTile, Chip, IconButton, QuizOption, SegmentedProgress trước khi coi là xong.
- Đạt tương phản 4.5:1 ở cả hai theme. Tôn trọng `prefers-reduced-motion`. Thao tác nào cũng dùng được bằng bàn phím.

## Cross-Story Dependencies

- Story 3.1 tạo dữ liệu `readings` và màn bảng. Story 3.2 dựa vào đó để làm phiên luyện, thẻ `reading:<id>` và `ui/cards/reading`. Story 3.3 mở rộng dữ liệu và yêu cầu mỗi nhóm mới có bảng và bài luyện như 3.1–3.2, nên làm sau 3.1 và 3.2 (sprint status đang liệt kê 3.3 trước).
- Phụ thuộc Epic 2 (đã xong): `core/srs`, `core/study-clock`, bảng đăng ký thẻ `ui/cards/registry`, và phiên ôn hằng ngày từ trang chủ. Có thể dùng lại `ui/quiz-session` (khung phiên trắc nghiệm) và `ui/speech` (phát âm TTS) có từ Epic 7.
- Thẻ được tạo khi kết thúc lần luyện đầu tiên của một nhóm, chỉ cho các mục `ngoaiLe: true` của nhóm đó. Từ đó thẻ xuất hiện trong việc hôm nay ở trang chủ (`dueToday()` đếm theo loại thẻ).
