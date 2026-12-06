const questions = [
  {
    question: "Mình nên bắt đầu với khóa học nào?",
    answer:
      "Hãy chọn một kỹ năng bạn muốn ứng dụng, lọc cấp độ “Cơ bản”, rồi xem nội dung từng bài trước khi ghi danh. Bạn không cần học nhiều khóa cùng lúc.",
  },
  {
    question: "Mình có thể học trên điện thoại không?",
    answer:
      "Bạn có thể mở EduFlow bằng trình duyệt trên điện thoại, máy tính bảng hoặc máy tính. Đăng nhập cùng tài khoản để truy cập các khóa học đã ghi danh.",
  },
  {
    question: "Có thể học thử trước khi đăng ký không?",
    answer:
      "Những bài học được giảng viên đánh dấu “Học thử” có thể xem trước. Hãy mở phần nội dung trên trang chi tiết để biết khóa học có bài học thử hay không.",
  },
  {
    question: "Kết quả học tập được lưu như thế nào?",
    answer:
      "Khi đăng nhập và hoàn thành bài học, tiến độ được lưu theo tài khoản. Hãy kiểm tra kết nối và thông báo lưu thành công trước khi đóng trang.",
  },
  {
    question: "Mình cần hỗ trợ trong quá trình học?",
    answer:
      "Bạn có thể đặt câu hỏi trong phần thảo luận của bài học hoặc mở trang Hỗ trợ để tìm hướng dẫn cho vấn đề tài khoản và khóa học.",
  },
];

export function FAQSection() {
  return (
    <section id="faq" className="scroll-mt-24 py-16 lg:py-24">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:px-8">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Còn điều gì
            <br />
            bạn muốn biết?
          </h2>
          <p className="mt-4 max-w-sm leading-relaxed text-muted-foreground">
            Một vài câu trả lời để bạn bắt đầu thoải mái hơn.
          </p>
        </div>
        <div>
          {questions.map((item) => (
            <details
              key={item.question}
              className="group border-b border-border py-5 first:border-t"
            >
              <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-5 font-semibold [&::-webkit-details-marker]:hidden">
                {item.question}
                <span
                  aria-hidden="true"
                  className="shrink-0 text-2xl font-normal text-primary group-open:rotate-45 transition-transform motion-reduce:transition-none"
                >
                  +
                </span>
              </summary>
              <p className="pt-4 pr-6 text-sm leading-7 text-muted-foreground">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
